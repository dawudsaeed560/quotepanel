import asyncio
from contextlib import suppress
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import logging
import os
from pathlib import Path
import random
import string
from typing import List, Optional
import uuid

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response
import jwt
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get("DB_NAME", "quotepanel")]

JWT_SECRET = os.environ.get("JWT_SECRET", "change-me-in-render-env")
JWT_ALG = "HS256"
SESSION_DAYS = 14

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("email", ASCENDING)], name="email", unique=True)],
    "widgets": [
        IndexModel([("widget_id", ASCENDING)], name="widget_id", unique=True),
        IndexModel([("owner_id", ASCENDING)], name="owner_id"),
    ],
    "leads": [
        IndexModel([("widget_id", ASCENDING)], name="widget_id"),
        IndexModel([("created_at", DESCENDING)], name="created_at_desc"),
    ],
}


async def ensure_indexes() -> None:
    for col, models in INDEXES.items():
        for m in models:
            try:
                await db[col].create_indexes([m])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s): %s", col, exc)


app = FastAPI(title="QuotePanel SaaS API")
api = APIRouter(prefix="/api")


def hash_pw(pw: str, salt: str | None = None) -> str:
    salt = salt or os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 120_000).hex()
    return f"{salt}${dk}"


def verify_pw(pw: str, stored: str) -> bool:
    salt, _, dk = stored.partition("$")
    return hmac.compare_digest(hash_pw(pw, salt), stored) if salt and dk else False


def make_id(prefix: str, length: int = 8) -> str:
    chars = string.ascii_lowercase + string.digits
    return f"{prefix}_{''.join(random.choices(chars, k=length))}"


def current_user(request: Request) -> dict:
    token = request.cookies.get("qp_token")
    auth = request.headers.get("Authorization", "")
    if not token and auth.startswith("Bearer "):
        token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not logged in")
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Session expired — please log in again")


# --- Schemas ---
class SignupBody(BaseModel):
    business_name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=6, max_length=120)


class LoginBody(BaseModel):
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=1, max_length=120)


class QuoteItem(BaseModel):
    id: str = Field(default_factory=lambda: make_id("itm", 6))
    code: str = Field(default="JOB", max_length=20)
    label: str = Field(min_length=1, max_length=100)
    price: float = Field(ge=0, le=100_000)


class WidgetUpdate(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    subtitle: str = Field(default="Select the jobs you need for an instant guide price.", max_length=200)
    phone: str = Field(default="", max_length=30)
    accent_color: str = Field(default="#facc15", max_length=20)
    cta_label: str = Field(default="Lock in this quote", max_length=50)
    items: List[QuoteItem] = Field(min_length=1, max_length=40)


class LeadCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=6, max_length=30)
    postcode: str = Field(min_length=2, max_length=20)
    notes: str = Field(default="", max_length=400)
    selected_items: List[QuoteItem] = Field(min_length=1, max_length=40)


DEFAULT_ITEMS = [
    {"id": "itm_1", "code": "32A", "label": "EV charger 7kW install", "price": 895.0},
    {"id": "itm_2", "code": "100A", "label": "Consumer unit upgrade", "price": 550.0},
    {"id": "itm_3", "code": "6A", "label": "EICR safety report", "price": 160.0},
    {"id": "itm_4", "code": "16A", "label": "Extra double socket", "price": 95.0},
]


def set_session(response: Response, user: dict) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    token = jwt.encode({"sub": user["user_id"], "email": user["email"], "exp": exp}, JWT_SECRET, algorithm=JWT_ALG)
    response.set_cookie("qp_token", token, httponly=True, secure=True, samesite="none", max_age=SESSION_DAYS * 86400, path="/")
    return token


