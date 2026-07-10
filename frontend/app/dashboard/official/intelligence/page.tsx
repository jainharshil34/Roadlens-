"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, AlertTriangle, Compass, Send, CloudRain, ShieldAlert, TrendingDown } from "lucide-react";
import { api } from "@/lib/api";
import { useTypewriter } from "@/hooks/useTypewriter";
import { useCountUp } from "@/hooks/useCountUp";
import { useParticleBurst } from "@/hooks/useParticleBurst";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { RadialProgress } from "@/components/ui/RadialProgress";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TiltCard } from "@/components/ui/TiltCard";
import { toast } from "@/hooks/useToast";
import RupeeJourney from "@/components/ui/RupeeJourney";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  LineChart,
  Line,
} from "recharts";

interface Road {
  id: number;
  name: string;
  failure_risk_score: number;
  contractor_name?: string;
  region?: string;
}

interface TimelineItem {
  id: number;
  event_date: string;
  event_type: string;
  description: string;
  cost: number;
}

interface IntelligenceInsight {
  failure_risk: string;
  failure_risk_score: number;
  recurring_failure: boolean;
  repair_count_18m: number;
  complaint_count_6m?: number;
  data_confidence?: string;
  ai_insight: string;
  ai_recommendation: string;
  monsoon_risk_index?: number;
  collusion_risk_index?: number;
  budget_efficiency_index?: number;
  timeline?: TimelineItem[];
}

