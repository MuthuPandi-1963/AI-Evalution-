"""
routes_db.py — REST API for student registration, OCR sessions, and evaluations.

Mount this router in server.py:
    from routes_db import router as db_router
    app.include_router(db_router, prefix="/api", tags=["database"])
"""

import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from database import get_db
from shared import verify_api_key
import crud as crud

router = APIRouter()


# ─────────────────────────────────────────────────────────────────────────────
# Pydantic schemas
# ─────────────────────────────────────────────────────────────────────────────

class StudentCreate(BaseModel):
    first_name:    str            = Field(..., min_length=1, max_length=80)
    last_name:     str            = Field(..., min_length=1, max_length=80)
    email:         EmailStr
    phone:         Optional[str]  = None
    college:       Optional[str]  = None
    degree:        Optional[str]  = None
    year_of_study: Optional[str]  = None
    roll_number:   Optional[str]  = None
    subjects:      list[str]      = Field(default_factory=list)


class StudentUpdate(BaseModel):
    first_name:    Optional[str]       = None
    last_name:     Optional[str]       = None
    phone:         Optional[str]       = None
    college:       Optional[str]       = None
    degree:        Optional[str]       = None
    year_of_study: Optional[str]       = None
    roll_number:   Optional[str]       = None
    subjects:      Optional[list[str]] = None


class StudentOut(BaseModel):
    id:            int
    first_name:    str
    last_name:     str
    email:         str
    phone:         Optional[str]
    college:       Optional[str]
    degree:        Optional[str]
    year_of_study: Optional[str]
    roll_number:   Optional[str]
    subjects:      list[str]
    created_at:    str

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_safe(cls, obj) -> "StudentOut":
        return cls(
            id            = obj.id,
            first_name    = obj.first_name,
            last_name     = obj.last_name,
            email         = obj.email,
            phone         = obj.phone,
            college       = obj.college,
            degree        = obj.degree,
            year_of_study = obj.year_of_study,
            roll_number   = obj.roll_number,
            subjects      = [s.strip() for s in (obj.subjects or "").split(",") if s.strip()],
            created_at    = obj.created_at.isoformat() if obj.created_at else "",
        )


# ── Link OCR session to student ───────────────────────────────────────────────

class LinkOcrRequest(BaseModel):
    ocr_session_id: int
    student_id:     int


# ── Evaluation link request (called after /evaluate) ─────────────────────────

class SaveEvaluationRequest(BaseModel):
    student_id:     Optional[int] = None
    ocr_session_id: Optional[int] = None
    subject:        str
    filename:       str
    model_used:     str           = ""
    total_score:    int
    max_score:      int           = 100
    grade:          str
    feedback:       str
    suggestions:    list[str]     = Field(default_factory=list)
    breakdown: list[dict]         = Field(default_factory=list)
    # breakdown item shape: {category, score, max, comment}


class BreakdownOut(BaseModel):
    category:  str
    score:     int
    max_score: int
    comment:   Optional[str]

    model_config = {"from_attributes": True}


class EvaluationOut(BaseModel):
    id:             int
    student_id:     Optional[int]
    ocr_session_id: Optional[int]
    subject:        str
    filename:       str
    model_used:     Optional[str]
    total_score:    int
    max_score:      int
    percentage:     float
    grade:          str
    feedback:       Optional[str]
    suggestions:    list[str]
    breakdown:      list[BreakdownOut]
    created_at:     str

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_safe(cls, obj) -> "EvaluationOut":
        try:
            suggestions = json.loads(obj.suggestions or "[]")
        except Exception:
            suggestions = []
        return cls(
            id             = obj.id,
            student_id     = obj.student_id,
            ocr_session_id = obj.ocr_session_id,
            subject        = obj.subject,
            filename       = obj.filename,
            model_used     = obj.model_used,
            total_score    = obj.total_score,
            max_score      = obj.max_score,
            percentage     = obj.percentage,
            grade          = obj.grade,
            feedback       = obj.feedback,
            suggestions    = suggestions,
            breakdown      = [
                BreakdownOut(
                    category  = b.category,
                    score     = b.score,
                    max_score = b.max_score,
                    comment   = b.comment,
                ) for b in (obj.breakdown or [])
            ],
            created_at = obj.created_at.isoformat() if obj.created_at else "",
        )


class OcrSessionOut(BaseModel):
    id:         int
    student_id: Optional[int]
    filename:   str
    file_size:  Optional[int]
    page_count: int
    model_used: Optional[str]
    created_at: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_safe(cls, obj) -> "OcrSessionOut":
        return cls(
            id         = obj.id,
            student_id = obj.student_id,
            filename   = obj.filename,
            file_size  = obj.file_size,
            page_count = obj.page_count,
            model_used = obj.model_used,
            created_at = obj.created_at.isoformat() if obj.created_at else "",
        )


