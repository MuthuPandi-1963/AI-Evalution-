"""
client.py — Call your Gemini OCR API from any machine
Usage:
    python client.py notes.png
    python client.py document.pdf
    python client.py health
"""
import sys
import requests
from pathlib import Path

# ── Config — edit these ───────────────────────────────────────────────────────
SERVER_URL = "http://localhost:8080"   # or your ngrok/cloudflare URL
API_KEY    = "hfdh464ygfsg4r5654g"                              # your SERVER_API_KEY if set

# ── Helpers ───────────────────────────────────────────────────────────────────
headers = {"X-Api-Key": API_KEY} if API_KEY else {}

def check_health():
    r = requests.get(f"{SERVER_URL}/health", timeout=5)
    print(r.json())

def ocr_file(filepath: str):
    path = Path(filepath)
    if not path.exists():
        print(f"❌ File not found: {filepath}")
        return

    print(f"📤 Uploading: {path.name} ...")
    with open(path, "rb") as f:
        response = requests.post(
            f"{SERVER_URL}/ocr",
            headers=headers,
            files={"file": (path.name, f)},
            timeout=120,
        )

    if response.status_code != 200:
        print(f"❌ Error {response.status_code}: {response.text}")
        return

    result = response.json()
    print(f"\n✅ Model: {result['model']}")
    print(f"📄 File:  {result['filename']}\n")
    print("─" * 50)
    print(result["markdown"])
    print("─" * 50)

    # Save output
    out_file = path.stem + "_ocr.md"
    Path(out_file).write_text(result["markdown"])
    print(f"\n💾 Saved to: {out_file}")

# ── Main ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python client.py <file.png|file.pdf>")
        print("       python client.py health")
        sys.exit(1)

    if sys.argv[1] == "health":
        check_health()
    else:
        ocr_file(sys.argv[1])
