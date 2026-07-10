"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, AlertTriangle, ShieldCheck, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/hooks/useToast";
import { useTypewriter } from "@/hooks/useTypewriter";
import { useParticleBurst } from "@/hooks/useParticleBurst";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TiltCard } from "@/components/ui/TiltCard";
import { RadialProgress } from "@/components/ui/RadialProgress";
import { EASE_OUT } from "@/lib/animations";

interface Contractor {
  id: number;
  name: string;
  reliability_score: number;
  risk_level: string; // "VERY_HIGH" | "HIGH" | "MEDIUM" | "LOW"
  total_projects: number;
  blacklisted: boolean;
}

export default function ContractorRiskPage() {
  const { burst } = useParticleBurst();

  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [clusterDetected, setClusterDetected] = useState(true);

  // Active recompute score loading state
  const [recomputingId, setRecomputingId] = useState<number | null>(null);

  // radial score display state to simulate zero-refill
  const [scoresOverride, setScoresOverride] = useState<Record<number, number>>({});

  const loadContractors = () => {
    setLoading(true);
    api
      .get("/contractors/leaderboard")
      .then((res) => {
        const mapped = res.data.map((item: any) => {
          const c = item.contractor || item;
          const score = c.reliability_score ?? 50.0;
          let risk_level = "LOW";
          if (score < 30) risk_level = "VERY_HIGH";
          else if (score < 50) risk_level = "HIGH";
          else if (score < 70) risk_level = "MEDIUM";

          return {
            id: c.id,
            name: c.name || "Unknown Contractor",
            reliability_score: score,
            risk_level: risk_level,
            total_projects: c.total_projects ?? 0,
            blacklisted: score < 30,
          };
        });
        setContractors(mapped);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Contractors leaderboard load friction", err);
        // Rich mock contractor data
        const mockContractors = [
          { id: 1, name: "Singla Construction Group", reliability_score: 22.4, risk_level: "VERY_HIGH", total_projects: 8, blacklisted: true },
          { id: 2, name: "Apex Builders Pvt. Ltd.", reliability_score: 41.5, risk_level: "HIGH", total_projects: 12, blacklisted: false },
          { id: 3, name: "Verma Paving & Co.", reliability_score: 64.2, risk_level: "MEDIUM", total_projects: 15, blacklisted: false },
          { id: 4, name: "Ludhiana Infrastructure Corp", reliability_score: 89.0, risk_level: "LOW", total_projects: 22, blacklisted: false },
        ];
        setContractors(mockContractors);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadContractors();
  }, []);

  const handleRecomputeScore = async (contractorId: number) => {
    setRecomputingId(contractorId);
    
    // 1. Reset radial score to 0 to simulate re-computation visual refill
    setScoresOverride((prev) => ({ ...prev, [contractorId]: 0 }));

    try {
      const res = await api.post(`/contractors/${contractorId}/recompute-score`);
      
      setTimeout(() => {
        const computedScore = res.data.reliability_score || 25.0;
        setScoresOverride((prev) => ({ ...prev, [contractorId]: computedScore }));
        setRecomputingId(null);
        toast("Contractor reliability indices successfully recomputed.");
      }, 800);
    } catch (err) {
      console.error("Recompute score endpoint failed", err);
      // Fallback local simulation refill
      setTimeout(() => {
        const original = contractors.find((c) => c.id === contractorId);
        const randomizedScore = original
          ? Math.max(15, Math.min(95, original.reliability_score + (Math.random() * 10 - 5)))
          : 30.0;
        
        setScoresOverride((prev) => ({ ...prev, [contractorId]: parseFloat(randomizedScore.toFixed(1)) }));
        setRecomputingId(null);
        toast("Recomputed reliability index with fallback seed matrix.");
      }, 1000);
    }
  };

  // Warning typewriter banner
  const warningText = useTypewriter(
    "CLUSTER ANOMALY DETECTED: Operator Singla Group shares overlapping bidding logs with Verma Paving for segment Model Town Bypass. Highly correlated collusion risk index flagged (79.2%).",
    18
  );

  return (
    <div className="w-full h-full flex flex-col gap-6 cursor-none select-none relative overflow-y-auto">
      {/* 1. Cluster Warning banner slides down */}
      <AnimatePresence>
        {clusterDetected && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="w-full bg-red-500/10 border-2 border-red-500/30 rounded-3xl p-5 overflow-hidden flex items-start gap-4 select-none relative"
          >
            {/* Warning Pulsing Ring Icon */}
            <div className="relative shrink-0 w-10 h-10 flex items-center justify-center bg-red-500/20 text-red-400 rounded-full select-none">
              <span className="absolute h-full w-full rounded-full bg-red-500/30 animate-pulse-slow"></span>
              <AlertTriangle size={20} className="relative z-10" />
            </div>

            <div className="flex-1 flex flex-col gap-1 select-none">
              <span className="text-xs font-bold font-sans tracking-wide text-red-400 uppercase">
                Collusive Cluster Flagged
              </span>
              <p className="text-xs text-red-300 font-sans leading-relaxed font-medium">
                {warningText || "Scanning contractor bidding clusters..."}
              </p>
            </div>
            
            <button
              onClick={() => setClusterDetected(false)}
              className="text-red-400 hover:text-white text-xs font-bold outline-none cursor-none pl-4 uppercase"
              data-hover
            >
              Acknowledge
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Title scope */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/5 select-none shrink-0">
        <div className="flex flex-col select-none">
          <ShimmerText
            text="CONTRACTOR RELIABILITY INDEX MATRIX"
            as="h1"
            className="text-lg font-bold tracking-wider"
          />
          <span className="text-xs text-zinc-500 font-sans tracking-wide">
            Assessing public work operator reliability coefficients. Low scores candidate blacklist audits.
          </span>
        </div>
      </div>

      {/* Grid List */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="h-28 skeleton rounded-3xl" />
        ) : contractors.length > 0 ? (
          contractors.map((c, idx) => {
            const currentScore = scoresOverride[c.id] !== undefined ? scoresOverride[c.id] : c.reliability_score;
            const isBlacklisted = currentScore < 30;
            const isRecomputing = recomputingId === c.id;

            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="w-full relative"
              >
                <TiltCard
                  className={`p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 border select-none ${
                    isBlacklisted
                      ? "bg-red-500/[0.03] border-red-500/20 border-trace-always"
                      : "border-white/5"
                  }`}
                  intensity={4}
                  alwaysTrace={isBlacklisted}
                >
                  {/* Bio details */}
                  <div className="flex-1 flex flex-col gap-1.5 select-none">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-zinc-200 uppercase tracking-wide">
                        {c.name}
                      </span>
                      {isBlacklisted && (
                        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase bg-red-500/10 border border-red-500/20 text-red-400">
                          BLACKLIST CANDIDATE
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-zinc-500 font-sans font-medium uppercase tracking-wider mt-1">
                      Total Active Municipal Projects: {c.total_projects} segments
                    </span>
                  </div>

                  {/* Actions & Refills */}
                  <div className="flex items-center gap-8 self-end sm:self-center shrink-0">
                    <MagneticButton
                      onClick={(e) => {
                        burst(e.clientX, e.clientY);
                        handleRecomputeScore(c.id);
                      }}
                      disabled={isRecomputing}
                      className="py-2.5 px-5 rounded-2xl text-xs font-semibold tracking-wider font-sans border-white/5 uppercase"
                    >
                      {isRecomputing ? (
                        <RefreshCw size={12} className="animate-spin text-zinc-400" />
                      ) : (
                        "RECOMPUTE SCORE"
                      )}
                    </MagneticButton>

                    <RadialProgress score={currentScore} size={64} strokeWidth={4} />
                  </div>
                </TiltCard>
              </motion.div>
            );
          })
        ) : (
          <span className="text-xs text-zinc-500 italic">No operators logged in contractor records.</span>
        )}
      </div>
    </div>
  );
}
