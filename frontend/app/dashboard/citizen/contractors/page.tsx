"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Copy, CheckCircle, FileText } from "lucide-react";
import { api } from "@/lib/api";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TiltCard } from "@/components/ui/TiltCard";
import { toast } from "@/hooks/useToast";

interface Contractor {
  id: number;
  name: string;
  reliability_score: number;
  total_projects: number;
  failed_projects: number;
  total_complaints: number;
  unresolved_complaints: number;
  avg_deterioration_rate: number;
}

interface LeaderboardEntry {
  rank: number;
  contractor: Contractor;
  risk_label: string;
}

export default function ContractorShameWallPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContractor, setSelectedContractor] = useState<Contractor | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get("/contractors/leaderboard")
      .then((res) => {
        // API response is already sorted worst reliability_score first, but we ensure sorting
        const sorted = [...res.data].sort((a, b) => 
          (a.contractor?.reliability_score ?? a.reliability_score) - 
          (b.contractor?.reliability_score ?? b.reliability_score)
        );
        
        // Map data consistently
        const mapped = sorted.map((item: any, idx) => {
          const contractor = item.contractor || item;
          return {
            rank: idx + 1,
            contractor: {
              id: contractor.id,
              name: contractor.name || "Unknown Contractor",
              reliability_score: contractor.reliability_score ?? 50,
              total_projects: contractor.total_projects ?? 0,
              failed_projects: contractor.failed_projects ?? 0,
              total_complaints: contractor.total_complaints ?? 0,
              unresolved_complaints: contractor.unresolved_complaints ?? 0,
              avg_deterioration_rate: contractor.avg_deterioration_rate ?? 0.0,
            },
            risk_label: item.risk_label || (contractor.reliability_score < 40 ? "High Risk" : "Moderate"),
          };
        });
        setLeaderboard(mapped);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load contractor leaderboard:", err);
        // Fallback demo data
        const demoData: LeaderboardEntry[] = [
          {
            rank: 1,
            contractor: {
              id: 1,
              name: "Singla Construction Group",
              reliability_score: 18,
              total_projects: 8,
              failed_projects: 5,
              total_complaints: 89,
              unresolved_complaints: 31,
              avg_deterioration_rate: 2.3,
            },
            risk_label: "Blacklist Candidate",
          },
          {
            rank: 2,
            contractor: {
              id: 2,
              name: "Apex Builders Pvt Ltd",
              reliability_score: 34,
              total_projects: 12,
              failed_projects: 4,
              total_complaints: 34,
              unresolved_complaints: 8,
              avg_deterioration_rate: 1.4,
            },
            risk_label: "High Risk",
          },
          {
            rank: 3,
            contractor: {
              id: 3,
              name: "Verma Paving & Co",
              reliability_score: 71,
              total_projects: 15,
              failed_projects: 2,
              total_complaints: 21,
              unresolved_complaints: 3,
              avg_deterioration_rate: 0.9,
            },
            risk_label: "Reliable",
          },
        ];
        setLeaderboard(demoData);
        setLoading(false);
      });
  }, []);

  const handleCopyRTI = (text: string) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopied(true);
        toast("RTI draft copied!");
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy text: ", err);
        toast("Failed to copy RTI text.");
      });
  };

  const getRTIText = (name: string) => {
    return `To: The Public Information Officer, PWD Ludhiana\nSubject: Information under RTI Act 2005 — Contractor Performance Records\n\nI request:\n(1) All contracts awarded to ${name} in last 5 years\n(2) Penalty clauses invoked\n(3) Quality inspection reports\n\nApplicant: [To be filled]`;
  };

  return (
    <div className="w-full flex flex-col gap-6 cursor-none select-none relative pb-12">
      {/* Header */}
      <div className="flex flex-col gap-1.5 select-none bg-white/5 p-6 rounded-3xl border border-white/5 shadow-lg shrink-0">
        <ShimmerText
          text="CONTRACTOR ACCOUNTABILITY WALL"
          as="h1"
          className="text-xl font-bold tracking-widest uppercase"
        />
        <p className="text-xs text-zinc-500 font-sans tracking-wide">
          Public record of contractors responsible for repeated road failures in Ludhiana. Worst reliability scores are surfaced first to enforce audit transparency.
        </p>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          [...Array(3)].map((_, idx) => (
            <div key={idx} className="h-64 skeleton rounded-3xl" />
          ))
        ) : (
          leaderboard.map((item, idx) => {
            const c = item.contractor;
            const isHighRisk = c.reliability_score < 40;
            const barColor = c.reliability_score < 40 
              ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" 
              : c.reliability_score < 70 
              ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" 
              : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]";

            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08, type: "spring", stiffness: 100 }}
              >
                <TiltCard className="h-full glass-strong rounded-3xl p-6 border border-white/10 flex flex-col justify-between gap-5 relative overflow-hidden group shadow-lg" intensity={6}>
                  <div className="flex flex-col gap-3">
                    {/* Top Row: Title & Alert */}
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-base font-bold text-zinc-200 uppercase tracking-wide font-sans group-hover:text-white transition-colors duration-200">
                        {c.name}
                      </span>
                      {isHighRisk && (
                        <AlertTriangle size={18} className="text-red-500 animate-pulse-slow shrink-0" />
                      )}
                    </div>

                    {/* Reliability Gauge Bar */}
                    <div className="flex flex-col gap-1.5 mt-1">
                      <div className="flex justify-between items-center text-[10px] uppercase font-sans font-bold tracking-wider">
                        <span className="text-zinc-500">Reliability Index</span>
                        <span className={isHighRisk ? "text-red-400" : c.reliability_score < 70 ? "text-amber-400" : "text-emerald-400"}>
                          {c.reliability_score}/100
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor}`} style={{ width: `${c.reliability_score}%` }} />
                      </div>
                    </div>

                    {/* High risk warning banner inside card */}
                    {isHighRisk && (
                      <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-sans font-semibold p-2.5 rounded-xl uppercase tracking-wider leading-relaxed">
                        ⚠ HIGH RISK — This contractor has a pattern of repeated failures
                      </div>
                    )}

                    {/* Performance metrics grid */}
                    <div className="grid grid-cols-2 gap-4 bg-white/5 border border-white/5 rounded-2xl p-4 mt-1 font-sans">
                      <div className="flex flex-col">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Reliability Score</span>
                        <span className="text-xs font-bold text-zinc-300">{c.reliability_score}%</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Projects Failed</span>
                        <span className="text-xs font-bold text-zinc-300">{c.failed_projects} / {c.total_projects}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Unresolved Complaints</span>
                        <span className="text-xs font-bold text-zinc-300">{c.unresolved_complaints} / {c.total_complaints}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Avg months to failure</span>
                        <span className="text-xs font-bold text-zinc-300">{c.avg_deterioration_rate} mo</span>
                      </div>
                    </div>
                  </div>

                  {/* Generate RTI Action */}
                  <MagneticButton
                    onClick={() => setSelectedContractor(c)}
                    className="w-full py-2.5 border-white/10 hover:border-white/20 text-xs font-sans tracking-wider uppercase font-semibold flex items-center justify-center gap-1.5 select-none"
                  >
                    <FileText size={13} />
                    Generate RTI Draft
                  </MagneticButton>
                </TiltCard>
              </motion.div>
            );
          })
        )}
      </div>

      {/* RTI Modal Overlay */}
      <AnimatePresence>
        {selectedContractor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[999] bg-black/80 backdrop-filter backdrop-blur-md flex items-center justify-center p-4 cursor-none"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="w-full max-w-xl glass-strong border border-white/10 rounded-3xl p-6 flex flex-col gap-5 relative shadow-2xl"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedContractor(null)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white cursor-none outline-none select-none"
              >
                <X size={18} />
              </button>

              <div className="flex flex-col gap-1.5 select-none pr-6">
                <span className="text-xs font-sans tracking-widest text-zinc-500 font-bold uppercase">Public Accountability Filing</span>
                <ShimmerText
                  text="RTI DRAFT GENERATED"
                  as="h2"
                  className="text-lg font-bold tracking-widest uppercase"
                />
                <p className="text-[10px] text-zinc-500 font-sans font-medium uppercase leading-relaxed">
                  Right to Information Act 2005 performance audit template pre-filled for **{selectedContractor.name}**.
                </p>
              </div>

              {/* Text Area pre-formatted */}
              <div className="relative w-full bg-white/5 border border-white/10 rounded-2xl p-4 font-sans text-xs text-zinc-300 leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap select-text">
                {getRTIText(selectedContractor.name)}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <MagneticButton
                  onClick={() => handleCopyRTI(getRTIText(selectedContractor.name))}
                  className="flex-1 py-3 border-white/20 hover:border-white/30 text-xs font-sans tracking-wider uppercase font-semibold flex items-center justify-center gap-2 select-none"
                >
                  {copied ? (
                    <>
                      <CheckCircle size={14} className="text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      Copy RTI Text
                    </>
                  )}
                </MagneticButton>
                <button
                  onClick={() => setSelectedContractor(null)}
                  className="px-6 border border-white/5 hover:border-white/10 rounded-2xl text-xs font-sans font-bold text-zinc-400 hover:text-white uppercase transition-colors shrink-0 cursor-none select-none"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
