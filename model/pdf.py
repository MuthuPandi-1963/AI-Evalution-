from reportlab.lib.pagesizes import LETTER
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

def pdf():
    global result

    if not result:
        result = "No text detected."

    base_dir = os.path.dirname(os.path.abspath(__file__))
    pdf_path = os.path.join(base_dir, "converted.pdf")
    font_path = os.path.join(base_dir, "DejaVuSans.ttf")

    pdfmetrics.registerFont(TTFont("DejaVu", font_path))

    c = canvas.Canvas(pdf_path, pagesize=LETTER)
    c.setFont("DejaVu", 12)

    width, height = LETTER
    x, y = 40, height - 50

    for line in result.split("\n"):
        if y < 40:
            c.showPage()
            c.setFont("DejaVu", 12)
            y = height - 50
        c.drawString(x, y, line)
        y -= 14

    c.save()
