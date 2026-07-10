"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/useToast";
import { X } from "lucide-react";

export function ToastContainer() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="fixed bottom-6 right-6 z-[999999] flex flex-col gap-3 max-w-sm w-full pointer-events-none select-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 30, scale: 0.9, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -20, scale: 0.95, filter: "blur(2px)", transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="pointer-events-auto w-full glass-strong border border-white/10 rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-4"
          >
            <p className="text-sm font-sans font-medium text-zinc-200">
              {toast.message}
            </p>
            <button
              onClick={() => dismiss(toast.id)}
              className="text-zinc-500 hover:text-white p-1 hover:bg-white/5 rounded-lg transition-colors outline-none cursor-none"
              data-hover
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
export default ToastContainer;
