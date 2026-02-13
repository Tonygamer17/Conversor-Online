import { useCallback, useState } from "react";

import { fetchHistory } from "../services/api";
import type { HistoryItem } from "../services/types";

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshHistory = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const data = await fetchHistory();
      setHistory(data.items);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  return { history, refreshHistory, isRefreshing };
}
