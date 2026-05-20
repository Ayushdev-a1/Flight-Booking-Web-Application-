"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, Info, X } from "lucide-react";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
  duration?: number;
}

let toastId = 0;
const toastListeners: Set<(toast: Toast) => void> = new Set();

export const showToast = (
  message: string,
  type: "success" | "error" | "info" = "info",
  duration = 4000
) => {
  const id = `toast-${toastId++}`;
  const toast: Toast = { id, message, type, duration };
  toastListeners.forEach((listener) => listener(toast));
};

export default function Toast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const handleNewToast = (toast: Toast) => {
      setToasts((prev) => [...prev, toast]);
      if (toast.duration && toast.duration > 0) {
        setTimeout(() => {
          removeToast(toast.id);
        }, toast.duration);
      }
    };

    toastListeners.add(handleNewToast);
    return () => {
      toastListeners.delete(handleNewToast);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg pointer-events-auto animate-slide-in-down ${
            toast.type === "success"
              ? "bg-green-50 border border-green-200"
              : toast.type === "error"
                ? "bg-red-50 border border-red-200"
                : "bg-blue-50 border border-blue-200"
          }`}
        >
          <div className="flex-shrink-0 mt-0.5">
            {toast.type === "success" ? (
              <CheckCircle
                size={20}
                className="text-green-600"
              />
            ) : toast.type === "error" ? (
              <AlertCircle
                size={20}
                className="text-red-600"
              />
            ) : (
              <Info
                size={20}
                className="text-blue-600"
              />
            )}
          </div>
          <div className="flex-1">
            <p
              className={`text-sm font-medium ${
                toast.type === "success"
                  ? "text-green-800"
                  : toast.type === "error"
                    ? "text-red-800"
                    : "text-blue-800"
              }`}
            >
              {toast.message}
            </p>
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
