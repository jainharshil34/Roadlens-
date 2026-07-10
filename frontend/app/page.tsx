"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { decodeToken } from "@/lib/jwt";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("roadlens_token");
    if (token) {
      const decoded = decodeToken(token);
      if (decoded) {
        const role = decoded.role || "citizen";
        if (role === "citizen") {
          router.push("/dashboard/citizen");
        } else {
          router.push("/dashboard/official");
        }
        return;
      }
    }
    router.push("/login");
  }, [router]);

  return (
    <div className="min-h-screen w-screen bg-[#050505] flex flex-col items-center justify-center select-none cursor-none">
      <div className="flex flex-col items-center gap-3">
        {/* Loading ring spinner */}
        <div className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full animate-spin shrink-0" />
        <span className="text-[10px] text-zinc-500 font-sans tracking-widest font-semibold uppercase animate-pulse">
          Connecting to RoadLens AI scope...
        </span>
      </div>
    </div>
  );
}
