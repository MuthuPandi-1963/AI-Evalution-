import cv2
import numpy as np
import pytesseract
import re
from PIL import Image, ImageEnhance, ImageFilter
from difflib import SequenceMatcher
import requests
import json
from typing import Dict, List, Tuple, Optional
import os
from config import TESSERACT_PATH , OPENAI_API_KEY  # Add your API keys to config.py

# -------------------- TESSERACT CONFIG --------------------
pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH

# Try to import optional deep learning packages
try:
    import easyocr
    EASYOCR_AVAILABLE = True
    reader = easyocr.Reader(['en'], gpu=True,verbose=False)  # Set gpu=True if you have CUDA
except ImportError:
    EASYOCR_AVAILABLE = False
    print("EasyOCR not installed. Install with: pip install easyocr")

try:
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel
    import torch
    TROCR_AVAILABLE = True
    DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    DTYPE = torch.float16 if DEVICE.type == "cuda" else torch.float32

    processor = TrOCRProcessor.from_pretrained(
        "microsoft/trocr-base-handwritten"
    )

    model = VisionEncoderDecoderModel.from_pretrained(
        "microsoft/trocr-base-handwritten",
        torch_dtype=DTYPE
    ).to(DEVICE)

    model.eval()

except ImportError:
    TROCR_AVAILABLE = False
    print("Transformers not installed. Install with: pip install transformers torch")

# -------------------- ADVANCED IMAGE PREPROCESSING --------------------

def preprocess_image_advanced(image_path: str, method: str = 'auto') -> np.ndarray:
    """
    Advanced preprocessing with multiple methods
    """
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError(f"Image not found or invalid path: {image_path}")
    
    # Convert to grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Upscale for better resolution (especially for handwriting)
    gray = cv2.resize(gray, None, fx=2.0, fy=2.0, interpolation=cv2.INTER_CUBIC)
    # gray = remove_notebook_lines(gray)
    if method == 'auto':
        # Try multiple methods and pick best based on edge detection
        methods_results = []
        
        # Method 1: Adaptive Gaussian Threshold
        blur1 = cv2.GaussianBlur(gray, (5, 5), 0)
        thresh1 = cv2.adaptiveThreshold(blur1, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                       cv2.THRESH_BINARY, 31, 11)
        methods_results.append(thresh1)
        
        # Method 2: Otsu's Thresholding
        blur2 = cv2.GaussianBlur(gray, (5, 5), 0)
        _, thresh2 = cv2.threshold(blur2, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        methods_results.append(thresh2)
        
        # Method 3: CLAHE (Contrast Limited Adaptive Histogram Equalization)
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        clahe_img = clahe.apply(gray)
        blur3 = cv2.GaussianBlur(clahe_img, (3, 3), 0)
        _, thresh3 = cv2.threshold(blur3, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        methods_results.append(thresh3)
        
        # Method 4: Denoising + Threshold
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)
        blur4 = cv2.GaussianBlur(denoised, (3, 3), 0)
        thresh4 = cv2.adaptiveThreshold(blur4, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                       cv2.THRESH_BINARY, 21, 5)
        methods_results.append(thresh4)
        
        # Method 5: For light text on dark background
        _, thresh5 = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY_INV)
        methods_results.append(thresh5)
        
        # Pick method with most edges (indicating text)
        best_method = 0
        max_edges = 0
        for i, method_img in enumerate(methods_results):
            edges = cv2.Canny(method_img, 50, 150)
            edge_count = np.sum(edges > 0)
            if edge_count > max_edges:
                max_edges = edge_count
                best_method = i
        
        result = methods_results[best_method]
        print(f"Selected preprocessing method: {best_method + 1}")
        
    elif method == 'clahe':
        # CLAHE for better contrast
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        gray = clahe.apply(gray)
        blur = cv2.GaussianBlur(gray, (3, 3), 0)
        _, result = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    
    elif method == 'denoise':
        # Advanced denoising
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)
        blur = cv2.GaussianBlur(denoised, (3, 3), 0)
        result = cv2.adaptiveThreshold(blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                      cv2.THRESH_BINARY, 21, 5)
    
    elif method == "nothing":  # Default method
        blur = cv2.GaussianBlur(gray, (5, 5), 0)
        result = cv2.adaptiveThreshold(blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                      cv2.THRESH_BINARY, 31, 11)
    
    # Post-processing: Morphological operations to clean up
    kernel = np.ones((2, 2), np.uint8)
    result = cv2.morphologyEx(result, cv2.MORPH_CLOSE, kernel)
    result = cv2.morphologyEx(result, cv2.MORPH_OPEN, kernel)
    
    # Optional: Remove small noise
    nlabels, labels, stats, centroids = cv2.connectedComponentsWithStats(result, None, None, None, 8, cv2.CV_32S)
    sizes = stats[1:, -1]
    result_clean = np.zeros(result.shape, np.uint8)
    for i in range(0, nlabels - 1):
        if sizes[i] >= 20:  
            result_clean[labels == i + 1] = 255
    
    return  result_clean if np.sum(result_clean) > 0 else result 

