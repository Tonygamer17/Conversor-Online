import { useState } from "react";

import { downloadZip } from "../services/api";
import type { HistoryItem } from "../services/types";

interface DownloadManagerProps {
  items: HistoryItem[];
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

export function DownloadManager({ items, onError, onSuccess }: DownloadManagerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const toggleSelection = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((v) => v !== id) : [...current, id]));
  };

  const handleDownloadZip = async () => {
    if (!selected.length) {
      return;
    }
    setIsLoading(true);
    try {
      await downloadZip(selected);
      setSelected([]);
      onSuccess("ZIP gerado com sucesso.");
    } catch (error) {
      onError((error as Error).message || "Erro ao gerar ZIP");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="zip-manager">
      {items.length === 0 ? <p className="helper">Nenhum arquivo concluido para selecionar.</p> : null}
      {items.map((item) => (
        <label key={item.id} className="zip-item">
          <input
            type="checkbox"
            checked={selected.includes(item.id)}
            onChange={() => toggleSelection(item.id)}
          />
          <span>{item.filename}</span>
        </label>
      ))}

      <button className="primary-btn" type="button" onClick={handleDownloadZip} disabled={isLoading || selected.length === 0}>
        {isLoading ? "Gerando ZIP..." : "Baixar selecionados"}
      </button>
    </div>
  );
}
