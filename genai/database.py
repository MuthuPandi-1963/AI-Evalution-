"""
database.py — SQLAlchemy models + session factory for EduAI.eval
Uses SQLite by default; swap DATABASE_URL for PostgreSQL/MySQL in production.

Tables:
  students        — registered student profiles
  ocr_sessions    — every /ocr upload (PDF or image)
  evaluations     — every /evaluate result, linked to student + ocr_session
  evaluation_breakdown — per-category scores for each evaluation
"""

import os
from datetime import datetime, timezone

from sqlalchemy import (
    create_engine, Column, Integer, String, Float, Text,
    DateTime, ForeignKey, UniqueConstraint, Index,
)
from sqlalchemy.orm import DeclarativeBase, relationship, sessionmaker, Session
from sqlalchemy.pool import StaticPool

# ── Config ────────────────────────────────────────────────────────────────────

DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "sqlite:///./eduai_eval.db",   # ← swap to "postgresql://user:pass@host/db" for prod
)

# SQLite needs special connect_args; ignored for other DBs
_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=_connect_args,
    poolclass=StaticPool if DATABASE_URL.startswith("sqlite") else None,
    echo=False,   # set True to log every SQL statement during dev
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# ── Base ──────────────────────────────────────────────────────────────────────

class Base(DeclarativeBase):
    pass


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ── Models ────────────────────────────────────────────────────────────────────

class Student(Base):
    """Registered student — created via POST /students/register."""
    __tablename__ = "students"

    id           = Column(Integer, primary_key=True, index=True)
    first_name   = Column(String(80),  nullable=False)
    last_name    = Column(String(80),  nullable=False)
    email        = Column(String(200), nullable=False, unique=True, index=True)
    phone        = Column(String(20),  nullable=True)
    college      = Column(String(200), nullable=True)
    degree       = Column(String(100), nullable=True)
    year_of_study= Column(String(20),  nullable=True)
    roll_number  = Column(String(60),  nullable=True)
    subjects     = Column(Text,        nullable=True)   # comma-separated
    created_at   = Column(DateTime(timezone=True), default=utcnow)
    updated_at   = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    ocr_sessions = relationship("OcrSession",  back_populates="student", cascade="all, delete-orphan")
    evaluations  = relationship("Evaluation",  back_populates="student", cascade="all, delete-orphan")

    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"

    def __repr__(self) -> str:
        return f"<Student id={self.id} email={self.email!r}>"


class OcrSession(Base):
    """One /ocr upload — stores what was uploaded and the raw extracted markdown."""
    __tablename__ = "ocr_sessions"

    id            = Column(Integer, primary_key=True, index=True)
    student_id    = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=True, index=True)
    filename      = Column(String(300), nullable=False)
    file_size     = Column(Integer,     nullable=True)   # bytes
    page_count    = Column(Integer,     default=1)
    model_used    = Column(String(100), nullable=True)
    markdown_full = Column(Text,        nullable=True)
    created_at    = Column(DateTime(timezone=True), default=utcnow)

    student     = relationship("Student",    back_populates="ocr_sessions")
    evaluations = relationship("Evaluation", back_populates="ocr_session", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_ocr_student_created", "student_id", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<OcrSession id={self.id} file={self.filename!r}>"


class Evaluation(Base):
    """One /evaluate call — marks, grade, feedback, linked to student + upload."""
    __tablename__ = "evaluations"

    id              = Column(Integer, primary_key=True, index=True)
    student_id      = Column(Integer, ForeignKey("students.id",     ondelete="CASCADE"), nullable=True, index=True)
    ocr_session_id  = Column(Integer, ForeignKey("ocr_sessions.id", ondelete="SET NULL"), nullable=True, index=True)
    subject         = Column(String(100), nullable=False, index=True)
    filename        = Column(String(300), nullable=False)
    model_used      = Column(String(100), nullable=True)
    total_score     = Column(Integer,     nullable=False)
    max_score       = Column(Integer,     default=100)
    percentage      = Column(Float,       nullable=False)    # computed: total/max*100
    grade           = Column(String(5),   nullable=False)
    feedback        = Column(Text,        nullable=True)
    suggestions     = Column(Text,        nullable=True)     # JSON array as text
    created_at      = Column(DateTime(timezone=True), default=utcnow)

    student     = relationship("Student",    back_populates="evaluations")
    ocr_session = relationship("OcrSession", back_populates="evaluations")
    breakdown   = relationship("EvaluationBreakdown", back_populates="evaluation", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_eval_student_subject", "student_id", "subject"),
        Index("ix_eval_created",         "created_at"),
    )

    def __repr__(self) -> str:
        return f"<Evaluation id={self.id} subject={self.subject!r} score={self.total_score}/{self.max_score}>"


class EvaluationBreakdown(Base):
    """Per-category score row (5 rows per Evaluation)."""
    __tablename__ = "evaluation_breakdown"

    id            = Column(Integer, primary_key=True, index=True)
    evaluation_id = Column(Integer, ForeignKey("evaluations.id", ondelete="CASCADE"), nullable=False, index=True)
    category      = Column(String(100), nullable=False)
    score         = Column(Integer,     nullable=False)
    max_score     = Column(Integer,     default=20)
    comment       = Column(Text,        nullable=True)

    evaluation = relationship("Evaluation", back_populates="breakdown")

    def __repr__(self) -> str:
        return f"<Breakdown eval={self.evaluation_id} cat={self.category!r} {self.score}/{self.max_score}>"


# ── DB init ───────────────────────────────────────────────────────────────────

def init_db() -> None:
    """Create all tables. Call once at startup."""
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables ready")


def get_db():
    """FastAPI dependency — yields a session, always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
