"""
evaluate.py  —  /evaluate endpoint + auto-save to DB.
Imports ONLY from shared.py + database.py — zero circular deps.
"""

import json
import re
import time
from typing import Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from shared import verify_api_key, call_gemini, GEMINI_MODEL
from database import get_db
import crud as crud

router = APIRouter()

# ─────────────────────────────────────────────────────────────────────────────
# Pydantic models
# ─────────────────────────────────────────────────────────────────────────────

class EvaluateRequest(BaseModel):
    subject:        str           = Field(...,               description="Subject name, e.g. 'Physics'")
    fileName:       str           = Field(default="unknown", description="Original filename")
    markdown:       str           = Field(...,               description="Full markdown text from /ocr")
    model:          str           = Field(default=GEMINI_MODEL)
    # DB linkage (optional — pass these if you want auto-save)
    student_id:     Optional[int] = Field(None, description="Student ID from /api/students/register")
    ocr_session_id: Optional[int] = Field(None, description="OCR session ID returned by /ocr")


class BreakdownItem(BaseModel):
    category: str
    score:    int
    max:      int
    comment:  str


class EvaluateResponse(BaseModel):
    subject:       str
    fileName:      str
    model:         str
    totalScore:    int
    maxScore:      int
    grade:         str
    feedback:      str
    breakdown:     list[BreakdownItem]
    suggestions:   list[str]
    # DB record id — present when auto-saved
    evaluation_id: Optional[int] = None


# ─────────────────────────────────────────────────────────────────────────────
# Prompt
# ─────────────────────────────────────────────────────────────────────────────

EVALUATE_PROMPT = """\
You are an expert College Student board-exam evaluator for {subject}.

A student's handwritten notes have been OCR-extracted into markdown below.
Evaluate them rigorously against typical College Student board exam expectations.

NOTES (markdown):
─────────────────────────────────────────
{markdown}
─────────────────────────────────────────

SCORING RUBRIC (each category is out of 20, total out of 100):
1. Content Accuracy       — Are facts, definitions, formulas, laws correct?
2. Completeness           — Are all key topics/subtopics adequately covered?
3. Clarity & Structure    — Is the note well-organised, clearly written?
4. Key Terms & Formulas   — Are important terms defined and formulas present?
5. Examples & Application — Are illustrative examples or applications included?

GRADING SCALE:
  90–100 → A+    80–89 → A    70–79 → B+
  60–69  → B     50–59 → C    < 50  → D

RESPOND WITH ONLY a single valid JSON object — no markdown fences, no prose:
{{
  "totalScore": <integer 0–100>,
  "maxScore": 100,
  "grade": "<A+|A|B+|B|C|D>",
  "feedback": "<2–3 sentence overall summary of strengths and weaknesses>",
  "breakdown": [
    {{ "category": "Content Accuracy",       "score": <int>, "max": 20, "comment": "<1 sentence>" }},
    {{ "category": "Completeness",           "score": <int>, "max": 20, "comment": "<1 sentence>" }},
    {{ "category": "Clarity & Structure",    "score": <int>, "max": 20, "comment": "<1 sentence>" }},
    {{ "category": "Key Terms & Formulas",   "score": <int>, "max": 20, "comment": "<1 sentence>" }},
    {{ "category": "Examples & Application", "score": <int>, "max": 20, "comment": "<1 sentence>" }}
  ],
  "suggestions": [
    "<specific actionable improvement 1>",
    "<specific actionable improvement 2>",
    "<specific actionable improvement 3>"
  ]
}}"""


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _grade_from_score(score: int) -> str:
    if score >= 90: return "A+"
    if score >= 80: return "A"
    if score >= 70: return "B+"
    if score >= 60: return "B"
    if score >= 50: return "C"
    return "D"


def _strip_json_fences(raw: str) -> str:
    raw = raw.strip()
    raw = re.sub(r"^```(?:json)?\s*", "", raw, flags=re.IGNORECASE)
    raw = re.sub(r"\s*```$", "", raw)
    return raw.strip()


