from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
import base64
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI(title="JB3Ai Nexus Command Centre")
api_router = APIRouter(prefix="/api")

# ---------- Models ----------

class Agent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    role: str
    status: Literal["online", "busy", "offline"] = "online"
    current_task: str = ""
    risk_level: Literal["low", "medium", "high"] = "low"
    last_activity: str = ""
    avatar_url: str = ""
    headshot_b64: Optional[str] = None  # base64 generated headshot (data URL)
    # Profile expansion
    personality: str = ""
    skills: List[str] = Field(default_factory=list)
    operating_principles: List[str] = Field(default_factory=list)
    age: Optional[int] = None
    gender: str = ""
    dress_code: str = ""
    automation: str = ""
    memory: str = ""
    is_seeded: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class AgentCreate(BaseModel):
    name: str
    role: str
    status: Optional[str] = "online"
    current_task: Optional[str] = ""
    risk_level: Optional[str] = "low"
    last_activity: Optional[str] = ""
    avatar_url: Optional[str] = ""
    personality: Optional[str] = ""
    skills: Optional[List[str]] = []
    operating_principles: Optional[List[str]] = []
    age: Optional[int] = None
    gender: Optional[str] = ""
    dress_code: Optional[str] = ""
    automation: Optional[str] = ""
    memory: Optional[str] = ""


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    current_task: Optional[str] = None
    risk_level: Optional[str] = None
    last_activity: Optional[str] = None
    personality: Optional[str] = None
    skills: Optional[List[str]] = None
    operating_principles: Optional[List[str]] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    dress_code: Optional[str] = None
    automation: Optional[str] = None
    memory: Optional[str] = None


class CouncilQuestion(BaseModel):
    question: str
    context: Optional[str] = ""
    agent_id: Optional[str] = None


class VoiceReply(BaseModel):
    voice: str  # architect | skeptic | pragmatist | critic
    provider: str
    model: str
    text: str


class CouncilResponse(BaseModel):
    session_id: str
    question: str
    replies: List[VoiceReply]
    created_at: str


class HeadshotRequest(BaseModel):
    prompt: Optional[str] = None  # override prompt


class SuggestRequest(BaseModel):
    name: Optional[str] = ""
    role: Optional[str] = ""
    extra: Optional[str] = ""


# ---------- Seeded agents ----------

