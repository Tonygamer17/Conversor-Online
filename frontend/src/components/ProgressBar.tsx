import type { TaskStatus } from "../services/types";

interface ProgressBarProps {
  label: string;
  status: TaskStatus;
}

const statusMap: Record<TaskStatus, { text: string; width: number; color: string }> = {
  pendente: { text: "Pendente", width: 15, color: "#8ca0bc" },
  processando: { text: "Processando", width: 60, color: "#1e78d7" },
  concluido: { text: "Concluido", width: 100, color: "#1f9f60" },
  erro: { text: "Erro", width: 100, color: "#d93f3f" },
};

export function ProgressBar({ label, status }: ProgressBarProps) {
  const meta = statusMap[status];
  return (
    <div className="progress-row">
      <strong>{label}</strong>
      <div className="helper">{meta.text}</div>
      <div className="progress-track">
        <div className="progress-bar" style={{ width: `${meta.width}%`, background: meta.color }} />
      </div>
    </div>
  );
}
