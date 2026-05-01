from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import models, schemas
from datetime import datetime

async def get_hcp(db: AsyncSession, hcp_id: int):
    result = await db.execute(select(models.HCP).filter(models.HCP.id == hcp_id))
    return result.scalars().first()

async def get_hcps(db: AsyncSession, skip: int = 0, limit: int = 100):
    result = await db.execute(select(models.HCP).offset(skip).limit(limit))
    return result.scalars().all()

async def create_hcp(db: AsyncSession, hcp: schemas.HCPCreate):
    db_hcp = models.HCP(**hcp.model_dump())
    db.add(db_hcp)
    await db.commit()
    await db.refresh(db_hcp)
    return db_hcp

async def create_interaction(db: AsyncSession, interaction: schemas.InteractionCreate):
    db_interaction = models.Interaction(**interaction.model_dump())
    db.add(db_interaction)
    # Update last visit
    hcp = await get_hcp(db, interaction.hcp_id)
    if hcp:
        hcp.last_visit = datetime.utcnow()
    await db.commit()
    await db.refresh(db_interaction)
    return db_interaction

async def update_interaction(db: AsyncSession, interaction_id: int, interaction: schemas.InteractionEdit):
    result = await db.execute(select(models.Interaction).filter(models.Interaction.id == interaction_id))
    db_interaction = result.scalars().first()
    if db_interaction:
        update_data = interaction.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_interaction, key, value)
        await db.commit()
        await db.refresh(db_interaction)
    return db_interaction

async def get_interactions_by_hcp(db: AsyncSession, hcp_id: int):
    result = await db.execute(select(models.Interaction).filter(models.Interaction.hcp_id == hcp_id).order_by(models.Interaction.created_at.desc()))
    return result.scalars().all()

async def update_hcp(db: AsyncSession, hcp_id: int, hcp_data: schemas.HCPEdit):
    result = await db.execute(select(models.HCP).filter(models.HCP.id == hcp_id))
    db_hcp = result.scalars().first()
    if db_hcp:
        update_data = hcp_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_hcp, key, value)
        await db.commit()
        await db.refresh(db_hcp)
    return db_hcp

async def delete_hcp(db: AsyncSession, hcp_id: int):
    result = await db.execute(select(models.HCP).filter(models.HCP.id == hcp_id))
    db_hcp = result.scalars().first()
    if db_hcp:
        await db.delete(db_hcp)
        await db.commit()
        return True
    return False

async def delete_interaction(db: AsyncSession, interaction_id: int):
    result = await db.execute(select(models.Interaction).filter(models.Interaction.id == interaction_id))
    db_interaction = result.scalars().first()
    if db_interaction:
        await db.delete(db_interaction)
        await db.commit()
        return True
    return False