def _parse_response(raw: str, subject: str, file_name: str, model: str) -> EvaluateResponse:
    try:
        data = json.loads(_strip_json_fences(raw))
    except json.JSONDecodeError as e:
        m = re.search(r"\{.*\}", raw, re.DOTALL)
        if m:
            try:
                data = json.loads(m.group(0))
            except Exception:
                raise HTTPException(502, f"Gemini returned invalid JSON: {e}\n\nRaw: {raw[:400]}")
        else:
            raise HTTPException(502, f"Gemini returned invalid JSON: {e}\n\nRaw: {raw[:400]}")

    total    = int(data.get("totalScore", 0))
    max_s    = int(data.get("maxScore", 100))
    grade    = data.get("grade") or _grade_from_score(total)
    feedback = data.get("feedback", "").strip()

    breakdown, recalc = [], 0
    for item in data.get("breakdown", []):
        s = int(item.get("score", 0))
        recalc += s
        breakdown.append(BreakdownItem(
            category=item.get("category", "Unknown"),
            score=s,
            max=int(item.get("max", 20)),
            comment=item.get("comment", "").strip(),
        ))

    if breakdown and abs(recalc - total) > 5:
        total = recalc

    suggestions = [str(s).strip() for s in data.get("suggestions", []) if str(s).strip()]

    return EvaluateResponse(
        subject=subject, fileName=file_name, model=model,
        totalScore=total, maxScore=max_s, grade=grade,
        feedback=feedback, breakdown=breakdown, suggestions=suggestions,
    )


# ─────────────────────────────────────────────────────────────────────────────
# Route
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/evaluate", response_model=EvaluateResponse)
async def evaluate(
    body: EvaluateRequest,
    _:    bool    = Depends(verify_api_key),
    db:   Session = Depends(get_db),
):
    if not body.markdown.strip():
        raise HTTPException(400, "markdown field is empty — nothing to evaluate")

    MAX_CHARS = 28_000
    markdown  = body.markdown
    truncated = False
    if len(markdown) > MAX_CHARS:
        markdown  = markdown[:MAX_CHARS] + "\n\n[...truncated for evaluation...]"
        truncated = True
        print(f"   ✂️  Markdown truncated to {MAX_CHARS:,} chars")

    prompt = EVALUATE_PROMPT.format(subject=body.subject, markdown=markdown)

    print(f"\n🎓 Evaluating {body.fileName!r}  subject={body.subject!r}  {len(markdown):,} chars")
    t0  = time.time()
    raw = call_gemini([{"text": prompt}])
    print(f"   ✅ done in {time.time() - t0:.1f}s  |  raw[:120]: {raw[:120].replace(chr(10),' ')}")

    result = _parse_response(raw, body.subject, body.fileName, body.model)

    if truncated:
        result.feedback = "[Note truncated for evaluation] " + result.feedback

    print(f"   📊 {result.totalScore}/{result.maxScore}  grade={result.grade}")

    # ── Auto-save to DB ───────────────────────────────────────────────────────
    try:
        ev_record = crud.create_evaluation(
            db             = db,
            subject        = result.subject,
            filename       = result.fileName,
            total_score    = result.totalScore,
            max_score      = result.maxScore,
            grade          = result.grade,
            feedback       = result.feedback,
            breakdown_items= [
                {"category": b.category, "score": b.score, "max": b.max, "comment": b.comment}
                for b in result.breakdown
            ],
            suggestions    = result.suggestions,
            model_used     = result.model,
            student_id     = body.student_id,
            ocr_session_id = body.ocr_session_id,
        )
        result.evaluation_id = ev_record.id
        print(f"   💾 Saved → evaluations.id={ev_record.id}")
    except Exception as exc:
        # DB failure must NOT break the API response
        print(f"   ⚠️  DB save failed (non-fatal): {exc}")

    return result
