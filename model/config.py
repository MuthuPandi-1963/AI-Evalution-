import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
FONT_PATH = os.path.join(BASE_DIR, "assets", "DejaVuSans.ttf")
OUTPUT_PDF = os.path.join(BASE_DIR, "converted.pdf")
POPPLER_PATH = r"C:\poppler-25.12.0\Library\bin"
OPENAI_API_KEY = "xxxx"