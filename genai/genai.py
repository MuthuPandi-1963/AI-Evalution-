from google import genai
from pathlib import Path
import sys

client = genai.Client(api_key="AIzaSyAA2WtjJcRltxdPKmkYst82phhMMaHTGo0")

# Pass file as argument: python genai.py notes.png
# or hardcode: file_path = "notes.png"
file_path = sys.argv[1] if len(sys.argv) > 1 else "notes.png"

# Read file as bytes (works for both images and PDFs)
file_bytes = Path(file_path).read_bytes()
suffix = Path(file_path).suffix.lower()

mime_map = {
    ".png":  "image/png",
    ".jpg":  "image/jpeg",
    ".jpeg": "image/jpeg",
    ".pdf":  "application/pdf",
    ".webp": "image/webp",
    ".tiff": "image/tiff",
}
mime_type = mime_map.get(suffix, "image/png")

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        {
            "parts": [
                {
                    "inline_data": {
                        "mime_type": mime_type,
                        "data": __import__("base64").b64encode(file_bytes).decode()
                    }
                },
                {
                    "text": """Extract ALL content from this handwritten note thoroughly:

1. TEXT — transcribe every word exactly as written
2. FORMULAS — convert every equation to LaTeX (wrap in $...$ or $$...$$)
3. DIAGRAMS — describe each diagram in detail (shapes, arrows, labels, flow)
4. STRUCTURE — preserve headings, bullet points, numbered lists

Output as clean markdown. Be thorough, miss nothing."""
                }
            ]
        }
    ]
)

print(response.text)

# Also save to file
out_file = Path(file_path).stem + "_ocr.md"
Path(out_file).write_text(response.text)
print(f"\n✅ Saved to: {out_file}")