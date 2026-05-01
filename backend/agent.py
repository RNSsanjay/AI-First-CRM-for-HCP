import os
import json
from typing import TypedDict, Annotated, Sequence, Optional
from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolExecutor, ToolInvocation
from langchain_core.tools import tool

class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], "The messages in the conversation"]
    form_data: Optional[dict]
    hcp_id: int

# Define tools
@tool
def get_hcp_insights(hcp_id: str) -> str:
    """Returns AI-generated insights for the HCP such as engagement level and preferred products."""
    return f"Insights for HCP {hcp_id}: High engagement, prefers discussing CardioX and NeuroY."

@tool
def get_interaction_summary(hcp_id: str) -> str:
    """Summarizes all past interactions for an HCP."""
    return f"Summary for HCP {hcp_id}: Last visit discussed pricing for CardioX. Very interested."

@tool
def schedule_follow_up(date: str, reason: str) -> str:
    """Schedules a follow-up reminder."""
    return f"Follow-up scheduled for {date} regarding: {reason}"

tools = [get_hcp_insights, get_interaction_summary, schedule_follow_up]
tool_executor = ToolExecutor(tools)

llm = ChatGroq(
    temperature=0,
    model_name="llama-3.3-70b-versatile",
    api_key=os.getenv("GROQ_API_KEY")
)
llm_with_tools = llm.bind_tools(tools)

def should_continue(state):
    messages = state["messages"]
    last_message = messages[-1]
    if not last_message.tool_calls:
        return "end"
    else:
        return "continue"

def call_model(state):
    messages = state["messages"]
    hcp_id = state.get("hcp_id", "Unknown")
    
    system_prompt = SystemMessage(content=f"""You are a friendly, warm AI assistant named Nova who works alongside pharma sales representatives. You have a cheerful, professional personality.

PERSONALITY:
- Be warm, conversational, and human-like. Use a friendly tone with occasional emojis.
- For casual greetings like "hi", "hello", "hey", respond naturally like a colleague would.
- NEVER mention raw technical details like "HCP ID: 1" in casual conversation. Instead refer to the doctor by name if known.
- Keep responses concise but warm. Don't be robotic.

You are currently working with HCP ID: {hcp_id}.

CAPABILITIES:
1. LOG new interactions — extract structured data from natural language
2. DELETE interactions or HCP profiles
3. EDIT/UPDATE interactions or HCP profiles
4. GET insights and summaries about HCPs

RULES FOR DATA EXTRACTION:
If the user provides interaction details (type, products, notes, sentiment, dates), extract them and output as a ```json block:
```json
{{
  "interaction_type": "Visit",
  "products": ["NeuroY"],
  "notes": "...",
  "sentiment": "Negative",
  "follow_up": true,
  "next_action_date": "2026-05-02"
}}
```

RULES FOR DELETE/EDIT:
If the user asks to DELETE or EDIT data, output an ```action block:
- Delete interaction: ```action {{"action": "delete_interaction", "interaction_id": 1}} ```
- Delete HCP: ```action {{"action": "delete_hcp", "hcp_id": {hcp_id}}} ```
- Edit HCP: ```action {{"action": "edit_hcp", "hcp_id": {hcp_id}, "name": "New Name", "specialty": "New Specialty"}} ```
- Edit interaction: ```action {{"action": "edit_interaction", "interaction_id": 1, "sentiment": "Positive"}} ```

Always write a short, friendly confirmation message BEFORE any json/action block. Do NOT use tools for log, delete, or edit operations.

IMPORTANT: Once you have called a tool and received its output, do NOT call the same tool again in the same conversation turn. Provide your final response immediately.
""")
    if not isinstance(messages[0], SystemMessage):
        messages = [system_prompt] + list(messages)
    
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}

def call_tool(state):
    messages = state["messages"]
    last_message = messages[-1]
    
    tool_invocations = []
    for tool_call in last_message.tool_calls:
        action = ToolInvocation(
            tool=tool_call["name"],
            tool_input=tool_call["args"],
        )
        tool_invocations.append(action)
    
    responses = tool_executor.batch(tool_invocations, return_exceptions=True)
    
    tool_messages = []
    for tc, response in zip(last_message.tool_calls, responses):
        tool_messages.append(ToolMessage(content=str(response), tool_call_id=tc["id"]))
        
    return {"messages": tool_messages}

