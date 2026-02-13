import { useEffect, useMemo, useState } from "react";

import { ConversionSelector } from "./components/ConversionSelector";
import { DownloadManager } from "./components/DownloadManager";
import { FileDropzone } from "./components/FileDropzone";
import { HistoryTable } from "./components/HistoryTable";
import { JobsProgress } from "./components/JobsProgress";
import { ToastStack } from "./components/ToastStack";
import { useHistory } from "./hooks/useHistory";
import { fetchTaskStatus, uploadFiles } from "./services/api";
import type {
  ConversionType,
  HistoryItem,
  ImageAdjustment,
  JobItem,
  UploadSettings,
} from "./services/types";

function toIntOrUndefined(value: string): number | undefined {
  if (!value.trim()) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function App() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [conversionType, setConversionType] = useState<ConversionType>("pdf_to_docx");
  const [imageAdjustment, setImageAdjustment] = useState<ImageAdjustment>("none");
  const [resizeWidth, setResizeWidth] = useState("");
  const [resizeHeight, setResizeHeight] = useState("");
  const [compressQuality, setCompressQuality] = useState("80");
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; type: "success" | "error" | "info"; message: string }>>(
    []
  );
  const { history, refreshHistory, isRefreshing } = useHistory();

  const pushToast = (type: "success" | "error" | "info", message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
  };

  const removeToast = (id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  useEffect(() => {
    refreshHistory().catch((error) => {
      pushToast("error", (error as Error).message || "Falha ao carregar historico inicial");
    });
  }, [refreshHistory]);

  useEffect(() => {
    if (conversionType !== "jpg_to_png" && conversionType !== "png_to_jpg") {
      setImageAdjustment("none");
    }
  }, [conversionType]);

  const activeJobs = useMemo(() => jobs.filter((job) => job.status === "pendente" || job.status === "processando"), [jobs]);

  useEffect(() => {
    if (activeJobs.length === 0) {
      return;
    }

    const timer = window.setInterval(async () => {
      const statuses = await Promise.all(
        activeJobs.map((job) => fetchTaskStatus(job.taskId).catch(() => null))
      );

      let hasFinished = false;

      setJobs((current) =>
        current.map((job) => {
          const status = statuses.find((entry) => entry?.id === job.taskId);
          if (!status) {
            return job;
          }

          const before = job.status;
          const after = status.status;
          if ((before === "pendente" || before === "processando") && (after === "concluido" || after === "erro")) {
            hasFinished = true;
          }

          return {
            ...job,
            status: after,
            errorMessage: status.error_message,
            downloadUrl: status.download_url,
          };
        })
      );

      if (hasFinished) {
        await refreshHistory().catch(() => undefined);
      }
    }, 2500);

    return () => window.clearInterval(timer);
  }, [activeJobs, refreshHistory]);

  const uploadSettings: UploadSettings | undefined = useMemo(() => {
    if (conversionType !== "jpg_to_png" && conversionType !== "png_to_jpg") {
      return undefined;
    }

    if (imageAdjustment === "resize") {
      const width = toIntOrUndefined(resizeWidth);
      const height = toIntOrUndefined(resizeHeight);
      if (!width && !height) {
        return undefined;
      }
      return { width, height };
    }

    if (imageAdjustment === "compress") {
      const quality = toIntOrUndefined(compressQuality);
      if (!quality) {
        return undefined;
      }
      return { quality: Math.max(1, Math.min(95, quality)) };
    }

    return undefined;
  }, [compressQuality, conversionType, imageAdjustment, resizeHeight, resizeWidth]);

  const handleUpload = async () => {
    if (!selectedFiles.length) {
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await uploadFiles(selectedFiles, conversionType, uploadSettings);
      setJobs((current) => [
        ...response.tasks.map((task) => ({
          taskId: task.task_id,
          filename: task.filename,
          conversionType: task.conversion_type,
          status: task.status,
          errorMessage: null,
          downloadUrl: null,
        })),
        ...current,
      ]);
      setSelectedFiles([]);
      pushToast("success", `${response.tasks.length} arquivo(s) enviado(s) para conversao.`);
    } catch (error) {
      pushToast("error", (error as Error).message || "Falha no upload");
    } finally {
      setIsSubmitting(false);
    }
  };

  const completedForZip: HistoryItem[] = history.filter((item) => item.status === "concluido");

  return (
    <main className="app-shell">
      <header className="hero">
        <h1>Conversor Online</h1>
        <p>Converta documentos e imagens com uma interface leve, moderna e pronta para escalar.</p>
      </header>

      <section className="panel">
        <h2 className="section-title">Upload e configuracao</h2>
        <FileDropzone files={selectedFiles} onFilesChange={setSelectedFiles} />
        <ConversionSelector
          conversionType={conversionType}
          imageAdjustment={imageAdjustment}
          width={resizeWidth}
          height={resizeHeight}
          quality={compressQuality}
          onConversionTypeChange={setConversionType}
          onImageAdjustmentChange={setImageAdjustment}
          onWidthChange={setResizeWidth}
          onHeightChange={setResizeHeight}
          onQualityChange={setCompressQuality}
        />
        <button
          className="primary-btn primary-btn-large"
          type="button"
          onClick={handleUpload}
          disabled={isSubmitting || !selectedFiles.length}
        >
          {isSubmitting ? "Enviando..." : "Iniciar conversao"}
        </button>
      </section>

      <section className="panel">
        <h2 className="section-title">Progresso das tarefas</h2>
        <JobsProgress jobs={jobs} />
      </section>

      <section className="panel">
        <h2 className="section-title">Historico</h2>
        <HistoryTable items={history} onRefresh={refreshHistory} isRefreshing={isRefreshing} />
      </section>

      <section className="panel">
        <h2 className="section-title">Download em lote (ZIP)</h2>
        <DownloadManager
          items={completedForZip}
          onError={(message) => pushToast("error", message)}
          onSuccess={(message) => pushToast("success", message)}
        />
      </section>

      <ToastStack toasts={toasts} onClose={removeToast} />
    </main>
  );
}

export default App;
