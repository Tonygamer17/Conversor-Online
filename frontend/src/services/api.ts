import type {
  ConversionType,
  HistoryResponse,
  TaskStatusResponse,
  UploadBatchResponse,
  UploadSettings,
} from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

async function toErrorMessage(response: Response, fallback: string): Promise<never> {
  let detail: string | undefined;
  try {
    const payload = (await response.json()) as { detail?: string };
    detail = payload.detail;
  } catch {
    detail = undefined;
  }
  throw new Error(detail ?? fallback);
}

export async function uploadFiles(
  files: File[],
  conversionType: ConversionType,
  settings?: UploadSettings
): Promise<UploadBatchResponse> {
  const form = new FormData();
  form.append("conversion_type", conversionType);
  files.forEach((file) => form.append("files", file));

  if (typeof settings?.width === "number") {
    form.append("width", String(settings.width));
  }
  if (typeof settings?.height === "number") {
    form.append("height", String(settings.height));
  }
  if (typeof settings?.quality === "number") {
    form.append("quality", String(settings.quality));
  }

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    return toErrorMessage(response, "Falha ao enviar arquivos");
  }

  return (await response.json()) as UploadBatchResponse;
}

export async function fetchHistory(): Promise<HistoryResponse> {
  const response = await fetch(`${API_URL}/history`);
  if (!response.ok) {
    return toErrorMessage(response, "Falha ao buscar historico");
  }
  return (await response.json()) as HistoryResponse;
}

export async function fetchTaskStatus(taskId: string): Promise<TaskStatusResponse> {
  const response = await fetch(`${API_URL}/status/${taskId}`);
  if (!response.ok) {
    return toErrorMessage(response, "Falha ao consultar status da tarefa");
  }
  return (await response.json()) as TaskStatusResponse;
}

export function buildDownloadUrl(path: string): string {
  return `${API_URL}${path}`;
}

export async function downloadZip(fileIds: string[]): Promise<void> {
  const response = await fetch(`${API_URL}/download-zip`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ file_ids: fileIds }),
  });

  if (!response.ok) {
    return toErrorMessage(response, "Falha ao baixar ZIP");
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "conversoes.zip";
  link.click();
  window.URL.revokeObjectURL(url);
}
