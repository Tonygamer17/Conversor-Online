import { buildDownloadUrl } from "../services/api";
import type { JobItem } from "../services/types";
import { StatusBadge } from "./StatusBadge";

interface JobsProgressProps {
  jobs: JobItem[];
}

function progressValue(status: JobItem["status"]): number {
  if (status === "pendente") {
    return 20;
  }
  if (status === "processando") {
    return 70;
  }
  return 100;
}

export function JobsProgress({ jobs }: JobsProgressProps) {
  if (jobs.length === 0) {
    return <p className="helper">Nenhuma tarefa enviada nesta sessao.</p>;
  }

  return (
    <ul className="jobs-list">
      {jobs.map((job) => (
        <li key={job.taskId} className="job-item">
          <div className="job-top">
            <div>
              <p className="file-name">{job.filename}</p>
              <p className="helper">{job.conversionType}</p>
            </div>
            <StatusBadge status={job.status} />
          </div>

          <div className="progress-track">
            <div
              className={`progress-bar ${job.status === "processando" ? "processing" : ""}`}
              style={{ width: `${progressValue(job.status)}%` }}
            />
          </div>

          <div className="job-footer">
            {job.errorMessage ? <p className="error-text">{job.errorMessage}</p> : <span />}
            {job.status === "concluido" && job.downloadUrl ? (
              <a className="download-btn" href={buildDownloadUrl(job.downloadUrl)} target="_blank" rel="noreferrer">
                Baixar
              </a>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