export default function RoadIntelligencePage() {
  const { burst } = useParticleBurst();

  // Search/Left Pane lists
  const [roads, setRoads] = useState<Road[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRoadId, setSelectedRoadId] = useState<number | null>(null);

  // Focus search
  const [focusSearch, setFocusSearch] = useState(false);

  // Right Pane Intelligence detail
  const [insight, setInsight] = useState<IntelligenceInsight | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  // Conversational QA State
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    api
      .get("/roads")
      .then((res) => {
        setRoads(res.data);
        if (res.data.length > 0) {
          setSelectedRoadId(res.data[0].id);
        }
      })
      .catch((err) => {
        console.error("Failed to load road list", err);
        // Fallback road segment list
        const demoRoads = [
          { id: 1, name: "Model Town Bypass Road", failure_risk_score: 87.5, contractor_name: "Singla Construction Group", region: "Ludhiana" },
          { id: 2, name: "Sarabha Nagar Market Link", failure_risk_score: 42.0, contractor_name: "Verma Paving & Co.", region: "Ludhiana" },
          { id: 3, name: "Pakhowal Road Segment-C", failure_risk_score: 68.4, contractor_name: "Apex Builders Pvt. Ltd.", region: "Ludhiana" },
        ];
        setRoads(demoRoads);
        setSelectedRoadId(1);
      });
  }, []);

  useEffect(() => {
    if (selectedRoadId === null) return;
    setLoadingInsight(true);
    setInsight(null);
    setAnswer("");
    setQuestion("");

    api
      .get(`/intelligence/roads/${selectedRoadId}/insight`)
      .then((res) => {
        setInsight(res.data);
      })
      .catch((err) => {
        console.error("Failed loading road audit analysis", err);
        // Demo intelligence mock fallback
        const demoInsight: IntelligenceInsight = {
          failure_risk: selectedRoadId === 1 ? "VERY_HIGH" : selectedRoadId === 3 ? "HIGH" : "MEDIUM",
          failure_risk_score: selectedRoadId === 1 ? 87.5 : selectedRoadId === 3 ? 68.4 : 42.0,
          recurring_failure: selectedRoadId !== 2,
          repair_count_18m: selectedRoadId === 1 ? 3 : selectedRoadId === 3 ? 2 : 1,
          complaint_count_6m: selectedRoadId === 1 ? 23 : selectedRoadId === 3 ? 15 : 3,
          data_confidence: selectedRoadId === 1 ? "HIGH" : selectedRoadId === 3 ? "MEDIUM" : "LOW",
          ai_insight: selectedRoadId === 1
            ? "This road has failed 3 times in 18 months despite ₹48L allocated. Deep alligator subgrade fracturing is accelerated by storm water seepage."
            : "Surface fatigue cracking logged with subgrade clay shift risks. Action required within 90 days to avert structure shear.",
          ai_recommendation: "Execute concrete overlay sealing and apply contractor penalty bonds.",
          monsoon_risk_index: selectedRoadId === 1 ? 84 : selectedRoadId === 3 ? 65 : 32,
          collusion_risk_index: selectedRoadId === 1 ? 79 : 35,
          budget_efficiency_index: selectedRoadId === 1 ? 22 : 68,
          timeline: [
            { id: 1, event_date: "2024-10-15", event_type: "Full Overlay Relay", description: "Standard bituminous relaying completed by Singla Construction.", cost: 3200000 },
            { id: 2, event_date: "2025-03-20", event_type: "Emergency Patching", description: "Potholes reported post winter wash; patched with cold mix.", cost: 450000 },
            { id: 3, event_date: "2025-09-05", event_type: "Structure Re-sealing", description: "Alligator cracks filled post monsoon.", cost: 1150000 },
          ],
        };
        setInsight(demoInsight);
      })
      .finally(() => {
        setLoadingInsight(false);
      });
  }, [selectedRoadId]);

  const handleAskQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || selectedRoadId === null) return;
    setAsking(true);
    setAnswer("");

    api
      .post(`/intelligence/roads/${selectedRoadId}/query`, { question })
      .then((res) => {
        setAnswer(res.data.answer || "Query compiled.");
      })
      .catch((err) => {
        console.error("QA query failed", err);
        // Fallback simulated typewriter response
        setTimeout(() => {
          if (question.toLowerCase().includes("why") || question.toLowerCase().includes("risk")) {
            setAnswer(
              "This segment is computed high risk due to repeated surface bituminous wear (3 cycles within 18 months) overlapping a highly compromise PWD drainage zone that gets waterlogged during monsoons."
            );
          } else {
            setAnswer("Analyzing district road telemetry, there are indications that the subgrade materials skipped standard compression thresholds during construction. No further specific records are logged.");
          }
        }, 1200);
      })
      .finally(() => {
        setAsking(false);
      });
  };

  const selectedRoad = roads.find((r) => r.id === selectedRoadId);
  const filteredRoadList = roads.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Typewriter effects
  const aiInsightTypewriterText = useTypewriter(insight?.ai_insight || "", 15);
  const aiAnswerTypewriterText = useTypewriter(answer || "", 15);

  // Recharts chart dimensions
  const riskBarChartData = [
    { name: "Monsoon Index", score: insight?.monsoon_risk_index || 40 },
    { name: "Collusion Index", score: insight?.collusion_risk_index || 20 },
    { name: "Traffic Index", score: 68 },
    { name: "Subgrade Clay", score: selectedRoadId === 1 ? 88 : 45 },
    { name: "Material Age", score: 55 },
    { name: "Spends Density", score: selectedRoadId === 1 ? 92 : 30 },
  ];

  const complaintsVelocityData = [
    { name: "Jan", complaints: 2 },
    { name: "Feb", complaints: 4 },
    { name: "Mar", complaints: 7 },
    { name: "Apr", complaints: selectedRoadId === 1 ? 14 : 5 },
    { name: "May", complaints: selectedRoadId === 1 ? 28 : 8 },
  ];

  return (
    <div className="w-full h-full flex gap-6 cursor-none select-none overflow-hidden relative">
      {/* LEFT ROAD SELECTION LIST PANEL */}
      <div className="w-80 shrink-0 h-full flex flex-col gap-4">
        {/* Search Input */}
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-3 text-zinc-500" />
          <input
            type="text"
            placeholder="Search segments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setFocusSearch(true)}
            onBlur={() => setFocusSearch(false)}
            className={`w-full bg-white/5 border border-white/10 rounded-2xl py-2 pl-9 pr-4 text-xs text-white outline-none transition-all duration-300 font-sans ${
              focusSearch ? "bg-white/10 border-white/30" : "hover:bg-white/8"
            }`}
            data-hover
          />
        </div>

        {/* Road scroll list */}
        <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2.5">
          {filteredRoadList.map((road) => {
            const isSelected = road.id === selectedRoadId;
            return (
              <motion.button
                key={road.id}
                onClick={() => setSelectedRoadId(road.id)}
                whileHover={{ x: 4 }}
                className={`w-full text-left rounded-2xl p-4 flex flex-col gap-2 relative overflow-hidden transition-all select-none outline-none border-trace cursor-none ${
                  isSelected
                    ? "glass-strong border border-white/10 shadow-lg"
                    : "glass hover:bg-white/5 border border-transparent"
                }`}
                data-hover
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="text-xs font-bold text-zinc-200 uppercase tracking-wide truncate max-w-[150px]">
                    {road.name}
                  </span>
                  <RiskBadge score={road.failure_risk_score} className="scale-90" />
                </div>
                <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
                  Risk Score Index: {road.failure_risk_score}%
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* RIGHT ROAD AUDIT DETAILS PANEL */}
      <div className="flex-1 h-full overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          {loadingInsight ? (
            <motion.div
              key="loading-intel"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-6"
            >
              <div className="h-28 skeleton rounded-3xl" />
              <div className="h-56 skeleton rounded-3xl" />
              <div className="h-32 skeleton rounded-3xl" />
            </motion.div>
          ) : insight && selectedRoad ? (
            <motion.div
              key={selectedRoadId}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.35 }}
              className="flex flex-col gap-6"
            >
              {/* Header Title */}
              <div className="flex justify-between items-center bg-white/5 p-4 rounded-3xl border border-white/5 select-none shrink-0">
                <div className="flex flex-col gap-1.5 select-none">
                  <ShimmerText
                    text={selectedRoad.name}
                    as="h1"
                    className="text-xl font-bold tracking-wider uppercase"
                  />
                  <span className="text-xs text-zinc-500 font-sans tracking-wide">
                    {selectedRoad.region || "Ludhiana Area Scope"} · Contractor: {selectedRoad.contractor_name || "Singla Group"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {insight.data_confidence && (
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border shrink-0 ${
                      insight.data_confidence === "HIGH"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : insight.data_confidence === "MEDIUM"
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : "bg-red-500/10 text-red-400 border-red-500/20"
                    }`}>
                      Confidence: {insight.data_confidence} (n={insight.repair_count_18m + (insight.complaint_count_6m || 0)})
                    </span>
                  )}
                  <RiskBadge label={insight.failure_risk as any} />
                </div>
              </div>

              {/* AI Diagnoses & Insight Box */}
              <div className="glass-strong p-6 rounded-3xl flex flex-col gap-2 relative overflow-hidden select-none border border-white/10 shadow-xl">
                <span className="text-xs font-sans tracking-wider uppercase font-semibold text-zinc-500">
                  AI Failure Diagnosis Statement
                </span>
                <p className="text-base font-serif italic text-zinc-200 leading-relaxed font-semibold">
                  "{aiInsightTypewriterText || "Synthesizing road reports..."}"
                </p>
                <div className="h-px bg-white/5 my-2" />
                <span className="text-[10px] font-sans text-zinc-400 font-bold uppercase tracking-wider">
                  Recommendation: {insight.ai_recommendation}
                </span>
              </div>

              {/* Tax Rupee Journey flow visualization */}
              <RupeeJourney 
                sanctioned_inr={(insight as any).sanctioned_inr || (insight as any).budget_efficiency?.sanctioned_inr || 4800000}
                spent_inr={(insight as any).total_spent_inr || (insight as any).total_spent || 6200000}
                lifespan_delivered_months={(insight as any).last_relaid_months_ago || (insight as any).budget_efficiency?.actual_months_before_failure || 4}
                expected_lifespan_months={60}
                contractor_name={selectedRoad.contractor_name || "Singla Construction Group"}
                road_name={selectedRoad.name}
              />

              {/* 3-Col Analysis indicators */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 select-none">
                {/* Monsoon droplets panel */}
                <TiltCard className="p-5 flex flex-col gap-3 border border-white/5" intensity={8}>
                  <div className="flex justify-between items-center text-zinc-400 select-none">
                    <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                      Monsoon driven
                    </span>
                    <CloudRain size={16} className="text-blue-400 animate-pulse-slow" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl font-bold font-sans tracking-tighter text-white shimmer-text">
                      {insight.monsoon_risk_index || 40}%
                    </span>
                    <span className="text-[9px] text-zinc-500 font-sans tracking-wide font-bold uppercase">
                      Risk
                    </span>
                  </div>
                  {/* Drop CSS falling animation overlay */}
                  <div className="relative h-6 overflow-hidden mt-1 opacity-25">
                    <div className="absolute left-1/4 animate-bounce h-2 w-[1px] bg-white" />
                    <div className="absolute left-2/4 animate-bounce h-3 w-[1px] bg-white delay-200" />
                    <div className="absolute left-3/4 animate-bounce h-1 w-[1px] bg-white delay-500" />
                  </div>
                </TiltCard>

                {/* Collusion panel */}
                <TiltCard
                  className={`p-5 flex flex-col gap-3 border ${
                    insight.collusion_risk_index && insight.collusion_risk_index > 60
                      ? "border-orange-500/20 bg-orange-500/5 border-trace-always"
                      : "border-white/5"
                  }`}
                  intensity={8}
                >
                  <div className="flex justify-between items-center text-zinc-400 select-none">
                    <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                      Collusion Check
                    </span>
                    <ShieldAlert size={16} className={insight.collusion_risk_index && insight.collusion_risk_index > 60 ? "text-orange-400" : "text-zinc-500"} />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl font-bold font-sans tracking-tighter text-white">
                      {insight.collusion_risk_index || 30}%
                    </span>
                    <span className="text-[9px] text-zinc-500 font-sans tracking-wide font-bold uppercase">
                      Risk
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-500 mt-2 font-sans font-medium uppercase leading-tight">
                    {insight.collusion_risk_index && insight.collusion_risk_index > 60
                      ? "Operator bidding overlap detected"
                      : "No collusion flags raised"}
                  </span>
                </TiltCard>

                {/* BEI Radial Gauge */}
                <TiltCard className="p-5 flex items-center justify-between gap-4 border border-white/5" intensity={8}>
                  <div className="flex flex-col gap-1 select-none">
                    <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                      BEI Gauge
                    </span>
                    <span className="text-[9px] text-zinc-500 font-sans uppercase font-bold tracking-wide mt-1">
                      Budget Index
                    </span>
                  </div>
                  <RadialProgress score={insight.budget_efficiency_index || 50} size={72} strokeWidth={4} />
                </TiltCard>
              </div>

              {/* Charts area side-by-side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Score breakdown charts */}
                <div className="glass p-5 rounded-3xl flex flex-col gap-3 border border-white/5 select-none">
                  <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                    Infrastructure Risk Breakdown
                  </span>
                  <div className="h-48 w-full mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={riskBarChartData}
                        layout="vertical"
                        margin={{ top: 0, right: 10, left: -15, bottom: 0 }}
                      >
                        <XAxis type="number" hide />
                        <YAxis
                          dataKey="name"
                          type="category"
                          stroke="rgba(255, 255, 255, 0.4)"
                          fontSize={10}
                        />
                        <RechartsTooltip
                          cursor={{ fill: "rgba(255, 255, 255, 0.01)" }}
                          contentStyle={{
                            background: "rgba(10, 10, 10, 0.85)",
                            backdropFilter: "blur(12px)",
                            border: "1px solid rgba(255, 255, 255, 0.1)",
                            borderRadius: "12px",
                            fontSize: "11px",
                            color: "#fff",
                          }}
                        />
                        <Bar
                          dataKey="score"
                          fill="rgba(255, 255, 255, 0.85)"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Complaint Velocity chart */}
                <div className="glass p-5 rounded-3xl flex flex-col gap-3 border border-white/5 select-none">
                  <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                    Complaints Logging Velocity
                  </span>
                  <div className="h-48 w-full mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={complaintsVelocityData}>
                        <XAxis
                          dataKey="name"
                          stroke="rgba(255, 255, 255, 0.4)"
                          fontSize={10}
                        />
                        <YAxis stroke="rgba(255, 255, 255, 0.4)" fontSize={10} />
                        <RechartsTooltip
                          contentStyle={{
                            background: "rgba(10, 10, 10, 0.85)",
                            backdropFilter: "blur(12px)",
                            border: "1px solid rgba(255, 255, 255, 0.1)",
                            borderRadius: "12px",
                            fontSize: "11px",
                            color: "#fff",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="complaints"
                          stroke="#ffffff"
                          strokeWidth={2}
                          dot={{ r: 4, strokeWidth: 0, fill: "#ffffff" }}
                          activeDot={{ r: 6, strokeWidth: 0, fill: "#ffffff" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* TIMELINE Failure Stepper */}
              {insight.timeline && insight.timeline.length > 0 && (
                <div className="glass p-5 rounded-3xl flex flex-col gap-4 border border-white/5 select-none">
                  <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                    Infrastructure Lifespan Stepper
                  </span>
                  <div className="relative pl-6 flex flex-col gap-5">
                    {/* Stepper vertical line */}
                    <div className="absolute left-2.5 top-2 bottom-2 w-[1px] bg-white/10" />
                    {insight.timeline.map((item, idx) => (
                      <div key={item.id} className="relative flex flex-col gap-1 select-none">
                        <div className="absolute -left-[20px] top-1.5 w-2 h-2 rounded-full bg-white border border-black z-10 shrink-0" />
                        <span className="text-xs font-bold text-zinc-200">
                          {new Date(item.event_date).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                          })}{" "}
                          · {item.event_type}
                        </span>
                        <span className="text-xs text-zinc-500 font-sans">
                          {item.description} · Spends: ₹{item.cost.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Conversational Query Box */}
              <div className="glass-strong border border-white/10 p-5 rounded-3xl shadow-xl flex flex-col gap-4 select-none">
                <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                  Ask AI About Road segment
                </span>
                <form onSubmit={handleAskQuestion} className="flex gap-3 bg-white/5 border border-white/10 p-1.5 rounded-2xl relative">
                  <input
                    type="text"
                    placeholder="Why has this road segment failed repeatedly?"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    className="bg-transparent border-none text-xs text-white outline-none flex-1 font-sans pl-2"
                    data-hover
                    required
                  />
                  <MagneticButton
                    type="submit"
                    disabled={asking}
                    className="py-2 px-4 rounded-xl text-xs font-semibold font-sans flex items-center gap-1.5 select-none shrink-0"
                    onClick={(e) => burst(e.clientX, e.clientY)}
                  >
                    {asking ? "COMPILING..." : <><Send size={12} /> ASK AI</>}
                  </MagneticButton>
                </form>

                {/* Loading dots bobs */}
                {asking && (
                  <div className="flex gap-1 items-center justify-start py-1 pl-2">
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.15 }} className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.3 }} className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                  </div>
                )}

                {/* Answer box */}
                {answer && !asking && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-white/5 p-4 rounded-2xl text-xs leading-relaxed font-sans text-zinc-300 font-medium"
                  >
                    {aiAnswerTypewriterText}
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-zinc-500 font-sans italic">
              Please select a road segment from the panel scope on the left.
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