def remove_notebook_lines(gray):
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (50, 1))
    lines = cv2.morphologyEx(gray, cv2.MORPH_OPEN, kernel)
    return cv2.subtract(gray, lines)

def detect_text_regions(image_path: str) -> List[Tuple[int, int, int, int]]:
    """
    Detect text regions using contour detection
    Returns list of (x, y, w, h) bounding boxes
    """
    img = cv2.imread(image_path)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Apply preprocessing
    processed = preprocess_image_advanced(image_path, method='denoise')
    
    # Find contours
    contours, _ = cv2.findContours(processed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    # Filter and sort contours
    text_regions = []
    for contour in contours:
        x, y, w, h = cv2.boundingRect(contour)
        
        # Filter by size (adjust based on your image size)
        if w > 20 and h > 20 and w < img.shape[1] * 0.8 and h < img.shape[0] * 0.8:
            text_regions.append((x, y, w, h))
    
    # Sort by y-coordinate (top to bottom), then x-coordinate
    text_regions.sort(key=lambda b: (b[1] // 20, b[0]))
    
    return text_regions

def binarize_for_lines(gray):
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    _, binary = cv2.threshold(
        blur, 0, 255,
        cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU
    )
    return binary

def detect_text_lines(gray):
    binary = binarize_for_lines(gray)

    # Horizontal kernel (wide, thin)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (50, 3))

    connected = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel)

    contours, _ = cv2.findContours(
        connected, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )

    line_boxes = []
    for cnt in contours:
        x, y, w, h = cv2.boundingRect(cnt)

        # filter noise
        if h > 20 and w > 100:
            line_boxes.append((x, y, w, h))

    # sort top → bottom
    line_boxes.sort(key=lambda b: b[1])

    return line_boxes

def crop_lines(gray):
    boxes = detect_text_lines(gray)
    lines = []

    for (x, y, w, h) in boxes:
        pad = 5
        line = gray[
            max(0, y - pad): y + h + pad,
            max(0, x - pad): x + w + pad
        ]
        lines.append(line)

    return lines

# -------------------- MULTI-MODEL OCR EXTRACTION --------------------

def extract_with_tesseract(image: np.ndarray, config: Dict = None) -> Tuple[str, float]:
    """Extract text using Tesseract with confidence scores"""
    if config is None:
        config = {
            'psm': 6,  # Assume single uniform block of text
            'oem': 3,  # Default OCR engine mode
        }
    
    # Convert numpy array to PIL Image
    pil_image = Image.fromarray(image)
    
    # Try multiple PSM modes and pick the best
    best_text = ""
    best_confidence = 0
    
    # PSM modes to try for handwriting
    psm_modes = [6, 7, 8, 13]  # 13: Raw line, 8: Word, 7: Single line, 6: Block
    
    for psm in psm_modes:
        custom_config = f'--oem {config.get("oem", 3)} --psm {psm} -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?;:()[]\'" -c preserve_interword_spaces=1'
        
        # Get data with confidence
        data = pytesseract.image_to_data(pil_image, config=custom_config, output_type=pytesseract.Output.DICT)
        
        # Calculate average confidence
        confidences = [float(c) for c in data['conf'] if float(c) > 0]
        avg_confidence = np.mean(confidences) if confidences else 0
        
        # Extract text
        text = ' '.join([word for i, word in enumerate(data['text']) 
                        if word.strip() and float(data['conf'][i]) > 60])
        print(text)
        
        if avg_confidence > best_confidence and text.strip():
            best_confidence = avg_confidence
            best_text = text
    
    return best_text, best_confidence

def extract_with_easyocr(image_path: str) -> str:
    """Extract text using EasyOCR with spatial ordering"""

    if not EASYOCR_AVAILABLE:
        return ""

    results = reader.readtext(
        image_path,
        detail=1,
        paragraph=False
    )

    # results → [(bbox, text, conf), ...]
    # bbox → [[x1,y1],[x2,y2],[x3,y3],[x4,y4]]

    results.sort(key=lambda r: min(pt[1] for pt in r[0]))

    lines = []
    current = []
    last_y = None

    for box, text, conf in results:
        y = min(pt[1] for pt in box)

        if last_y is None or abs(y - last_y) < 25:
            current.append(text)
        else:
            lines.append(" ".join(current))
            current = [text]

        last_y = y

    if current:
        lines.append(" ".join(current))

    return "\n".join(lines)


def extract_with_trocr(image_path: str) -> str:
    """Extract text using TrOCR (Transformer-based OCR for handwriting)"""
    if not TROCR_AVAILABLE:
        return ""
    
    try:
        # Load and preprocess image
        image = Image.open(image_path).convert("RGB")
        
        # Preprocess for TrOCR
        pixel_values = processor(images=image, return_tensors="pt").pixel_values.to(DEVICE)
        
        # Generate text
        with torch.no_grad():
            generated_ids = model.generate(pixel_values)
        
        generated_text = processor.batch_decode(generated_ids, skip_special_tokens=True)[0]
        return generated_text
    except Exception as e:
        print(f"TrOCR extraction failed: {e}")
        return ""

def extract_with_google_vision(image_path: str) -> str:
    """Extract text using Google Cloud Vision API (requires API key)"""
    # This is a placeholder - you need to set up Google Cloud Vision API
    # See: https://cloud.google.com/vision/docs/ocr
    try:
        from google.cloud import vision
        import io
        
        client = vision.ImageAnnotatorClient()
        
        with io.open(image_path, 'rb') as image_file:
            content = image_file.read()
        
        image = vision.Image(content=content)
        response = client.text_detection(image=image)
        texts = response.text_annotations
        
        if texts:
            return texts[0].description
        return ""
    except:
        return ""

def extract_text_multi_model(image_path: str, strategy: str = 'ensemble') -> Dict:
    """
    Extract text using multiple OCR models and combine results
    
    strategies: 'ensemble', 'tesseract', 'easyocr', 'trocr', 'best'
    """
    # Preprocess image
    processed_img = preprocess_image_advanced(image_path, method='auto')
    
    results = {}
    
    # Run all available OCR methods
    if 'tesseract' in strategy or strategy in ['ensemble', 'best']:
        tesseract_text, tesseract_conf = extract_with_tesseract(processed_img)
        results['tesseract'] = {
            'text': tesseract_text,
            'confidence': tesseract_conf
        }
    
    if 'easyocr' in strategy or strategy in ['ensemble', 'best'] and EASYOCR_AVAILABLE:
        easyocr_text = extract_with_easyocr(image_path)
        print(easyocr_text)
        results['easyocr'] = {
            'text': easyocr_text[0],
            'confidence': 0.8  # EasyOCR doesn't provide confidence by default
        }
    
    if 'trocr' in strategy or strategy in ['ensemble', 'best'] and TROCR_AVAILABLE:
        trocr_text = extract_with_trocr(image_path)
        results['trocr'] = {
            'text': trocr_text,
            'confidence': 0.85  # TrOCR is generally good for handwriting
        }
    
    # Combine results based on strategy
    if strategy == 'ensemble':
        # Weighted voting based on confidence
        combined_text = ""
        total_weight = 0
        
        for model, data in results.items():
            weight = data['confidence']
            if weight > 0:
                # Split into lines and words for better combination
                lines = data['text'].split('\n')
                for line in lines:
                    if line.strip():
                        combined_text += f"{line}\n"
                total_weight += weight
        
        # If no text found, try region-based extraction
        if not combined_text.strip():
            combined_text = extract_by_regions(image_path)
            
    elif strategy == 'best':
        # Pick the model with highest confidence
        best_model = max(results.items(), key=lambda x: x[1]['confidence'])[0]
        combined_text = results[best_model]['text']
    else:
        # Use specified model
        combined_text = results.get(strategy, {}).get('text', '')
    
    return {
        'text': combined_text.strip(),
        'details': results,
        'strategy': strategy
    }

def extract_by_regions(image_path: str) -> str:
    """
    Extract text by processing detected text regions separately 
    Often improves accuracy for complex layouts
    """
    img = cv2.imread(image_path)
    text_regions = detect_text_regions(image_path)
    
    extracted_lines = []
    
    for x, y, w, h in text_regions:
        # Extract region
        region = img[y:y+h, x:x+w]
        
        # Preprocess region
        region_gray = cv2.cvtColor(region, cv2.COLOR_BGR2GRAY)
        region_processed = cv2.resize(region_gray, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        
        # Apply CLAHE
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        region_processed = clahe.apply(region_processed)
        
        # Threshold
        _, region_processed = cv2.threshold(region_processed, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # OCR the region
        region_pil = Image.fromarray(region_processed)
        text = pytesseract.image_to_string(region_pil, config='--psm 7 --oem 3')  # Single line mode
        
        if text.strip():
            extracted_lines.append(text.strip())
    
    return '\n'.join(extracted_lines)

# -------------------- POST-PROCESSING & CORRECTION --------------------
from symspellpy import SymSpell, Verbosity
from wordfreq import zipf_frequency
import re

from wordfreq import zipf_frequency

def best_candidate(candidates):
    return max(candidates, key=lambda w: zipf_frequency(w, "en"))

sym_spell = SymSpell(max_dictionary_edit_distance=2, prefix_length=7)
sym_spell.load_dictionary(
    "frequency_dictionary_en_82_765.txt",
    term_index=0,
    count_index=1
)

def correct_spelling(text: str) -> str:
    words = re.findall(r"\w+|\W+", text)
    corrected = []

    for token in words:
        if token.isalpha():
            suggestions = sym_spell.lookup(
                token.lower(),
                Verbosity.CLOSEST,
                max_edit_distance=2
            )
            if suggestions:
                candidate_words = [s.term for s in suggestions]
                best = best_candidate(candidate_words)
                corrected.append(best)
            else:
                corrected.append(token)
        else:
            corrected.append(token)

    return "".join(corrected)

def correct_spelling_and_grammar(text: str) -> str:
    """Simple post-processing corrections"""
    if not text:
        return text
    
    # Common OCR errors correction
    corrections = {
        'l': 'I',  # Capital I vs lowercase L
        '1': 'I',
        '0': 'O',
        '5': 'S',
        'rn': 'm',
        'vv': 'w',
        'cl': 'd',
    }
    
    for wrong, right in corrections.items():
        text = re.sub(r'\b' + wrong + r'\b', right, text)
    
    # Fix common word errors
    word_corrections = {
        'tne': 'the',
        'wirh': 'with',
        'wh1ch': 'which',
        '0f': 'of',
        's0': 'so',
        'recogmze': 'recognize',
        'handwritmg': 'handwriting',
    }
    
    words = text.split()
    corrected_words = []
    for word in words:
        if word.lower() in word_corrections:
            corrected_words.append(word_corrections[word.lower()])
        else:
            corrected_words.append(word)
    
    text = ' '.join(corrected_words)
    
    # Capitalize sentences
    sentences = re.split(r'([.!?])\s+', text)
    result = []
    capitalize_next = True
    
    for i in range(0, len(sentences), 2):
        sentence = sentences[i]
        if i + 1 < len(sentences):
            punctuation = sentences[i + 1]
        else:
            punctuation = ''
        
        if capitalize_next and sentence:
            sentence = sentence[0].upper() + sentence[1:] if sentence else ''
        
        result.append(sentence + punctuation)
        capitalize_next = punctuation in '.!?'
    
    return ' '.join(result)

def enhance_with_llm(text: str, context: str = "handwritten notes") -> str:
    """
    Use LLM (like OpenAI GPT) to correct and enhance OCR output
    Requires OPENAI_API_KEY in config
    """
    try:
        import openai
        
        prompt = f"""
        Correct and format this text extracted from {context}. 
        Fix spelling errors, grammar, and formatting while preserving the original meaning.
        
        Extracted text:
        {text}
        
        Corrected text:
        """
        
        response = openai.Completion.create(
            engine="text-davinci-003",
            prompt=prompt,
            max_tokens=len(text) + 100,
            temperature=0.3
        )
        
        return response.choices[0].text.strip()
    except:
        return text  # Return original if LLM fails

# -------------------- ENHANCED ACCURACY METRICS --------------------

def calculate_ocr_accuracy(ground_truth: str, extracted_text: str) -> Dict[str, float]:
    """
    Comprehensive accuracy metrics
    """
    gt_norm = normalize(ground_truth)
    ex_norm = normalize(extracted_text)
    
    # Character-level accuracy
    char_accuracy = SequenceMatcher(None, gt_norm, ex_norm).ratio() * 100
    
    # Word-level accuracy
    gt_words = set(gt_norm.split())
    ex_words = set(ex_norm.split())
    
    if gt_words:
        word_precision = len(gt_words.intersection(ex_words)) / len(ex_words) * 100 if ex_words else 0
        word_recall = len(gt_words.intersection(ex_words)) / len(gt_words) * 100
        word_f1 = 2 * (word_precision * word_recall) / (word_precision + word_recall) if (word_precision + word_recall) > 0 else 0
    else:
        word_precision = word_recall = word_f1 = 0
    
    # Line-level accuracy
    gt_lines = [normalize(l) for l in ground_truth.splitlines() if l.strip()]
    ex_lines = [normalize(l) for l in extracted_text.splitlines() if l.strip()]
    
    line_similarities = []
    for gt_line in gt_lines:
        best_match = 0
        for ex_line in ex_lines:
            similarity = SequenceMatcher(None, gt_line, ex_line).ratio()
            if similarity > best_match:
                best_match = similarity
        line_similarities.append(best_match)
    
    line_accuracy = (sum(line_similarities) / len(line_similarities) * 100) if line_similarities else 0
    
    # Calculate CER (Character Error Rate)
    cer = calculate_cer(gt_norm, ex_norm)
    
    # Calculate WER (Word Error Rate)
    wer = calculate_wer(gt_norm, ex_norm)
    
    return {
        'character_accuracy': char_accuracy,
        'word_precision': word_precision,
        'word_recall': word_recall,
        'word_f1': word_f1,
        'line_accuracy': line_accuracy,
        'cer': cer,
        'wer': wer,
        'combined_score': (char_accuracy * 0.3 + word_f1 * 0.4 + line_accuracy * 0.3)
    }

def calculate_cer(reference: str, hypothesis: str) -> float:
    """Calculate Character Error Rate"""
    if not reference:
        return 0.0 if not hypothesis else 100.0
    
    ref_len = len(reference)
    
    # Simple Levenshtein distance for CER
    if ref_len == 0:
        return 100.0
    
    # Using SequenceMatcher for similarity
    similarity = SequenceMatcher(None, reference, hypothesis).ratio()
    return (1 - similarity) * 100

def calculate_wer(reference: str, hypothesis: str) -> float:
    """Calculate Word Error Rate"""
    ref_words = reference.split()
    hyp_words = hypothesis.split()
    
    if not ref_words:
        return 0.0 if not hyp_words else 100.0
    
    # Simple word-based comparison
    ref_set = set(ref_words)
    hyp_set = set(hyp_words)
    
    errors = len(ref_set.symmetric_difference(hyp_set))
    return (errors / len(ref_words)) * 100

def normalize(text: str) -> str:
    """Enhanced normalization"""
    text = text.lower()
    
    # Remove special characters but keep basic punctuation
    text = re.sub(r'[^\w\s.,!?;:\'\"()-]', '', text)
    
    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text)
    
    # Remove leading/trailing spaces from each line
    lines = [line.strip() for line in text.split('\n')]
    text = '\n'.join(lines)
    
    return text.strip()

# -------------------- MAIN EXTRACTION FUNCTION --------------------

def extract_handwritten_text(
    image_path: str,
    strategy: str = 'ensemble',
    enable_correction: bool = True,
    use_llm: bool = False
) -> Dict:
    """
    Main function for extracting handwritten text with high accuracy
    
    Args:
        image_path: Path to the image file
        strategy: OCR strategy ('ensemble', 'tesseract', 'easyocr', 'trocr', 'best')
        enable_correction: Enable post-processing corrections
        use_llm: Use LLM for enhancement (requires API key)
    
    Returns:
        Dictionary containing extracted text and metadata
    """
    # Validate image
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"Image file not found: {image_path}")
    
    print(f"Processing image: {image_path}")
    print(f"Using strategy: {strategy}")
    
    # Extract text using multi-model approach
    extraction_result = extract_text_multi_model(image_path, strategy)
    
    # Post-process text
    extracted_text = extraction_result['text']
    
    if enable_correction:
        extracted_text = correct_spelling(extracted_text)
        # extracted_text = correct_spelling_and_grammar(extracted_text)
    
    if use_llm and extracted_text:
        extracted_text = enhance_with_llm(extracted_text)
    
    # Save debug images
    debug_img = preprocess_image_advanced(image_path)
    cv2.imwrite("debug_preprocessed.png", debug_img)
    
    # Save region detection if needed
    regions = detect_text_regions(image_path)
    if regions:
        img_with_regions = cv2.imread(image_path)
        for x, y, w, h in regions:
            cv2.rectangle(img_with_regions, (x, y), (x + w, y + h), (0, 255, 0), 2)
        cv2.imwrite("debug_regions.png", img_with_regions)
    
    return {
        'extracted_text': extracted_text,
        'raw_extraction': extraction_result,
        'regions_detected': len(regions),
        'preprocessing_method': 'advanced_auto'
    }

# -------------------- TESTING & EVALUATION --------------------

def test_ocr_performance(test_images: List[Dict], strategy: str = 'ensemble') -> Dict:
    """
    Test OCR performance on multiple images with ground truth
    
    Args:
        test_images: List of dicts with 'image_path' and 'ground_truth'
        strategy: OCR strategy to test
    
    Returns:
        Dictionary with performance metrics
    """
    results = []
    all_metrics = []
    
    for test in test_images:
        image_path = test['image_path']
        ground_truth = test['ground_truth']
        
        print(f"\nTesting: {image_path}")
        
        # Extract text
        result = extract_handwritten_text(image_path, strategy=strategy)
        extracted_text = result['extracted_text']
        
        # Calculate accuracy
        metrics = calculate_ocr_accuracy(ground_truth, extracted_text)
        all_metrics.append(metrics)
        
        # Store result
        results.append({
            'image': image_path,
            'ground_truth': ground_truth,
            'extracted_text': extracted_text,
            'metrics': metrics
        })
        
        print(f"Character Accuracy: {metrics['character_accuracy']:.2f}%")
        print(f"Word F1 Score: {metrics['word_f1']:.2f}%")
        print(f"Line Accuracy: {metrics['line_accuracy']:.2f}%")
        print(f"CER: {metrics['cer']:.2f}%")
    
    # Calculate average metrics
    avg_metrics = {}
    if all_metrics:
        for key in all_metrics[0].keys():
            avg_metrics[key] = np.mean([m[key] for m in all_metrics])
    
    return {
        'results': results,
        'average_metrics': avg_metrics,
        'strategy': strategy
    }

# -------------------- MAIN EXECUTION --------------------

if __name__ == "__main__":
    # Configuration
    IMAGE_PATH = "sample_handwritten.png"  # Change this to your image
    GROUND_TRUTH = """We start With good

Because all businesses should

be doing something good"""
    
    # Extract text with enhanced system
    print("=" * 60)
    print("ENHANCED HANDWRITING OCR SYSTEM")
    print("=" * 60)
    
    # Try different strategies
    strategies = ['ensemble', 'tesseract']
    if EASYOCR_AVAILABLE:
        strategies.append('easyocr')
    if TROCR_AVAILABLE:
        strategies.append('trocr')
    
    best_result = None
    best_accuracy = 0
    
    for strategy in strategies:
        print(f"\n{'='*40}")
        print(f"Testing strategy: {strategy}")
        print(f"{'='*40}")
        
        try:
            result = extract_handwritten_text(
                IMAGE_PATH,
                strategy=strategy,
                enable_correction=True,
                use_llm=False  # Set to True if you have OpenAI API key
            )
            
            extracted_text = result['extracted_text']
            print(f"\n--- EXTRACTED TEXT ({strategy}) ---\n")
            print(extracted_text)
            
            # Calculate accuracy
            metrics = calculate_ocr_accuracy(GROUND_TRUTH, extracted_text)
            
            print(f"\n--- ACCURACY METRICS ({strategy}) ---")
            print(f"Character Accuracy : {metrics['character_accuracy']:.2f}%")
            print(f"Word Precision     : {metrics['word_precision']:.2f}%")
            print(f"Word Recall        : {metrics['word_recall']:.2f}%")
            print(f"Word F1 Score      : {metrics['word_f1']:.2f}%")
            print(f"Line Accuracy      : {metrics['line_accuracy']:.2f}%")
            print(f"Character Error Rate: {metrics['cer']:.2f}%")
            print(f"Word Error Rate    : {metrics['wer']:.2f}%")
            print(f"Combined Score     : {metrics['combined_score']:.2f}%")
            
            # Track best result
            if metrics['combined_score'] > best_accuracy:
                best_accuracy = metrics['combined_score']
                best_result = {
                    'strategy': strategy,
                    'text': extracted_text,
                    'metrics': metrics
                }
                
        except Exception as e:
            print(f"Error with strategy {strategy}: {e}")
    
    # Print best result
    if best_result:
        print(f"\n{'='*60}")
        print("BEST RESULT")
        print(f"{'='*60}")
        print(f"Strategy: {best_result['strategy']}")
        print(f"Combined Score: {best_result['metrics']['combined_score']:.2f}%")
        print(f"\nBest Extracted Text:\n{best_result['text']}")
    
    # Compare with ground truth
    print(f"\n{'='*60}")
    print("GROUND TRUTH COMPARISON")
    print(f"{'='*60}")
    print("Ground Truth:")
    print(GROUND_TRUTH)
    
    if best_result:
        print(f"\nBest Extraction ({best_result['strategy']}):")
        print(best_result['text'])