# ─────────────────────────────────────────────────────────────────────────────
# Student routes  /api/students/…
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/students/register", response_model=StudentOut, status_code=201)
def register_student(
    body: StudentCreate,
    db:   Session = Depends(get_db),
    _:    bool    = Depends(verify_api_key),
):
    """Register a new student. Email must be unique."""
    if crud.get_student_by_email(db, body.email):
        raise HTTPException(409, f"Email already registered: {body.email}")
    student = crud.create_student(db, body.model_dump())
    return StudentOut.from_orm_safe(student)


@router.get("/students", response_model=list[StudentOut])
def list_students(
    skip:  int = Query(0,  ge=0),
    limit: int = Query(50, ge=1, le=200),
    db:    Session = Depends(get_db),
    _:     bool    = Depends(verify_api_key),
):
    return [StudentOut.from_orm_safe(s) for s in crud.list_students(db, skip, limit)]


@router.get("/students/{student_id}", response_model=StudentOut)
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    _:  bool    = Depends(verify_api_key),
):
    s = crud.get_student(db, student_id)
    if not s:
        raise HTTPException(404, f"Student {student_id} not found")
    return StudentOut.from_orm_safe(s)


@router.patch("/students/{student_id}", response_model=StudentOut)
def update_student(
    student_id: int,
    body: StudentUpdate,
    db:   Session = Depends(get_db),
    _:    bool    = Depends(verify_api_key),
):
    updated = crud.update_student(db, student_id, body.model_dump(exclude_none=True))
    if not updated:
        raise HTTPException(404, f"Student {student_id} not found")
    return StudentOut.from_orm_safe(updated)


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    _:  bool    = Depends(verify_api_key),
):
    if not crud.delete_student(db, student_id):
        raise HTTPException(404, f"Student {student_id} not found")


@router.get("/students/{student_id}/stats")
def student_stats(
    student_id: int,
    db: Session = Depends(get_db),
    _:  bool    = Depends(verify_api_key),
):
    """Aggregate marks summary for a student's dashboard."""
    if not crud.get_student(db, student_id):
        raise HTTPException(404, f"Student {student_id} not found")
    return crud.student_stats(db, student_id)


# ─────────────────────────────────────────────────────────────────────────────
# OCR session routes  /api/ocr-sessions/…
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/ocr-sessions", response_model=list[OcrSessionOut])
def list_ocr_sessions(
    student_id: Optional[int] = Query(None),
    skip:       int           = Query(0,  ge=0),
    limit:      int           = Query(50, ge=1, le=200),
    db:         Session       = Depends(get_db),
    _:          bool          = Depends(verify_api_key),
):
    sessions = crud.list_ocr_sessions(db, student_id=student_id, skip=skip, limit=limit)
    return [OcrSessionOut.from_orm_safe(s) for s in sessions]


@router.get("/ocr-sessions/{session_id}", response_model=OcrSessionOut)
def get_ocr_session(
    session_id: int,
    db: Session = Depends(get_db),
    _:  bool    = Depends(verify_api_key),
):
    s = crud.get_ocr_session(db, session_id)
    if not s:
        raise HTTPException(404, f"OCR session {session_id} not found")
    return OcrSessionOut.from_orm_safe(s)


# ─────────────────────────────────────────────────────────────────────────────
# Evaluation routes  /api/evaluations/…
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/evaluations", response_model=EvaluationOut, status_code=201)
def save_evaluation(
    body: SaveEvaluationRequest,
    db:   Session = Depends(get_db),
    _:    bool    = Depends(verify_api_key),
):
    """
    Persist an evaluation result after calling /evaluate.
    Called from your frontend or from evaluate.py after getting Gemini's response.
    """
    if body.student_id and not crud.get_student(db, body.student_id):
        raise HTTPException(404, f"Student {body.student_id} not found")

    ev = crud.create_evaluation(
        db             = db,
        subject        = body.subject,
        filename       = body.filename,
        total_score    = body.total_score,
        max_score      = body.max_score,
        grade          = body.grade,
        feedback       = body.feedback,
        breakdown_items= body.breakdown,
        suggestions    = body.suggestions,
        model_used     = body.model_used,
        student_id     = body.student_id,
        ocr_session_id = body.ocr_session_id,
    )
    return EvaluationOut.from_orm_safe(ev)


@router.get("/evaluations", response_model=list[EvaluationOut])
def list_evaluations(
    student_id: Optional[int] = Query(None),
    subject:    Optional[str] = Query(None),
    skip:       int           = Query(0,  ge=0),
    limit:      int           = Query(50, ge=1, le=200),
    db:         Session       = Depends(get_db),
    _:          bool          = Depends(verify_api_key),
):
    rows = crud.list_evaluations(db, student_id=student_id, subject=subject, skip=skip, limit=limit)
    return [EvaluationOut.from_orm_safe(r) for r in rows]


@router.get("/evaluations/{evaluation_id}", response_model=EvaluationOut)
def get_evaluation(
    evaluation_id: int,
    db: Session = Depends(get_db),
    _:  bool    = Depends(verify_api_key),
):
    ev = crud.get_evaluation(db, evaluation_id)
    if not ev:
        raise HTTPException(404, f"Evaluation {evaluation_id} not found")
    return EvaluationOut.from_orm_safe(ev)
