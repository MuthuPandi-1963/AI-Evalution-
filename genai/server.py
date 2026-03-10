import os
import base64
import re
import json
import time
import io
import traceback
from typing import Optional
from PIL import Image
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
from google import genai

# ── PDF support ───────────────────────────────────────────────────────────────
try:
    import pymupdf as fitz          # PyMuPDF ≥ 1.24 (new import name)
    PDF_SUPPORT = True
except ImportError:
    try:
        import fitz                 # PyMuPDF < 1.24 (old import name)
        PDF_SUPPORT = True
    except ImportError:
        PDF_SUPPORT = False
        print("⚠️  PyMuPDF not installed — run: pip install pymupdf")

# ── Shared config + helpers ───────────────────────────────────────────────────
import shared
from shared import verify_api_key, call_gemini, GEMINI_MODEL, GEMINI_API_KEY, API_KEY

# ── Routers ───────────────────────────────────────────────────────────────────
from evaluate import router as eval_router
from routes_db import router as db_router

# ── DB ────────────────────────────────────────────────────────────────────────
from database import init_db, get_db
from sqlalchemy.orm import Session
import crud

PDF_DPI = 150

MIME_MAP = {
    ".png":  "image/png",
    ".jpg":  "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".tiff": "image/tiff",
    ".tif":  "image/tiff",
    ".pdf":  None,
}

# ── Prompts ───────────────────────────────────────────────────────────────────

TEXT_PASS_PROMPT = """\
You are an expert OCR engine for handwritten and printed notes.

Extract ALL text from this image as clean markdown.

STRICT RULES:
1. Transcribe every word exactly as written — do not paraphrase or fix spelling.
2. ## for main headings, ### for subheadings.
3. Preserve bullet points (-) and numbered lists exactly.
4. All math → LaTeX: inline $...$ or display $$$...$$.
5. For EVERY diagram, flowchart, chart, drawing, or figure you see:
   - Insert EXACTLY this token on its own line:  {{DIAGRAM_N}}
   - N starts at 1 and increments per diagram top-to-bottom.
   - Do NOT describe the diagram in words — ONLY the token.
6. Output ONLY the markdown. No preamble, no explanation."""

DIAGRAM_PASS_PROMPT = """\
You are a diagram-to-Mermaid converter. Look carefully at the diagram in this image.

OUTPUT: A single raw mermaid code block — nothing else. No explanation. No prose.

RULES:
- Identify layout: left-to-right → `graph LR`, top-to-bottom → `graph TD`
- Every distinct shape = one node. Use correct mermaid shape syntax:
    Rectangle:        A["Label"]
    Rounded rect:     A(["Label"])
    Diamond/decision: A{"Label"}
    Circle:           A(("Label"))
    Parallelogram:    A[/"Label"/]
- Every arrow = one edge. Preserve direction exactly.
    Solid arrow:      A --> B
    Arrow with label: A -->|"label"| B
    Dotted arrow:     A -.-> B
- Multi-line label: A["Line1\\nLine2"]
- Node IDs must be short alphanumeric: A, B, C1, D2
- Do NOT invent nodes or edges not in the image.
- Do NOT add style/class/click directives.
- No comment lines (no // or %%)

RESPOND WITH ONLY:
```mermaid
graph LR
    A["..."] --> B["..."]
```"""

