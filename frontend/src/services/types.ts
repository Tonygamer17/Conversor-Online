export type ConversionType = "pdf_to_docx" | "docx_to_pdf" | "jpg_to_png" | "png_to_jpg";

export type TaskStatus = "pendente" | "processando" | "concluido" | "erro";

export type ImageAdjustment = "none" | "resize" | "compress";

export interface UploadSettings {
  width?: number;
  height?: number;
  quality?: number;
}

export interface UploadTask {
  task_id: string;
  filename: string;
  conversion_type: string;
  status: TaskStatus;
}

export interface UploadBatchResponse {
  tasks: UploadTask[];
}

export interface TaskStatusResponse {
  id: string;
  filename: string;
  conversion_type: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  error_message: string | null;
  download_url: string | null;
}

export interface HistoryItem {
  id: string;
  filename: string;
  conversion_type: string;
  status: TaskStatus;
  created_at: string;
  download_url: string | null;
}

export interface HistoryResponse {
  items: HistoryItem[];
  total: number;
}

export interface JobItem {
  taskId: string;
  filename: string;
  conversionType: string;
  status: TaskStatus;
  errorMessage?: string | null;
  downloadUrl?: string | null;
}
