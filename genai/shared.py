"""
shared.py  —  shared config + helpers used by both server.py and evaluate.py.
Neither server.py nor evaluate.py import each other — both import from here.
"""

import os
import time
from fastapi import HTTPException, Header
from dotenv import load_dotenv
load_dotenv()
# ── Config ────────────────────────────────────────────────────────────────────
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
GEMINI_MODEL   = "gemini-2.5-flash"
API_KEY        = os.environ.get("SERVER_API_KEY", "hfdh464ygfsg4r5654g")

# Shared Gemini client — set once during FastAPI lifespan in server.py
client = None  # type: ignore


# ── Auth ──────────────────────────────────────────────────────────────────────
def verify_api_key(x_api_key: str = Header(default="")) -> bool:
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return True


# ── Gemini call ───────────────────────────────────────────────────────────────
def call_gemini(parts: list, retries: int = 3) -> str:
    if client is None:
        raise HTTPException(503, "Gemini client not ready")
    for attempt in range(retries):
        try:
            res = client.models.generate_content(
                model=GEMINI_MODEL, contents=[{"parts": parts}]
            )
            return res.text.strip()
        except Exception as e:
            if "429" in str(e) and attempt < retries - 1:
                wait = 30 * (attempt + 1)
                print(f"⏳ Rate limited — retrying in {wait}s...")
                time.sleep(wait)
            else:
                raise