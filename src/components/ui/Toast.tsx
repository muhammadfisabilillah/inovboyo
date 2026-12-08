import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/helpers';

interface Toast {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
}

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  // Di bawah-tengah: tidak lagi menutupi sidebar kanan (daftar kendala & detail).
  return (
    <div className="fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-[420px] -translate-x-1/2 flex-col gap-2 pointer-events-none" aria-live="polite">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onRemove(toast.id), 300);
    }, toast.duration || 4500);
    return () => clearTimeout(timer);
  }, [toast, onRemove]);

  if (!visible) return null;

  const types = {
    info: 'bg-sier-dark text-white',
    success: 'bg-sier-green text-white',
    warning: 'bg-sier-amber text-white',
    error: 'bg-sier-red text-white',
  };

  return (
    <div 
      className={cn(
        'flex items-start gap-3 px-4 py-2.5 rounded-xl shadow-lg w-full',
        'pointer-events-auto animate-slide-in',
        types[toast.type || 'info']
      )}
      role="alert"
    >
      <p className="text-sm flex-1 leading-relaxed">{toast.message}</p>
      <button
        onClick={() => onRemove(toast.id)}
        className="p-1 rounded-lg hover:bg-white/20 transition-colors flex-shrink-0"
        aria-label="Tutup notifikasi"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

// Add keyframes for animation
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slide-in {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    .animate-slide-in { animation: slide-in 0.3s ease-out; }
  `;
  document.head.appendChild(style);
}