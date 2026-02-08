from reportlab.lib.pagesizes import LETTER
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from config import FONT_PATH, OUTPUT_PDF


def text_to_pdf(text):
    if not text:
        text = "No text detected."

    pdfmetrics.registerFont(TTFont("DejaVu", FONT_PATH))

    c = canvas.Canvas(OUTPUT_PDF, pagesize=LETTER)
    c.setFont("DejaVu", 12)

    width, height = LETTER
    x, y = 40, height - 50

    for line in text.split("\n"):
        if y < 40:
            c.showPage()
            c.setFont("DejaVu", 12)
            y = height - 50
        c.drawString(x, y, line)
        y -= 14

    c.save()
    return OUTPUT_PDF
