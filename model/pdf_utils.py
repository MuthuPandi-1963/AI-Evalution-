# pdf_utils.py
from pdf2image import convert_from_path
from PIL import Image
import tempfile
import os

# ---- CONFIG ----
POPPLER_PATH = r"C:\poppler-25.12.0\Library\bin"   # change only if needed
Image.MAX_IMAGE_PIXELS = 200_000_000       # safe upper bound

def pdf_to_images(pdf_path):
    """
    Convert PDF to images ONE PAGE AT A TIME (safe size)
    Returns list of image paths
    """

    images = convert_from_path(
        pdf_path,
        dpi=200,                    # 👈 safe DPI for handwriting
        poppler_path=POPPLER_PATH
    )

    temp_dir = tempfile.mkdtemp()
    image_paths = []

    for i, img in enumerate(images):
        # ---- HARD SIZE LIMIT (prevents bomb warnings) ----
        img.thumbnail((2480, 3508), Image.LANCZOS)  # A4 @ 200 DPI

        path = os.path.join(temp_dir, f"page_{i+1}.png")
        img.save(path, "PNG")
        image_paths.append(path)

        # free memory early
        img.close()

    return image_paths
