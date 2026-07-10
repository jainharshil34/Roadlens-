"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { SkeletonCard } from "@/components/ui/SkeletonCard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && !user) {
      router.push("/login");
    }
  }, [mounted, loading, user, router]);

  if (!mounted || loading) {
    return (
      <div className="min-h-screen w-screen bg-[#050505] p-12 flex flex-col justify-center gap-6 select-none cursor-none">
        <div className="max-w-4xl mx-auto w-full flex flex-col gap-6">
          <div className="h-10 w-1/3 skeleton rounded-lg mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <div className="h-64 w-full skeleton rounded-3xl mt-4" />
        </div>
      </div>
    );
  }

  // Gated: Render dashboard workspace content once authorized
  if (user) {
    return <div className="min-h-screen w-screen">{children}</div>;
  }

  return null;
}