HTML_TEMPLATE = """\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>{title}</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css"/>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js"
    onload="renderMathInElement(document.body,{{delimiters:[
      {{left:'$$',right:'$$',display:true}},
      {{left:'$',right:'$',display:false}}
    ]}});"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/mermaid/10.9.0/mermaid.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/marked/9.1.6/marked.min.js"></script>
  <style>
    *{{box-sizing:border-box;margin:0;padding:0;}}
    body{{font-family:'Segoe UI',system-ui,sans-serif;background:#f0f4f8;color:#1a202c;padding:2rem;}}
    .page{{max-width:900px;margin:0 auto;}}
    .page-card{{background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,.08);padding:3rem;margin-bottom:2rem;}}
    .page-header{{display:flex;align-items:center;gap:1rem;margin-bottom:2.5rem;padding-bottom:1.5rem;border-bottom:2px solid #e2e8f0;}}
    .page-header .icon{{font-size:2rem;}}
    .page-header h1{{font-size:1.6rem;font-weight:700;color:#2d3748;}}
    .page-header p{{font-size:.85rem;color:#718096;margin-top:.2rem;}}
    .page-badge{{display:inline-block;background:#ebf8ff;color:#2b6cb0;font-size:.75rem;font-weight:700;padding:.2rem .6rem;border-radius:999px;margin-bottom:1rem;}}
    .md-body h2{{font-size:1.3rem;font-weight:700;color:#2b6cb0;margin:2rem 0 .75rem;padding-bottom:.4rem;border-bottom:2px solid #bee3f8;}}
    .md-body h3{{font-size:1.1rem;font-weight:600;color:#2c5282;margin:1.5rem 0 .5rem;}}
    .md-body p{{line-height:1.75;color:#4a5568;margin-bottom:.75rem;}}
    .md-body ul,.md-body ol{{padding-left:1.5rem;margin-bottom:.75rem;}}
    .md-body li{{line-height:1.75;color:#4a5568;margin-bottom:.25rem;}}
    .md-body strong{{color:#2d3748;}}
    .md-body .katex-display{{margin:1rem 0;padding:1rem;background:#fffbeb;border-left:4px solid #f6ad55;border-radius:0 8px 8px 0;overflow-x:auto;}}
    .diagram-wrapper{{background:#f7fafc;border:1px solid #e2e8f0;border-radius:12px;padding:1.5rem;margin:1.5rem 0;overflow-x:auto;text-align:center;}}
    .diagram-label{{font-size:.75rem;font-weight:600;color:#a0aec0;text-transform:uppercase;letter-spacing:.08em;margin-bottom:1rem;}}
    .mermaid{{display:inline-block;max-width:100%;}}
    .diagram-error{{color:#e53e3e;font-size:.85rem;background:#fff5f5;padding:1rem;border-radius:8px;text-align:left;white-space:pre-wrap;}}
  </style>
</head>
<body>
<div class="page">
  <div class="page-card">
    <div class="page-header">
      <span class="icon">📝</span>
      <div>
        <h1>{title}</h1>
        <p>Extracted with Gemini {model} &nbsp;·&nbsp; {filename} &nbsp;·&nbsp; {page_count} page(s)</p>
      </div>
    </div>
    <div id="content">{body}</div>
  </div>
</div>
<script>
  mermaid.initialize({{
    startOnLoad: false,
    theme: 'default',
    securityLevel: 'loose',
    flowchart: {{ curve: 'basis', padding: 20 }},
  }});

  async function renderDiagrams() {{
    const els = document.querySelectorAll('.mermaid[data-code]');
    for (const el of els) {{
      const code = atob(el.dataset.code);
      const id = 'mmd-' + Math.random().toString(36).slice(2);
      try {{
        const {{ svg }} = await mermaid.render(id, code);
        el.innerHTML = svg;
      }} catch(e) {{
        el.innerHTML = '<div class="diagram-error">⚠ Render error:\\n' + e.message + '\\n\\nCode:\\n' + code + '</div>';
      }}
    }}
  }}

  document.querySelectorAll('.md-chunk').forEach(el => {{
    const md = atob(el.dataset.md);
    const wrapper = document.createElement('div');
    wrapper.className = 'md-body';
    wrapper.innerHTML = marked.parse(md);
    el.replaceWith(wrapper);
  }});

  renderDiagrams();
</script>
</body>
</html>"""


# ── App setup ─────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    if not GEMINI_API_KEY or GEMINI_API_KEY == "YOUR_KEY_HERE":
        raise RuntimeError("GEMINI_API_KEY not set")
    shared.client = genai.Client(api_key=GEMINI_API_KEY)
    print(f"✅ Gemini ready — {GEMINI_MODEL}")
    print(f"   PDF support: {'✅ PyMuPDF' if PDF_SUPPORT else '❌  pip install pymupdf'}")
    # ── NEW: initialise SQLite / create tables ─────────────────────────────────
    init_db()
    yield
    print("🛑 Shutdown")

app = FastAPI(title="Gemini OCR API", version="7.0.0", lifespan=lifespan)
app.include_router(eval_router)                              # POST /evaluate
app.include_router(db_router, prefix="/api", tags=["db"])   # POST /api/students/register …

import starlette.formparsers as _fp
_fp.MAX_FILE_SIZE = 100 * 1024 * 1024

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

