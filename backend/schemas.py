from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class InteractionBase(BaseModel):
    hcp_id: int
    interaction_type: str
    products: List[str] = []
    notes: str = ""
    sentiment: Optional[str] = None
    follow_up: bool = False
    next_action_date: Optional[datetime] = None

class InteractionCreate(InteractionBase):
    pass

class InteractionEdit(BaseModel):
    interaction_type: Optional[str] = None
    products: Optional[List[str]] = None
    notes: Optional[str] = None
    sentiment: Optional[str] = None
    follow_up: Optional[bool] = None
    next_action_date: Optional[datetime] = None

class Interaction(InteractionBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class HCPBase(BaseModel):
    name: str
    specialty: str
    engagement_score: float = 0.0

class HCPCreate(HCPBase):
    pass

class HCP(HCPBase):
    id: int
    last_visit: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class HCPEdit(BaseModel):
    name: Optional[str] = None
    specialty: Optional[str] = None
    engagement_score: Optional[float] = None

class ChatRequest(BaseModel):
    hcp_id: int
    message: str
    current_form_data: Optional[dict] = None

class ChatResponse(BaseModel):
    messages: List[dict]
    parsed_data: Optional[dict] = None
