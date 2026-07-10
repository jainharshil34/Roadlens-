"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  PieChart,
  GitPullRequest,
  Users,
  Compass,
  FileText,
  DollarSign,
  AlertTriangle,
  Bell,
  Clock,
  LogOut,
  ChevronDown,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { Marquee } from "@/components/ui/Marquee";

export default function OfficialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  // Unified Official Navigation items
  const navItems = [
    { name: "Overview Dash", path: "/dashboard/official", icon: PieChart },
    { name: "Road Intelligence", path: "/dashboard/official/intelligence", icon: Compass },
    { name: "Monsoon Forecast", path: "/dashboard/official/predictions", icon: Calendar },
    { name: "Complaints Queue", path: "/dashboard/official/complaints", icon: GitPullRequest },
    { name: "Contractor Risk", path: "/dashboard/official/contractors", icon: Users },
    { name: "Budget Audits", path: "/dashboard/official/budgets", icon: DollarSign },
    { name: "Map Intelligence", path: "/dashboard/official/map", icon: AlertTriangle },
    { name: "Documents OCR", path: "/dashboard/official/documents", icon: FileText },
  ];

  // Live flip clock logic
  const [timeStr, setTimeStr] = useState("");
  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setTimeStr(
        d.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen w-screen bg-[#050505] flex select-none cursor-none overflow-hidden">
      {/* 1. FIXED LEFT SIDEBAR */}
      <motion.aside
        initial={{ x: -288, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 24 }}
        className="w-72 glass-strong border-r border-white/10 p-6 shrink-0 h-screen fixed top-0 left-0 z-[99] flex flex-col justify-between"
      >
        <div className="flex flex-col gap-8">
          {/* Logo brand scope */}
          <div className="flex flex-col gap-1.5 select-none">
            <ShimmerText
              text="ROADLENS AI"
              as="h2"
              className="text-xl tracking-widest font-extrabold"
            />
            <span className="text-[10px] text-zinc-500 font-sans tracking-widest font-semibold uppercase">
              Auditing Scope Workspace
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5 relative select-none">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`relative flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium tracking-wide transition-all duration-300 border border-transparent outline-none group cursor-none ${
                    isActive ? "text-white" : "text-zinc-500 hover:text-zinc-200"
                  }`}
                  data-hover
                >
                  {/* Shared background sliding layId */}
                  {isActive && (
                    <motion.div
                      layoutId="active-nav"
                      className="absolute inset-0 glass rounded-xl -z-10 border border-white/5 shadow-md"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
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

        {/* Exit scope */}
        <button
          onClick={logout}
          className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 glass hover:bg-red-500/5 hover:border-red-500/20 transition-all border border-transparent cursor-none outline-none select-none shrink-0"
          data-hover
        >
          <LogOut size={18} />
          <span>Exit Scope</span>
        </button>
      </motion.aside>

      {/* RIGHT SIDE WORKSPACE CONTEXT */}
      <div className="flex-1 pl-72 flex flex-col h-screen overflow-hidden">
        {/* 2. TOP GLASS STRONG NAVBAR */}
        <motion.header
          initial={{ y: -64, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 24 }}
          className="h-16 glass-strong border-b border-white/10 px-8 shrink-0 flex items-center justify-between z-[98] w-full"
        >
          {/* Section Breadcrumbs */}
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500 select-none">
            <span>OFFICIAL WORKSPACE</span>
            <span>/</span>
            <span className="text-zinc-300">
              {navItems.find((n) => n.path === pathname)?.name || "DASHBOARD"}
            </span>
          </div>

          {/* Clock, alert bell, user profiles */}
          <div className="flex items-center gap-6">
            {/* Live Clock with character slides */}
            <div className="flex items-center gap-1.5 text-sm font-bold text-zinc-400 select-none font-mono">
              <Clock size={14} className="text-zinc-500" />
              <AnimatePresence mode="wait">
                <motion.span
                  key={timeStr}
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 10, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {timeStr}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* Notification Bell with pulsing loops */}
            <div className="relative shrink-0 select-none">
              <Bell size={18} className="text-zinc-400 hover:text-white cursor-none" data-hover />
              <motion.span
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.7)]"
              />
            </div>

            {/* User Profile Pill button */}
            {user && (
              <MagneticButton className="py-1.5 px-4 rounded-full text-xs font-semibold font-sans tracking-wide shrink-0">
                {user.name} ({user.role})
              </MagneticButton>
            )}
          </div>
        </motion.header>

        {/* 3. INFINITE STATS BANNERS MARQUEE */}
        <div className="px-6 py-2 shrink-0 border-b border-white/5 z-40 bg-[#050505]">
          <Marquee />
        </div>

        {/* 4. MAIN PAGE DYNAMIC VIEWPORT SCROLL */}
        <main className="flex-1 w-full overflow-y-auto p-6 relative">
          {children}
        </main>
      </div>
    </div>
  );
}
