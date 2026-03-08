export interface OCRResult {
  filename: string;
  model: string;
  markdown: string;
  diagrams: Record<number, string>;
  html: string;
}

export interface NoteFile {
  id: string;
  file: File;
  preview: string;
  status: "idle" | "uploading" | "done" | "error";
  result?: OCRResult;
  error?: string;
  uploadedAt?: Date;
}

export type ViewMode = "rendered" | "markdown" | "raw";