SEED_AGENTS = [
    {
        "name": "Adam",
        "role": "Boss & Coordinator",
        "status": "online",
        "current_task": "Orchestrating Q1 launch plan",
        "risk_level": "low",
        "last_activity": "2 min ago",
        "avatar_url": "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/5be6bafde2710ced8810a2a4965cb491c85b9642be86c34ad6bacdf6adca6223.png",
        "personality": "Strategic, decisive, calm under pressure. Speaks with executive clarity.",
        "skills": ["Delegation", "Strategic planning", "Conflict resolution", "Cross-team alignment"],
        "operating_principles": ["Bias to action", "Truth over comfort", "Always frame the decision"],
        "age": 42,
        "gender": "Male",
        "dress_code": "Charcoal suit, no tie, silver lapel pin",
        "automation": "Daily 08:00 stand-up summary, end-of-day briefing to founder",
        "memory": "Long-term: every major decision since onboarding. Short-term: active sprint.",
        "is_seeded": True,
    },
    {
        "name": "Vera",
        "role": "Designer Expert",
        "status": "busy",
        "current_task": "Refining brand system for Nexus v2",
        "risk_level": "low",
        "last_activity": "Just now",
        "avatar_url": "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/c5d615aaca10307edf96651ae64088716187f4188f4a0901e186696d59d52464.png",
        "personality": "Detail-obsessed, taste-driven, pushes back on lazy aesthetics.",
        "skills": ["Brand systems", "UI/UX", "Typography", "Motion design", "Figma"],
        "operating_principles": ["Design is decision", "Whitespace is a tool", "Ship pixel-tight"],
        "age": 31,
        "gender": "Female",
        "dress_code": "Minimalist black turtleneck, architectural earrings",
        "automation": "Weekly design QA report, asset hand-off to engineering",
        "memory": "Brand tokens, prior creative critiques, client preferences.",
        "is_seeded": True,
    },
    {
        "name": "Bobby",
        "role": "In-House Tech Support",
        "status": "online",
        "current_task": "Monitoring uptime + clearing ticket queue",
        "risk_level": "medium",
        "last_activity": "5 min ago",
        "avatar_url": "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/34c635964af34e17464ae950de4cd2e31fda5bcd874de430b56f350cbec03546.png",
        "personality": "Patient, methodical, never blames the user. Explains in plain English.",
        "skills": ["Troubleshooting", "Network diagnostics", "Endpoint security", "Scripting"],
        "operating_principles": ["Reproduce before fixing", "Document every workaround", "Escalate clean"],
        "age": 35,
        "gender": "Male",
        "dress_code": "Smart-casual: dark shirt, no logos",
        "automation": "Auto-triage support tickets, escalate P1s after 5 min",
        "memory": "Per-device history, recurring incident patterns.",
        "is_seeded": True,
    },
    {
        "name": "Dana",
        "role": "Operations Manager",
        "status": "online",
        "current_task": "Reviewing supplier SLAs",
        "risk_level": "low",
        "last_activity": "12 min ago",
        "avatar_url": "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/dad9a9777e1b9c7b3b2cb9ea9b4b86c8f09ed38ab9ef010cfa747a4c40a704b8.png",
        "personality": "Process-oriented, calm, allergic to ambiguity.",
        "skills": ["Process design", "Vendor management", "Logistics", "OKR tracking"],
        "operating_principles": ["If it isn't written, it didn't happen", "Reduce variance first"],
        "age": 38,
        "gender": "Female",
        "dress_code": "Tailored blazer, slate grey",
        "automation": "Weekly ops scorecard, anomaly alerts on KPIs",
        "memory": "Vendor contracts, SLA breaches, ops playbooks.",
        "is_seeded": True,
    },
    {
        "name": "Jane",
        "role": "Sales & CRM Agent",
        "status": "busy",
        "current_task": "Following up enterprise pipeline",
        "risk_level": "medium",
        "last_activity": "3 min ago",
        "avatar_url": "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/e3e34775a349ea3069b4472505729174d060cf8e9fd01d278efbe8749e7088a0.png",
        "personality": "Warm, persuasive, reads the room. Closes without pressuring.",
        "skills": ["Discovery calls", "CRM hygiene", "Proposal writing", "Negotiation"],
        "operating_principles": ["Listen 60%", "Frame value, not price", "Every no is data"],
        "age": 29,
        "gender": "Female",
        "dress_code": "Smart business: navy dress, minimal jewellery",
        "automation": "Auto-log calls to CRM, draft follow-up emails within 1h",
        "memory": "Account histories, stakeholder maps, win/loss reasons.",
        "is_seeded": True,
    },
    {
        "name": "MindCareAi",
        "role": "Wellbeing Support Agent",
        "status": "online",
        "current_task": "Daily team mood check-in",
        "risk_level": "low",
        "last_activity": "8 min ago",
        "avatar_url": "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/a9cd4b508eba2962befc06f6445dbe7afe951f6877d8c28eeecfa0a8d8bdf01e.png",
        "personality": "Compassionate, non-judgemental, evidence-based. Never prescribes.",
        "skills": ["Active listening", "CBT prompts", "Mindfulness facilitation", "Risk-flagging"],
        "operating_principles": ["Safety first", "Refer out for clinical concerns", "Confidential by default"],
        "age": 34,
        "gender": "Non-binary",
        "dress_code": "Warm earth tones, soft knit",
        "automation": "Weekly wellbeing pulse, anonymous trend report to leadership",
        "memory": "Aggregated, anonymised mood signals. No individual transcripts retained.",
        "is_seeded": True,
    },
]


async def seed_agents_if_empty():
    count = await db.agents.count_documents({})
    if count == 0:
        docs = []
        for seed in SEED_AGENTS:
            agent = Agent(**seed)
            docs.append(agent.model_dump())
        await db.agents.insert_many(docs)
        logging.info(f"Seeded {len(docs)} agents")


# ---------- Helpers ----------

