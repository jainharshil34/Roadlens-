"use client";

import React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { CustomCursor } from "../cursor/CustomCursor";
import { ToastContainer } from "../ui/Toast";

interface ClientProvidersProps {
  children: React.ReactNode;
}

export function ClientProviders({ children }: ClientProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Premium Cursor tracking overlay */}
      <CustomCursor />
      {/* Global slide-up notifications */}
      <ToastContainer />
    </QueryClientProvider>
  );
}
export default ClientProviders;
