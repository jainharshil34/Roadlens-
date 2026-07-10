"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Map, AlertCircle, Search, ScanLine, LogOut, ClipboardList, Flame } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ShimmerText } from "@/components/ui/ShimmerText";

export default function CitizenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const navItems = [
    { name: "Map View", path: "/dashboard/citizen", icon: Map },
    { name: "File Complaint", path: "/dashboard/citizen/complaints", icon: AlertCircle },
    { name: "My Complaints", path: "/dashboard/citizen/my-complaints", icon: ClipboardList },
    { name: "Track Status", path: "/dashboard/citizen/track", icon: Search },
    { name: "Road Scanner", path: "/dashboard/citizen/scanner", icon: ScanLine },
    { name: "Shame Wall", path: "/dashboard/citizen/contractors", icon: Flame },
  ];

  return (
    <div className="min-h-screen w-screen bg-[#050505] flex flex-col md:flex-row select-none cursor-none overflow-hidden">
      {/* LEFT SIDEBAR - Desktop only */}
      <motion.aside
        initial={{ x: -256, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 24 }}
        className="hidden md:flex flex-col justify-between w-64 glass-strong border-r border-white/10 p-6 shrink-0 h-screen fixed top-0 left-0 z-[99]"
      >
        <div className="flex flex-col gap-8">
          {/* Brand header */}
          <div className="flex flex-col gap-1 select-none">
            <ShimmerText
              text="ROADLENS AI"
              as="h2"
              className="text-lg tracking-widest uppercase font-extrabold"
            />
            <span className="text-[10px] text-zinc-500 font-sans tracking-widest font-semibold uppercase">
              Citizen Portal Scope
            </span>
          </div>

          {/* Nav Items */}
          <nav className="flex flex-col gap-2.5">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`relative flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium tracking-wide transition-all border border-transparent outline-none group cursor-none ${
                    isActive
                      ? "glass text-white shadow-md border-white/5 border-trace"
                      : "text-zinc-500 hover:text-zinc-200 border-trace"
                  }`}
                  data-hover
                >
                  <item.icon size={18} className={isActive ? "text-white" : "text-zinc-500 group-hover:text-zinc-300"} />
                  {isActive ? (
                    <ShimmerText text={item.name} className="font-semibold" />
                  ) : (
                    <span>{item.name}</span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logout at bottom */}
        <button
          onClick={logout}
          className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 glass hover:bg-red-500/5 hover:border-red-500/20 transition-all border border-transparent cursor-none outline-none select-none"
          data-hover
        >
          <LogOut size={18} />
          <span>Exit Workspace</span>
        </button>
      </motion.aside>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <motion.nav
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 24 }}
        className="md:hidden fixed bottom-0 left-0 right-0 h-16 glass-strong border-t border-white/10 z-[99] px-4 flex items-center justify-around select-none"
      >
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center justify-center gap-0.5 outline-none text-zinc-500 cursor-none select-none ${
                isActive ? "text-white scale-105" : "hover:text-zinc-300"
              }`}
            >
              <item.icon size={18} className={isActive ? "text-white" : "text-zinc-500"} />
              <span className="text-[10px] font-sans font-medium tracking-wide uppercase">
                {item.name.split(" ")[0]}
              </span>
            </Link>
          );
        })}
        <button
          onClick={logout}
          className="flex flex-col items-center justify-center gap-0.5 text-red-400 outline-none select-none"
        >
          <LogOut size={18} />
          <span className="text-[10px] font-sans font-medium uppercase">Exit</span>
        </button>
      </motion.nav>

      {/* Main Workspace Panels Content */}
      <main className="flex-1 md:pl-64 pb-16 md:pb-0 h-screen w-full relative">
        <div className="w-full h-full p-6 relative overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