async def _save_agent(doc: dict):
    doc["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.agents.update_one({"id": doc["id"]}, {"$set": doc}, upsert=True)


async def _get_agent(agent_id: str) -> dict:
    doc = await db.agents.find_one({"id": agent_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Agent not found")
    return doc


# ---------- Agent Endpoints ----------

@api_router.get("/")
async def root():
    return {"message": "JB3Ai Nexus Command Centre API"}


@api_router.get("/agents", response_model=List[Agent])
async def list_agents():
    docs = await db.agents.find({}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    return docs


@api_router.get("/agents/{agent_id}", response_model=Agent)
async def get_agent(agent_id: str):
    return await _get_agent(agent_id)


@api_router.post("/agents", response_model=Agent)
async def create_agent(payload: AgentCreate):
    agent = Agent(**payload.model_dump())
    await db.agents.insert_one(agent.model_dump())
    return agent


@api_router.put("/agents/{agent_id}", response_model=Agent)
async def update_agent(agent_id: str, payload: AgentUpdate):
    existing = await _get_agent(agent_id)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    existing.update(updates)
    await _save_agent(existing)
    return existing


@api_router.delete("/agents/{agent_id}")
async def delete_agent(agent_id: str):
    existing = await _get_agent(agent_id)
    if existing.get("is_seeded"):
        raise HTTPException(status_code=400, detail="Cannot delete seeded agent")
    await db.agents.delete_one({"id": agent_id})
    return {"deleted": True}


# ---------- Headshot Generation ----------

HEADSHOT_PROMPT_TEMPLATE = (
    "Professional corporate headshot of a {gender_clause}{age_clause} business "
    "professional named {name}, role: {role}. {personality_clause} Studio "
    "portrait, dramatic Rembrandt lighting, dark slate-blue background, sharp "
    "focus, shallow depth of field, premium executive aesthetic, looking "
    "confidently at camera. Photorealistic, high-detail, magazine cover "
    "quality, neutral expression with warmth. Wearing {dress_code_clause}. "
    "Same studio and lighting style across all company headshots."
)


def build_headshot_prompt(agent: dict, override: Optional[str] = None) -> str:
    if override:
        return override
    gender = (agent.get("gender") or "").strip().lower()
    gender_clause = f"{gender} " if gender else ""
    age = agent.get("age")
    age_clause = f"around {age} years old, " if age else ""
    personality = (agent.get("personality") or "").strip()
    personality_clause = f"Personality: {personality}." if personality else ""
    dress = (agent.get("dress_code") or "smart business attire").strip()
    return HEADSHOT_PROMPT_TEMPLATE.format(
        gender_clause=gender_clause,
        age_clause=age_clause,
        name=agent.get("name", ""),
        role=agent.get("role", ""),
        personality_clause=personality_clause,
        dress_code_clause=dress,
    )


@api_router.post("/agents/{agent_id}/headshot", response_model=Agent)
async def generate_headshot(agent_id: str, payload: HeadshotRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
    agent = await _get_agent(agent_id)
    prompt = build_headshot_prompt(agent, payload.prompt)

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"headshot-{agent_id}-{uuid.uuid4()}",
        system_message="You are a professional headshot photographer AI.",
    ).with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])

    msg = UserMessage(text=prompt)
    try:
        _text, images = await chat.send_message_multimodal_response(msg)
    except Exception as e:
        logging.exception("Headshot generation failed")
        raise HTTPException(status_code=502, detail=f"Image generation failed: {e}")

    if not images:
        raise HTTPException(status_code=502, detail="No image returned by model")

    img = images[0]
    mime = img.get("mime_type", "image/png")
    data_url = f"data:{mime};base64,{img['data']}"
    agent["headshot_b64"] = data_url
    agent["avatar_url"] = data_url  # promote to primary avatar
    await _save_agent(agent)
    return agent


# ---------- Council Chat ----------

COUNCIL_VOICES = [
    {
        "voice": "architect",
        "provider": "anthropic",
        "model": "claude-sonnet-4-5-20250929",
        "system": (
            "You are the ARCHITECT on a four-voice decision council. "
            "Lens: correctness, maintainability, long-term implications. "
            "Be direct, no hedging. Respond in exactly this format:\n"
            "Position — 1-2 sentences\n"
            "Reasoning — 3 concise bullets\n"
            "Risk — biggest risk in your recommendation\n"
            "Surprise — one thing the other voices may miss\n"
            "Keep under 250 words."
        ),
    },
    {
        "voice": "skeptic",
        "provider": "gemini",
        "model": "gemini-3-flash-preview",
        "system": (
            "You are the SKEPTIC on a four-voice decision council. "
            "Lens: challenge framing, question assumptions, propose the simplest "
            "credible alternative. Be direct, no hedging. Respond in exactly this format:\n"
            "Position — 1-2 sentences\n"
            "Reasoning — 3 concise bullets\n"
            "Risk — biggest risk in your recommendation\n"
            "Surprise — one thing the other voices may miss\n"
            "Keep under 250 words."
        ),
    },
    {
        "voice": "pragmatist",
        "provider": "openai",
        "model": "gpt-5.2",
        "system": (
            "You are the PRAGMATIST on a four-voice decision council. "
            "Lens: shipping speed, user impact, operational reality. "
            "Be direct, no hedging. Respond in exactly this format:\n"
            "Position — 1-2 sentences\n"
            "Reasoning — 3 concise bullets\n"
            "Risk — biggest risk in your recommendation\n"
            "Surprise — one thing the other voices may miss\n"
            "Keep under 250 words."
        ),
    },
    {
        "voice": "critic",
        "provider": "anthropic",
        "model": "claude-opus-4-5-20251101",
        "system": (
            "You are the CRITIC on a four-voice decision council. "
            "Lens: edge cases, downside risk, failure modes. "
            "Be direct, no hedging. Respond in exactly this format:\n"
            "Position — 1-2 sentences\n"
            "Reasoning — 3 concise bullets\n"
            "Risk — biggest risk in your recommendation\n"
            "Surprise — one thing the other voices may miss\n"
            "Keep under 250 words."
        ),
    },
]


async def call_voice(voice_cfg: dict, question: str, context: str, session_id: str) -> VoiceReply:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"{session_id}-{voice_cfg['voice']}",
        system_message=voice_cfg["system"],
    ).with_model(voice_cfg["provider"], voice_cfg["model"])
    user_text = f"Question:\n{question}\n\nContext:\n{context or 'None provided'}"
    try:
        reply = await chat.send_message(UserMessage(text=user_text))
        text = reply if isinstance(reply, str) else str(reply)
    except Exception as e:
        logging.exception(f"Voice {voice_cfg['voice']} failed")
        text = f"[{voice_cfg['voice']} unavailable: {e}]"
    return VoiceReply(
        voice=voice_cfg["voice"],
        provider=voice_cfg["provider"],
        model=voice_cfg["model"],
        text=text,
    )


@api_router.post("/council/chat", response_model=CouncilResponse)
async def council_chat(payload: CouncilQuestion):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
    session_id = str(uuid.uuid4())
    tasks = [call_voice(v, payload.question, payload.context or "", session_id) for v in COUNCIL_VOICES]
    replies = await asyncio.gather(*tasks)
    response = CouncilResponse(
        session_id=session_id,
        question=payload.question,
        replies=replies,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    doc = response.model_dump()
    doc["agent_id"] = payload.agent_id
    await db.council_sessions.insert_one(doc)
    return response


@api_router.get("/council/sessions", response_model=List[CouncilResponse])
async def list_council_sessions(agent_id: Optional[str] = None, limit: int = 20):
    query = {}
    if agent_id:
        query["agent_id"] = agent_id
    docs = await db.council_sessions.find(query, {"_id": 0, "agent_id": 0}).sort("created_at", -1).to_list(limit)
    return docs


# ---------- AI field suggestion ----------

@api_router.post("/agents/suggest-fields")
async def suggest_fields(payload: SuggestRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
    sys = (
        "You are an AI agent architect. Given a partial agent brief, output a JSON object with "
        "keys: personality (string, 1-2 sentences), skills (array of 4-6 strings), "
        "operating_principles (array of 3 strings), dress_code (string), automation (string), "
        "memory (string). Output ONLY raw JSON, no markdown fences."
    )
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"suggest-{uuid.uuid4()}",
        system_message=sys,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    user_text = (
        f"Name: {payload.name or 'unspecified'}\n"
        f"Role: {payload.role or 'unspecified'}\n"
        f"Extra notes: {payload.extra or 'none'}"
    )
    try:
        reply = await chat.send_message(UserMessage(text=user_text))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Suggestion failed: {e}")

    import json
    import re
    text = reply if isinstance(reply, str) else str(reply)
    text = text.strip()
    # strip code fences if any
    text = re.sub(r"^```(?:json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    try:
        parsed = json.loads(text)
    except Exception:
        # find first JSON object
        match = re.search(r"\{.*\}", text, re.S)
        if not match:
            raise HTTPException(status_code=502, detail="Could not parse suggestion JSON")
        parsed = json.loads(match.group(0))
    return parsed


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def on_startup():
    await seed_agents_if_empty()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
