"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, UserPlus, CheckCircle2, User, Globe } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { Marquee } from "@/components/ui/Marquee";
import Link from "next/link";
import { EASE_SPRING } from "@/lib/animations";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("citizen"); // default citizen
  const [region, setRegion] = useState("Ludhiana"); // default Ludhiana region
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorShake, setErrorShake] = useState(false);

  // Focus and floating label states
  const [focusName, setFocusName] = useState(false);
  const [focusEmail, setFocusEmail] = useState(false);
  const [focusPassword, setFocusPassword] = useState(false);
  const [focusRegion, setFocusRegion] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !region) return;

    setLoading(true);
    setErrorShake(false);

    try {
      await register(email, password, name, role, region);
      setSuccess(true);
    } catch (err) {
      setErrorShake(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-between p-6 md:p-12 relative overflow-hidden select-none cursor-none">
      {/* Spacer top */}
      <div />

      {/* Main Glass Strong register card */}
      <motion.div
        initial={{ opacity: 0, y: 60, scale: 0.92, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.7, ease: EASE_SPRING }}
        className="w-full max-w-md my-4"
      >
        <motion.div
          animate={errorShake ? { x: [0, -8, 8, -6, 6, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="glass-strong rounded-3xl p-8 border border-white/10 shadow-2xl flex flex-col gap-6"
        >
          {/* Logo Heading */}
          <div className="flex flex-col items-center text-center gap-1.5 select-none">
            <ShimmerText
              text="ROADIENS AI"
              as="h1"
              className="text-3xl font-extrabold tracking-widest font-sans uppercase"
            />
            <span className="text-zinc-500 font-medium text-xs uppercase tracking-wider font-sans">
              Create Civic Workspace Account
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
            {/* Input Name Container with Floating Label */}
            <div className="relative flex flex-col">
              <span
                className={`absolute left-10 transition-all duration-300 pointer-events-none select-none text-xs font-semibold tracking-wide ${
                  focusName || name
                    ? "-top-2 text-white bg-[#0a0a0a]/90 px-2 rounded-md scale-95"
                    : "top-3 text-zinc-500"
                }`}
              >
                Full Name
              </span>
              <div className="relative">
                <User size={16} className="absolute left-4 top-3.5 text-zinc-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={() => setFocusName(true)}
                  onBlur={() => setFocusName(false)}
                  className={`w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 font-sans ${
                    focusName
                      ? "bg-white/10 border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                      : "hover:bg-white/8 hover:border-white/20"
                  }`}
                  required
                />
              </div>
            </div>

            {/* Input Email Container with Floating Label */}
            <div className="relative flex flex-col">
              <span
                className={`absolute left-10 transition-all duration-300 pointer-events-none select-none text-xs font-semibold tracking-wide ${
                  focusEmail || email
                    ? "-top-2 text-white bg-[#0a0a0a]/90 px-2 rounded-md scale-95"
                    : "top-3 text-zinc-500"
                }`}
              >
                Email Address
              </span>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-3.5 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusEmail(true)}
                  onBlur={() => setFocusEmail(false)}
                  className={`w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 font-sans ${
                    focusEmail
                      ? "bg-white/10 border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                      : "hover:bg-white/8 hover:border-white/20"
                  }`}
                  required
                />
              </div>
            </div>

            {/* Input Password Container with Floating Label */}
            <div className="relative flex flex-col">
              <span
                className={`absolute left-10 transition-all duration-300 pointer-events-none select-none text-xs font-semibold tracking-wide ${
                  focusPassword || password
                    ? "-top-2 text-white bg-[#0a0a0a]/90 px-2 rounded-md scale-95"
                    : "top-3 text-zinc-500"
                }`}
              >
                Password
              </span>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-3.5 text-zinc-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusPassword(true)}
                  onBlur={() => setFocusPassword(false)}
                  className={`w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 font-sans ${
                    focusPassword
                      ? "bg-white/10 border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                      : "hover:bg-white/8 hover:border-white/20"
                  }`}
                  required
                />
              </div>
            </div>

            {/* Input Region Container with Floating Label */}
            <div className="relative flex flex-col">
              <span
                className={`absolute left-10 transition-all duration-300 pointer-events-none select-none text-xs font-semibold tracking-wide ${
                  focusRegion || region
                    ? "-top-2 text-white bg-[#0a0a0a]/90 px-2 rounded-md scale-95"
                    : "top-3 text-zinc-500"
                }`}
              >
                Assigned Region
              </span>
              <div className="relative">
                <Globe size={16} className="absolute left-4 top-3.5 text-zinc-500" />
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  onFocus={() => setFocusRegion(true)}
                  onBlur={() => setFocusRegion(false)}
                  className={`w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 font-sans ${
                    focusRegion
                      ? "bg-white/10 border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                      : "hover:bg-white/8 hover:border-white/20"
                  }`}
                  required
                />
              </div>
            </div>

            {/* Role selection dropdown */}
            <div className="flex flex-col gap-1.5 relative select-none">
              <span className="text-xs font-semibold tracking-wide text-zinc-500 pl-1 uppercase">
                System Role Scope
              </span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm text-white outline-none transition-all duration-300 hover:bg-white/8 focus:bg-white/10 focus:border-white/30 font-sans select-none cursor-none"
              >
                <option value="citizen" className="bg-[#0a0a0a] text-white">
                  Citizen Portal Access
                </option>
                <option value="official" className="bg-[#0a0a0a] text-white">
                  Auditing Authority Access
                </option>
                <option value="engineer" className="bg-[#0a0a0a] text-white">
                  Field Engineer Access
                </option>
              </select>
            </div>

            {/* Magnetic CTA Submit button */}
            <div className="mt-4">
              <MagneticButton
                type="submit"
                disabled={loading || success}
                className="w-full rounded-2xl py-3 text-sm font-semibold tracking-wider font-sans border-white/20 hover:border-white/40"
              >
                <AnimatePresence mode="wait">
                  {success ? (
                    <motion.div
                      key="success"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1.1 }}
                      className="flex items-center justify-center gap-2 text-emerald-400 font-bold"
                    >
                      <CheckCircle2 size={18} /> Profile Deployed
                    </motion.div>
                  ) : loading ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"
                    />
                  ) : (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-2"
                    >
                      <UserPlus size={18} /> DEPLOY ACCOUNT PROFILE
                    </motion.div>
                  )}
                </AnimatePresence>
              </MagneticButton>
            </div>
          </form>

          {/* Footnotes */}
          <div className="text-center text-xs mt-2 select-none flex flex-col gap-1.5">
            <span className="text-zinc-500">
              System access credentials subject to audits.
            </span>
            <Link
              href="/login"
              className="text-white font-medium hover:underline flex items-center justify-center gap-1 cursor-none outline-none mt-1"
              data-hover
            >
              Sign back into existing session
            </Link>
          </div>
        </motion.div>
      </motion.div>

      {/* Infinite scrolling statistical marquee strip at bottom */}
      <div className="w-full max-w-5xl select-none mt-12">
        <Marquee />
      </div>
    </div>
  );
}
