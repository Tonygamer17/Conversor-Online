import type { TaskStatus } from "../services/types";

interface StatusBadgeProps {
  status: TaskStatus;
}

const labels: Record<TaskStatus, string> = {
  pendente: "Pendente",
  processando: "Processando",
  concluido: "Concluido",
  erro: "Erro",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`status-badge status-${status}`}>{labels[status]}</span>;
}
