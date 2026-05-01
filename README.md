# AI-First CRM System – HCP Module

A modern, production-ready AI-First CRM designed for Pharma Sales Representatives to log Healthcare Professional (HCP) interactions seamlessly. Features a dual-mode interface with a structured form and an intelligent Conversational AI chat powered by LangGraph and Groq.

## Project Overview

This project implements the **Log Interaction Screen** where field reps can:
- Manually enter interaction details (products discussed, sentiment, follow-ups).
- Chat naturally with an AI assistant that automatically extracts structured data to fill the form.
- View real-time HCP insights and engagement scores.

## Architecture Diagram

```mermaid
graph TD
    UI[Frontend: React + Tailwind + Redux]
    API[Backend: FastAPI]
    Agent[LangGraph Agent]
    LLM[Groq: gemma2-9b-it]
    DB[(PostgreSQL)]

    UI <--> |REST API| API
    API <--> |DB CRUD| DB
    API <--> |State Graph| Agent
    Agent <--> |LangChain| LLM
```

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- Python 3.10+
- Docker & Docker Compose (for PostgreSQL)
- Groq API Key

### Backend Setup

1. Create a virtual environment and activate it:
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the PostgreSQL database using Docker Compose (from the root folder):
   ```bash
   docker-compose up -d
   ```
4. Configure `.env` in the `/backend` folder with your `GROQ_API_KEY`.
5. Run the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## API Documentation

- **POST `/ai/chat`**: Accepts `{hcp_id, message, current_form_data}` and returns AI messages along with `parsed_data` to auto-fill the form.
- **POST `/interaction/log`**: Saves the structured interaction payload to the PostgreSQL database.
- **POST `/interaction/edit/{id}`**: Updates an existing interaction.
- **GET `/hcp/{id}`**: Retrieves HCP profile information.
- **GET `/interactions/{hcp_id}`**: Retrieves all past interactions for a specific HCP.

## Screenshots

*(Placeholders for future UI screenshots)*
- `[Form View]`
- `[Chat Assistant View]`
