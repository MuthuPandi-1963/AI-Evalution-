import os
import gc
import warnings
from tkinter import *
from tkinter import filedialog, messagebox

from ocr_engine import extract_handwritten_text
from pdf_generator import text_to_pdf
from similarity import accuracy
from pdf_utils import pdf_to_images

# ---- ENV FIXES ----
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
os.environ["HF_TOKEN"] = os.getenv("HF_TOKEN")

# silence pillow warnings (safe after resizing)
warnings.filterwarnings("ignore", category=UserWarning)

recognized_text = ""

# ---------------- LOGIC ---------------- #

def browse_file():
    global recognized_text
    recognized_text = ""

    file_path = filedialog.askopenfilename(
        title="Select Image or PDF",
        filetypes=[
            ("Images", "*.png *.jpg *.jpeg"),
            ("PDF Files", "*.pdf")
        ]
    )

    if not file_path:
        return

    extracted_pages = []

    # -------- PDF --------
    if file_path.lower().endswith(".pdf"):
        image_pages = pdf_to_images(file_path)
        total = len(image_pages)

        for idx, img_path in enumerate(image_pages):
            output_label.config(text=f"OCR Page {idx+1}/{total} ...")
            window.update()

            page_text = extract_handwritten_text(
                img_path,
                strategy="ensemble",
                enable_correction=True
            )

            if page_text.strip():
                extracted_pages.append(
                    f"\n--- Page {idx+1} ---\n{page_text}"
                )

            gc.collect()  # force cleanup

    # -------- IMAGE --------
    else:
        text = extract_handwritten_text(
            file_path,
            strategy="ensemble",
            enable_correction=True
        )
        extracted_pages.append(text)

    recognized_text = "\n".join(extracted_pages)
    output_label.config(text=recognized_text)


def convert_pdf():
    if not recognized_text.strip():
        messagebox.showwarning("Warning", "No text to convert")
        return

    pdf_path = text_to_pdf(recognized_text)
    messagebox.showinfo("Success", f"PDF saved at:\n{pdf_path}")


def check_accuracy():
    sample_text = """We start With good

Because all businesses should

be doing something good"""

    result = accuracy(sample_text, recognized_text)
    messagebox.showinfo("Accuracy", result)

# ---------------- UI ---------------- #

window = Tk()
window.title("Handwritten Text Recognition")
window.geometry("720x380")
window.config(bg="white")

Label(
    window,
    text="Handwritten Text Recognition Using OCR",
    font=("Arial", 12, "bold"),
    bg="lightgrey",
    width=80,
    height=2
).pack()

output_label = Label(
    window,
    text="Output will appear here",
    font=("Arial", 10),
    fg="blue",
    width=90,
    height=12,
    anchor="nw",
    justify=LEFT,
    wraplength=700
)
output_label.pack(pady=10)

Button(window, text="Browse Image / PDF", command=browse_file, width=18).pack()
Button(window, text="Convert to PDF", command=convert_pdf, width=18).pack(pady=5)
Button(window, text="Check Accuracy", command=check_accuracy, width=18).pack()

window.mainloop()