# --- Auth Routes ---
@api.post("/auth/signup")
async def signup(body: SignupBody, response: Response):
    email = body.email.strip().lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user_id = make_id("usr", 10)
    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "user_id": user_id,
        "business_name": body.business_name.strip(),
        "email": email,
        "password_hash": hash_pw(body.password),
        "plan": "trial",
        "created_at": now,
    }
    await db.users.insert_one(user_doc)
    widget_id = make_id("qp", 8)
    widget_doc = {
        "widget_id": widget_id,
        "owner_id": user_id,
        "business_name": body.business_name.strip(),
        "title": "Price it from the panel.",
        "subtitle": "Toggle the jobs you need for an instant guide price.",
        "phone": "",
        "accent_color": "#facc15",
        "cta_label": "Lock in this quote",
        "items": DEFAULT_ITEMS,
        "updated_at": now,
    }
    await db.widgets.insert_one(widget_doc)
    token = set_session(response, user_doc)
    return {"token": token, "user": {"user_id": user_id, "business_name": user_doc["business_name"], "email": email, "plan": "trial"}, "widget_id": widget_id}


@api.post("/auth/login")
async def login(body: LoginBody, response: Response):
    email = body.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_pw(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = set_session(response, user)
    return {"token": token, "user": {"user_id": user["user_id"], "business_name": user["business_name"], "email": email, "plan": user.get("plan", "trial")}}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("qp_token", path="/", secure=True, samesite="none")
    return {"ok": True}


@api.get("/me")
async def me(payload: dict = Depends(current_user)):
    user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    widget = await db.widgets.find_one({"owner_id": user["user_id"]}, {"_id": 0})
    return {"user": user, "widget": widget}


# --- Dashboard Widget & Leads Routes ---
@api.put("/widget")
async def update_widget(body: WidgetUpdate, payload: dict = Depends(current_user)):
    now = datetime.now(timezone.utc).isoformat()
    res = await db.widgets.find_one_and_update(
        {"owner_id": payload["sub"]},
        {"$set": {**body.model_dump(), "updated_at": now}},
        projection={"_id": 0},
        return_document=True,
    )
    if not res:
        raise HTTPException(status_code=404, detail="Widget not found")
    return res


@api.get("/leads")
async def get_leads(payload: dict = Depends(current_user), limit: int = Query(200, ge=1, le=500)):
    widget = await db.widgets.find_one({"owner_id": payload["sub"]}, {"_id": 0, "widget_id": 1})
    if not widget:
        return []
    return await db.leads.find({"widget_id": widget["widget_id"]}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)


@api.patch("/leads/{lead_id}/status")
async def set_lead_status(lead_id: str, status: str = Query(..., pattern="^(new|contacted|won)$"), payload: dict = Depends(current_user)):
    widget = await db.widgets.find_one({"owner_id": payload["sub"]}, {"_id": 0, "widget_id": 1})
    if not widget:
        raise HTTPException(status_code=404, detail="Widget not found")
    res = await db.leads.find_one_and_update(
        {"lead_id": lead_id, "widget_id": widget["widget_id"]},
        {"$set": {"status": status}},
        projection={"_id": 0},
        return_document=True,
    )
    if not res:
        raise HTTPException(status_code=404, detail="Lead not found")
    return res


# --- Public Embed Routes (No Login Required) ---
@api.get("/public/widget/{widget_id}")
async def public_widget(widget_id: str):
    w = await db.widgets.find_one({"widget_id": widget_id}, {"_id": 0, "owner_id": 0})
    if not w:
        raise HTTPException(status_code=404, detail="Quote widget not found")
    return w


@api.post("/public/widget/{widget_id}/leads")
async def submit_lead(widget_id: str, body: LeadCreate):
    w = await db.widgets.find_one({"widget_id": widget_id}, {"_id": 0, "widget_id": 1})
    if not w:
        raise HTTPException(status_code=404, detail="Quote widget not found")
    total = round(sum(i.price for i in body.selected_items), 2)
    lead_id = make_id("ld", 8)
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "lead_id": lead_id,
        "widget_id": widget_id,
        "customer_name": body.customer_name.strip(),
        "phone": body.phone.strip(),
        "postcode": body.postcode.strip().upper(),
        "notes": body.notes.strip(),
        "selected_items": [i.model_dump() for i in body.selected_items],
        "total_price": total,
        "status": "new",
        "created_at": now,
    }
    await db.leads.insert_one(doc)
    return {"lead_id": lead_id, "total_price": total, "created_at": now}


@api.get("/")
async def health():
    return {"status": "ok", "service": "QuotePanel SaaS"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def on_shutdown():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
