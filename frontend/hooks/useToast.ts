import { useState, useEffect } from "react";

export interface ToastItem {
  id: string;
  message: string;
  duration: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

let toastsStore: ToastItem[] = [];
let listeners: Set<ToastListener> = new Set();

const notify = () => {
  listeners.forEach((listener) => listener([...toastsStore]));
};

export const toast = (message: string, duration = 4000) => {
  const id = Math.random().toString(36).substring(2, 9);
  const newToast: ToastItem = { id, message, duration };
  toastsStore = [...toastsStore, newToast];
  notify();

  setTimeout(() => {
    dismiss(id);
  }, duration);

  return id;
};

export const dismiss = (id: string) => {
  toastsStore = toastsStore.filter((t) => t.id !== id);
  notify();
};

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>(toastsStore);

  useEffect(() => {
    const listener: ToastListener = (updatedToasts) => {
      setToasts(updatedToasts);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    toasts,
    toast,
    dismiss,
  };
}
