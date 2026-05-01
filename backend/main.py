from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

import models, schemas, crud, agent
from database import engine, get_db, Base

app = FastAPI(title="AI-First CRM System - HCP Module")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
    # Seed data if necessary
    async with engine.connect() as conn:
        from sqlalchemy import text
        res = await conn.execute(text("SELECT count(*) FROM hcp"))
        count = res.scalar()
        if count == 0:
            async for session in get_db():
                await crud.create_hcp(session, schemas.HCPCreate(name="Dr. Sanjay N", specialty="Cardiology", engagement_score=85.5))
                break


@app.post("/ai/chat", response_model=schemas.ChatResponse)
async def chat_with_ai(request: schemas.ChatRequest):
    try:
        response = await agent.process_chat(request.hcp_id, request.message, request.current_form_data)
        return schemas.ChatResponse(
            messages=response["messages"],
            parsed_data=response["parsed_data"]
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/interaction/log", response_model=schemas.Interaction)
async def log_interaction(interaction: schemas.InteractionCreate, db: AsyncSession = Depends(get_db)):
    return await crud.create_interaction(db, interaction)

@app.post("/hcp", response_model=schemas.HCP)
async def create_hcp(hcp: schemas.HCPCreate, db: AsyncSession = Depends(get_db)):
    return await crud.create_hcp(db, hcp)

@app.post("/interaction/edit/{interaction_id}", response_model=schemas.Interaction)
async def edit_interaction(interaction_id: int, interaction: schemas.InteractionEdit, db: AsyncSession = Depends(get_db)):
    updated = await crud.update_interaction(db, interaction_id, interaction)
    if not updated:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return updated

@app.get("/hcp/{hcp_id}", response_model=schemas.HCP)
async def read_hcp(hcp_id: int, db: AsyncSession = Depends(get_db)):
    db_hcp = await crud.get_hcp(db, hcp_id)
    if db_hcp is None:
        raise HTTPException(status_code=404, detail="HCP not found")
    return db_hcp

@app.put("/hcp/{hcp_id}", response_model=schemas.HCP)
async def update_hcp(hcp_id: int, hcp_data: schemas.HCPEdit, db: AsyncSession = Depends(get_db)):
    updated = await crud.update_hcp(db, hcp_id, hcp_data)
    if not updated:
        raise HTTPException(status_code=404, detail="HCP not found")
    return updated

@app.delete("/hcp/{hcp_id}")
async def delete_hcp(hcp_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await crud.delete_hcp(db, hcp_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="HCP not found")
    return {"message": "HCP deleted successfully"}

@app.get("/interactions/{hcp_id}", response_model=List[schemas.Interaction])
async def read_interactions(hcp_id: int, db: AsyncSession = Depends(get_db)):
    return await crud.get_interactions_by_hcp(db, hcp_id)

@app.delete("/interaction/{interaction_id}")
async def delete_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await crud.delete_interaction(db, interaction_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return {"message": "Interaction deleted successfully"}