@app.exception_handler(Exception)
async def _exc(request: Request, exc: Exception):
    print(f"❌ {traceback.format_exc()}")
    origin = request.headers.get("origin", "*")
    return JSONResponse(
        status_code=500, content={"detail": str(exc)},
        headers={"Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "false"},
    )

@app.exception_handler(HTTPException)
async def _http_exc(request: Request, exc: HTTPException):
    origin = request.headers.get("origin", "*")
    return JSONResponse(
        status_code=exc.status_code, content={"detail": exc.detail},
        headers={"Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "false"},
    )


# ── Image helpers ─────────────────────────────────────────────────────────────

def pil_to_b64(img: Image.Image, fmt="PNG") -> tuple[str, str]:
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return base64.b64encode(buf.getvalue()).decode(), ("image/png" if fmt == "PNG" else "image/jpeg")


def pdf_to_page_images(pdf_bytes: bytes) -> list[Image.Image]:
    if not PDF_SUPPORT:
        raise HTTPException(400, "PDF support requires: pip install pymupdf")
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        print(f"   📄 PDF: {doc.page_count} page(s), encrypted={doc.is_encrypted}")
        if doc.page_count == 0:
            raise HTTPException(422, "PDF has 0 pages")
        mat = fitz.Matrix(PDF_DPI / 72, PDF_DPI / 72)
        images = []
        for page in doc:
            pix = page.get_pixmap(matrix=mat, alpha=False)
            images.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
        doc.close()
        return images
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(422, f"PDF conversion failed: {type(e).__name__}: {e}")


def extract_mermaid(raw: str) -> str:
    m = re.search(r"```mermaid\s*(.*?)```", raw, re.DOTALL | re.IGNORECASE)
    if m:
        code = m.group(1).strip()
        if code:
            return code
    m = re.search(r"((?:graph|flowchart)\s+(?:LR|TD|RL|BT|TB).*)", raw, re.DOTALL | re.IGNORECASE)
    if m:
        return m.group(1).strip()
    return "graph LR\n    A[Could not parse diagram]"


def sanitize_mermaid(code: str) -> str:
    lines = []
    for line in code.splitlines():
        s = line.strip()
        if s.startswith("//") or s.startswith("%%"):
            continue
        lines.append(line)
    return "\n".join(lines)


def pass1_text(img_b64: str, mime: str, label: str) -> str:
    print(f"   📝 Pass-1 text: {label}")
    img_part = {"inline_data": {"mime_type": mime, "data": img_b64}}
    return call_gemini([img_part, {"text": TEXT_PASS_PROMPT}])


def pass2_diagrams(img_b64: str, mime: str, count: int, label: str) -> dict[int, str]:
    diagrams = {}
    img_part = {"inline_data": {"mime_type": mime, "data": img_b64}}
    for n in range(1, count + 1):
        prompt = DIAGRAM_PASS_PROMPT
        if count > 1:
            prompt = (
                f"There are {count} diagrams in this image. "
                f"Focus ONLY on diagram number {n} (counting top-to-bottom, left-to-right).\n\n"
                + DIAGRAM_PASS_PROMPT
            )
        print(f"   🎨 Pass-2 diagram {n}/{count}: {label}")
        raw  = call_gemini([img_part, {"text": prompt}])
        code = sanitize_mermaid(extract_mermaid(raw))
        diagrams[n] = code
        print(f"      → {code[:80].replace(chr(10),' ')}...")
    return diagrams


def process_image(img_b64: str, mime: str, label: str) -> tuple[str, dict]:
    markdown = pass1_text(img_b64, mime, label)
    count    = len(re.findall(r"\{\{DIAGRAM_\d+\}\}", markdown))
    print(f"   → {len(markdown)} chars, {count} diagram(s)")
    diagrams = pass2_diagrams(img_b64, mime, count, label) if count > 0 else {}
    return markdown, diagrams


def build_body(markdown_text: str, diagram_map: dict) -> str:
    parts = re.split(r"(\{\{DIAGRAM_\d+\}\})", markdown_text)
    out = []
    for part in parts:
        m = re.match(r"\{\{DIAGRAM_(\d+)\}\}", part.strip())
        if m:
            n    = int(m.group(1))
            code = diagram_map.get(n, "graph LR\n    A[Diagram not found]")
            b64c = base64.b64encode(code.encode()).decode()
            out.append(
                f'<div class="diagram-wrapper">'
                f'<div class="diagram-label">Diagram {n}</div>'
                f'<div class="mermaid" data-code="{b64c}"></div>'
                f'</div>'
            )
        else:
            chunk = part.strip()
            if chunk:
                b64 = base64.b64encode(chunk.encode()).decode()
                out.append(f'<div class="md-chunk" data-md="{b64}"></div>')
    return "\n".join(out)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "online", "model": GEMINI_MODEL, "pdf_support": PDF_SUPPORT}

@app.get("/health")
def health():
    return {"status": "ok", "client_ready": shared.client is not None, "pdf_support": PDF_SUPPORT}

@app.get("/debug")
def debug():
    import sys
    return {
        "python": sys.version,
        "pymupdf": PDF_SUPPORT,
        "fitz_version": getattr(fitz, "version", None) if PDF_SUPPORT else None,
        "gemini_ready": shared.client is not None,
        "model": GEMINI_MODEL,
    }


@app.post("/ocr")
async def ocr(
    file:       UploadFile     = File(...),
    student_id: Optional[int]  = Query(None, description="Link upload to a registered student"),
    _:          bool           = Depends(verify_api_key),
    db:         Session        = Depends(get_db),
):
    if shared.client is None:
        raise HTTPException(503, "Gemini client not ready")

    suffix = Path(file.filename).suffix.lower()
    if suffix not in MIME_MAP:
        raise HTTPException(400, f"Unsupported file type: {suffix}")

    chunks = []
    while True:
        chunk = await file.read(1024 * 1024)
        if not chunk:
            break
        chunks.append(chunk)
    raw_bytes = b"".join(chunks)
    print(f"\n📥 {file.filename!r} — {len(raw_bytes):,} bytes")

    if not raw_bytes:
        raise HTTPException(400, "Uploaded file is empty")

    pages_data = []

    if suffix == ".pdf":
        if not raw_bytes.startswith(b"%PDF"):
            raise HTTPException(422, f"Not a valid PDF (magic: {raw_bytes[:8]})")
        for idx, pil_img in enumerate(pdf_to_page_images(raw_bytes), 1):
            img_b64, mime = pil_to_b64(pil_img, "PNG")
            md, diagrams  = process_image(img_b64, mime, f"page {idx}")
            pages_data.append({"page": idx, "markdown": md, "diagrams": {str(k): v for k, v in diagrams.items()}})
    else:
        mime    = MIME_MAP[suffix]
        img_b64 = base64.b64encode(raw_bytes).decode()
        md, diagrams = process_image(img_b64, mime, file.filename)
        pages_data.append({"page": 1, "markdown": md, "diagrams": {str(k): v for k, v in diagrams.items()}})

    body_sections, full_md_parts = [], []
    for pd in pages_data:
        md_text  = pd["markdown"]
        diag_map = {int(k): v for k, v in pd["diagrams"].items()}
        full_md_parts.append(md_text)
        body = build_body(md_text, diag_map)
        body_sections.append(
            f'<div class="page-badge">Page {pd["page"]}</div>\n{body}'
            if len(pages_data) > 1 else body
        )

    full_md  = "\n\n---\n\n".join(full_md_parts)
    combined = "\n<hr style='margin:2rem 0;border:none;border-top:2px dashed #e2e8f0'/>\n".join(body_sections)
    title_m  = re.search(r"^#{1,2}\s+(.+)$", full_md, re.MULTILINE)
    title    = title_m.group(1).strip() if title_m else Path(file.filename).stem

    html = HTML_TEMPLATE.format(
        title=title, filename=file.filename,
        model=GEMINI_MODEL, page_count=len(pages_data), body=combined,
    )

    # ── Save OCR session to DB ────────────────────────────────────────────────
    ocr_session_id = None
    try:
        ocr_rec = crud.create_ocr_session(
            db            = db,
            filename      = file.filename,
            markdown_full = full_md,
            page_count    = len(pages_data),
            model_used    = GEMINI_MODEL,
            file_size     = len(raw_bytes),
            student_id    = student_id,
        )
        ocr_session_id = ocr_rec.id
        print(f"   💾 OCR session saved → id={ocr_session_id}")
    except Exception as exc:
        print(f"   ⚠️  DB save failed (non-fatal): {exc}")

    return JSONResponse({
        "filename":       file.filename,
        "model":          GEMINI_MODEL,
        "page_count":     len(pages_data),
        "pages":          pages_data,
        "markdown_full":  full_md,
        "html":           html,
        "ocr_session_id": ocr_session_id,   # ← pass this to /evaluate
    })


if __name__ == "__main__":
    uvicorn.run("server:app", host="localhost", port=8080, reload=False,
                h11_max_incomplete_event_size=64 * 1024 * 1024)