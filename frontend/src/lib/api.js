import axios from "axios";
import { OCRResult } from "@/types/types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
const API_KEY  = import.meta.env.VITE_API_KEY  || "hfdh464ygfsg4r5654g";

export async function uploadForOCR(
  file,
  onProgress
){
  const form = new FormData();
  form.append("file", file);

  const { data } = await axios.post<OCRResult>(`${API_BASE}/ocr`, form, {
    headers: {
      "x-api-key": API_KEY,
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (e) => {
      if (e.total) onProgress?.(Math.round((e.loaded / e.total) * 100));
    },
  });

  return data;
}