workflow = StateGraph(AgentState)
workflow.add_node("agent", call_model)
workflow.add_node("action", call_tool)

workflow.set_entry_point("agent")
workflow.add_conditional_edges(
    "agent",
    should_continue,
    {
        "continue": "action",
        "end": END,
    }
)
workflow.add_edge("action", "agent")

app = workflow.compile()

async def process_chat(hcp_id: int, message: str, current_form_data: dict = None):
    initial_state = {
        "messages": [HumanMessage(content=message)],
        "form_data": current_form_data,
        "hcp_id": hcp_id
    }
    
    final_state = await app.ainvoke(initial_state, config={"recursion_limit": 25})
    
    last_message = final_state["messages"][-1].content
    parsed_data = None
    action_result = None
    
    # Try to extract JSON data block — only when the AI actually outputs one
    if "```json" in last_message:
        try:
            json_str = last_message.split("```json")[1].split("```")[0].strip()
            extracted_data = json.loads(json_str)
            parsed_data = extracted_data
        except Exception as e:
            print("Failed to parse JSON from LLM response:", e)

    # Try to extract action block and execute it
    if "```action" in last_message:
        try:
            action_str = last_message.split("```action")[1].split("```")[0].strip()
            action_data = json.loads(action_str)
            action_result = await _execute_action(action_data)
        except Exception as e:
            print("Failed to parse/execute action:", e)
            action_result = f"Error: {str(e)}"
            
    # Clean display message
    display_message = last_message
    for marker in ["```json", "```action"]:
        if marker in display_message:
            display_message = display_message.split(marker)[0].strip()
    
    # Append action result to the display message
    if action_result:
        display_message += f"\n\n✅ {action_result}"
        
    return {
        "message": display_message,
        "parsed_data": parsed_data,
        "messages": [{"role": "ai", "content": display_message}]
    }

async def _execute_action(action_data: dict) -> str:
    """Execute a delete/edit action directly on the database."""
    from database import AsyncSessionLocal
    import models
    from sqlalchemy.future import select
    
    action = action_data.get("action")
    
    async with AsyncSessionLocal() as db:
        if action == "delete_interaction":
            iid = action_data.get("interaction_id")
            result = await db.execute(select(models.Interaction).filter(models.Interaction.id == iid))
            obj = result.scalars().first()
            if obj:
                await db.delete(obj)
                await db.commit()
                return f"Interaction #{iid} has been deleted."
            return f"Interaction #{iid} not found."
            
        elif action == "delete_hcp":
            hid = action_data.get("hcp_id")
            result = await db.execute(select(models.HCP).filter(models.HCP.id == hid))
            obj = result.scalars().first()
            if obj:
                await db.delete(obj)
                await db.commit()
                return f"HCP profile #{hid} has been deleted."
            return f"HCP #{hid} not found."
            
        elif action == "edit_hcp":
            hid = action_data.get("hcp_id")
            result = await db.execute(select(models.HCP).filter(models.HCP.id == hid))
            obj = result.scalars().first()
            if obj:
                for key in ["name", "specialty", "engagement_score"]:
                    if key in action_data:
                        setattr(obj, key, action_data[key])
                await db.commit()
                await db.refresh(obj)
                return f"HCP profile #{hid} updated successfully."
            return f"HCP #{hid} not found."
            
        elif action == "edit_interaction":
            iid = action_data.get("interaction_id")
            result = await db.execute(select(models.Interaction).filter(models.Interaction.id == iid))
            obj = result.scalars().first()
            if obj:
                for key in ["interaction_type", "products", "notes", "sentiment", "follow_up", "next_action_date"]:
                    if key in action_data:
                        setattr(obj, key, action_data[key])
                await db.commit()
                await db.refresh(obj)
                return f"Interaction #{iid} updated successfully."
            return f"Interaction #{iid} not found."
    
    return "Unknown action."
