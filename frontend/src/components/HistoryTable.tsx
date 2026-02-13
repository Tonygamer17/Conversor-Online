import { useMemo, useState } from "react";

import { buildDownloadUrl } from "../services/api";
import type { HistoryItem, TaskStatus } from "../services/types";
import { formatDateBR } from "../utils/date";
import { StatusBadge } from "./StatusBadge";

interface HistoryTableProps {
  items: HistoryItem[];
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
}

type Filter = "all" | "concluido" | "erro";

export function HistoryTable({ items, onRefresh, isRefreshing }: HistoryTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<Filter>("all");

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const byName = item.filename.toLowerCase().includes(searchTerm.trim().toLowerCase());
      const byStatus = statusFilter === "all" ? true : item.status === statusFilter;
      return byName && byStatus;
    });
  }, [items, searchTerm, statusFilter]);

  const canDownload = (status: TaskStatus, path: string | null) => status === "concluido" && Boolean(path);

  return (
    <div className="history-wrap">
      <div className="history-controls">
        <input
          className="field-control"
          placeholder="Buscar por nome do arquivo"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <select
          className="field-control"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as Filter)}
        >
          <option value="all">Todos</option>
          <option value="concluido">Concluidos</option>
          <option value="erro">Erros</option>
        </select>
        <button
          className="icon-btn"
          type="button"
          title="Atualizar historico"
          onClick={() => onRefresh().catch(() => undefined)}
          disabled={isRefreshing}
        >
          ↻
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Arquivo</th>
              <th>Conversao</th>
              <th>Status</th>
              <th>Data</th>
              <th>Download</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => (
              <tr key={item.id}>
                <td>{item.filename}</td>
                <td>{item.conversion_type}</td>
                <td>
                  <StatusBadge status={item.status} />
                </td>
                <td>{formatDateBR(item.created_at)}</td>
                <td>
                  {canDownload(item.status, item.download_url) ? (
                    <a className="download-btn" href={buildDownloadUrl(item.download_url as string)} target="_blank" rel="noreferrer">
                      Baixar
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredItems.length === 0 ? <p className="helper">Nenhum item encontrado para os filtros atuais.</p> : null}
    </div>
  );
}
