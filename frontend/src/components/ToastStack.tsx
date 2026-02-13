export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onClose: (id: number) => void;
}

export function ToastStack({ toasts, onClose }: ToastStackProps) {
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          <p>{toast.message}</p>
          <button type="button" className="ghost-btn" onClick={() => onClose(toast.id)}>
            Fechar
          </button>
        </div>
      ))}
    </div>
  );
}
