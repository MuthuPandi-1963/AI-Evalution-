"""
crud.py — All database read/write logic for EduAI.eval.
Call these from your route handlers — never put raw SQL in routes.
"""

import json
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from database import Student, OcrSession, Evaluation, EvaluationBreakdown


# ─────────────────────────────────────────────────────────────────────────────
# Student
# ─────────────────────────────────────────────────────────────────────────────

def create_student(db: Session, data: dict) -> Student:
    """
    data keys: first_name, last_name, email, phone?, college?,
               degree?, year_of_study?, roll_number?, subjects? (list[str])
    """
    subjects = data.get("subjects")
    if isinstance(subjects, list):
        subjects = ",".join(subjects)

    student = Student(
        first_name    = data["first_name"],
        last_name     = data["last_name"],
        email         = data["email"],
        phone         = data.get("phone"),
        college       = data.get("college"),
        degree        = data.get("degree"),
        year_of_study = data.get("year_of_study"),
        roll_number   = data.get("roll_number"),
        subjects      = subjects,
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


def get_student(db: Session, student_id: int) -> Optional[Student]:
    return db.query(Student).filter(Student.id == student_id).first()


def get_student_by_email(db: Session, email: str) -> Optional[Student]:
    return db.query(Student).filter(Student.email == email).first()


def list_students(db: Session, skip: int = 0, limit: int = 50) -> list[Student]:
    return db.query(Student).order_by(desc(Student.created_at)).offset(skip).limit(limit).all()


def update_student(db: Session, student_id: int, data: dict) -> Optional[Student]:
    student = get_student(db, student_id)
    if not student:
        return None
    for field in ("first_name", "last_name", "phone", "college", "degree", "year_of_study", "roll_number"):
        if field in data:
            setattr(student, field, data[field])
    if "subjects" in data:
        s = data["subjects"]
        student.subjects = ",".join(s) if isinstance(s, list) else s
    student.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(student)
    return student


def delete_student(db: Session, student_id: int) -> bool:
    student = get_student(db, student_id)
    if not student:
        return False
    db.delete(student)
    db.commit()
    return True


# ─────────────────────────────────────────────────────────────────────────────
# OCR Session
# ─────────────────────────────────────────────────────────────────────────────

def create_ocr_session(
    db: Session,
    filename: str,
    markdown_full: str,
    page_count: int = 1,
    model_used: str = "",
    file_size: int = 0,
    student_id: Optional[int] = None,
) -> OcrSession:
    session = OcrSession(
        student_id    = student_id,
        filename      = filename,
        file_size     = file_size,
        page_count    = page_count,
        model_used    = model_used,
        markdown_full = markdown_full,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def get_ocr_session(db: Session, session_id: int) -> Optional[OcrSession]:
    return db.query(OcrSession).filter(OcrSession.id == session_id).first()


def list_ocr_sessions(
    db: Session,
    student_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
) -> list[OcrSession]:
    q = db.query(OcrSession)
    if student_id is not None:
        q = q.filter(OcrSession.student_id == student_id)
    return q.order_by(desc(OcrSession.created_at)).offset(skip).limit(limit).all()


# ─────────────────────────────────────────────────────────────────────────────
# Evaluation
# ─────────────────────────────────────────────────────────────────────────────

def create_evaluation(
    db: Session,
    subject: str,
    filename: str,
    total_score: int,
    max_score: int,
    grade: str,
    feedback: str,
    breakdown_items: list[dict],   # [{"category":…,"score":…,"max":…,"comment":…}]
    suggestions: list[str],
    model_used: str = "",
    student_id: Optional[int] = None,
    ocr_session_id: Optional[int] = None,
) -> Evaluation:

    percentage = round((total_score / max_score) * 100, 2) if max_score else 0.0

    evaluation = Evaluation(
        student_id     = student_id,
        ocr_session_id = ocr_session_id,
        subject        = subject,
        filename       = filename,
        model_used     = model_used,
        total_score    = total_score,
        max_score      = max_score,
        percentage     = percentage,
        grade          = grade,
        feedback       = feedback,
        suggestions    = json.dumps(suggestions),
    )
    db.add(evaluation)
    db.flush()   # get evaluation.id before inserting breakdown

    for item in breakdown_items:
        db.add(EvaluationBreakdown(
            evaluation_id = evaluation.id,
            category      = item.get("category", ""),
            score         = int(item.get("score", 0)),
            max_score     = int(item.get("max", 20)),
            comment       = item.get("comment", ""),
        ))

    db.commit()
    db.refresh(evaluation)
    return evaluation


def get_evaluation(db: Session, evaluation_id: int) -> Optional[Evaluation]:
    return db.query(Evaluation).filter(Evaluation.id == evaluation_id).first()


def list_evaluations(
    db: Session,
    student_id: Optional[int] = None,
    subject: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
) -> list[Evaluation]:
    q = db.query(Evaluation)
    if student_id is not None:
        q = q.filter(Evaluation.student_id == student_id)
    if subject:
        q = q.filter(Evaluation.subject.ilike(f"%{subject}%"))
    return q.order_by(desc(Evaluation.created_at)).offset(skip).limit(limit).all()


def student_stats(db: Session, student_id: int) -> dict:
    """Aggregate stats for a student's dashboard."""
    rows = (
        db.query(Evaluation)
        .filter(Evaluation.student_id == student_id)
        .all()
    )
    if not rows:
        return {"total_evaluations": 0}

    by_subject: dict[str, list[int]] = {}
    for r in rows:
        by_subject.setdefault(r.subject, []).append(r.total_score)

    return {
        "total_evaluations": len(rows),
        "average_score"    : round(sum(r.total_score for r in rows) / len(rows), 1),
        "best_score"       : max(r.total_score for r in rows),
        "worst_score"      : min(r.total_score for r in rows),
        "subjects_attempted": list(by_subject.keys()),
        "per_subject_avg"  : {
            subj: round(sum(scores) / len(scores), 1)
            for subj, scores in by_subject.items()
        },
    }
