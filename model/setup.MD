### On Terminal (CMD)

conda create -n ai_eval python=3.10
conda activate ai_eval

conda install -c conda-forge numpy scipy scikit-image opencv pytesseract
pip install torch torchvision transformers==4.35.2 openai google-cloud-vision reportlab easyocr
python -c "import torch, transformers, skimage, cv2; print('OK')"



### installation 
1. Conda
2. Tesseract
3. https://dejavu-fonts.github.io/


### GPU Loaded 
    pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121

### Without GPU
    pip uninstall -y torch torchvision torchaudio

### HuggingFace Login
    pip install huggingface_hub
    huggingface-cli login

### poppler setup for pdf handling 
    https://github.com/oschwartz10612/poppler-windows/releases/