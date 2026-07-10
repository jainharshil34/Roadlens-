"use client";

import React from "react";
import { motion } from "framer-motion";
import { DollarSign, ArrowDown, ShieldAlert, Award } from "lucide-react";

interface RupeeJourneyProps {
  sanctioned_inr: number;
  spent_inr: number;
  lifespan_delivered_months: number;
  expected_lifespan_months: number;
  contractor_name: string;
  road_name: string;
}

export default function RupeeJourney({
  sanctioned_inr,
  spent_inr,
  lifespan_delivered_months,
  expected_lifespan_months,
  contractor_name,
  road_name,
}: RupeeJourneyProps) {
  const overspendRatio = spent_inr / Math.max(1, sanctioned_inr);
  const isOverspent = overspendRatio > 1.1;
  const overspendPercent = Math.round((overspendRatio - 1) * 100);

  const lifespanRatio = Math.min(1, lifespan_delivered_months / Math.max(1, expected_lifespan_months));
  const pct = Math.round(lifespanRatio * 100);

  const valueDelivered = Math.round(spent_inr * lifespanRatio);
  const valueLost = Math.round(spent_inr * (1 - lifespanRatio));

  const leftWeight = Math.max(15, Math.min(85, pct));
  const rightWeight = 100 - leftWeight;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const isLeftRed = pct < 50;

  // Stagger configurations
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.35,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="glass-strong border border-white/10 rounded-3xl p-6 flex flex-col gap-6 relative select-none w-full shadow-2xl items-center font-sans"
    >
      <div className="w-full flex flex-col gap-1 text-left select-none self-start">
        <span className="text-[10px] font-sans font-bold tracking-widest text-zinc-500 uppercase">
          Financial Flow Audit
        </span>
        <span className="text-sm font-bold text-zinc-200 uppercase tracking-wider font-sans">
          YOUR TAX RUPEE JOURNEY
        </span>
        <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
          Interactive tracing of budget allocation vs structural lifespan for **{road_name}**.
        </span>
      </div>

      <div className="flex flex-col items-center w-full max-w-lg mt-2 relative">
        {/* Node 1: ₹1 Tax Rupee Enters */}
        <motion.div
          variants={itemVariants}
          className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl shadow-[0_0_15px_rgba(16,185,129,0.2)] animate-pulse-slow relative z-10"
        >
          ₹
        </motion.div>

        {/* Connection Arrow 1 */}
        <motion.div variants={itemVariants} className="my-2 text-zinc-600 relative z-0 flex flex-col items-center">
          <ArrowDown size={18} className="animate-bounce" />
        </motion.div>

        {/* Node 2: Sanctioned Budget */}
        <motion.div
          variants={itemVariants}
          className="glass border border-white/15 px-5 py-3 rounded-2xl flex flex-col items-center shadow-lg relative z-10"
        >
          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Sanctioned Budget</span>
          <span className="text-base font-bold text-white tracking-wide mt-0.5">{formatCurrency(sanctioned_inr)}</span>
        </motion.div>

        {/* Connection Arrow 2 */}
        <motion.div variants={itemVariants} className="my-2 text-zinc-600 relative z-0 flex flex-col items-center">
          <ArrowDown size={18} />
        </motion.div>

        {/* Node 3: Contractor Box */}
        <motion.div
          variants={itemVariants}
          className={`glass border px-5 py-3.5 rounded-2xl flex flex-col items-center shadow-lg relative z-10 w-full max-w-sm transition-all duration-300 ${
            isOverspent 
              ? "border-red-500/40 bg-red-500/5 shadow-[0_0_20px_rgba(239,68,68,0.15)]" 
              : "border-white/15"
          }`}
        >
          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Responsible Operator</span>
          <span className="text-sm font-bold text-zinc-200 uppercase mt-0.5 tracking-wide">{contractor_name}</span>
          
          {isOverspent && (
            <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold tracking-wider bg-red-500/10 text-red-400 border border-red-500/20 uppercase animate-pulse-slow">
              <ShieldAlert size={10} /> OVERSPEND DETECTED (+{overspendPercent}%)
            </span>
          )}
        </motion.div>

        {/* Connection Splitting Path */}
        <motion.div variants={itemVariants} className="w-full flex flex-col items-center mt-2 relative z-0">
          <svg className="w-full h-16" viewBox="0 0 100 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Left Branch */}
            <motion.path
              d="M 50 0 C 50 15, 25 15, 25 40"
              stroke={isLeftRed ? "rgba(239,68,68,0.4)" : "rgba(16,185,129,0.4)"}
              strokeWidth={Math.max(1, leftWeight / 15)}
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 1.2, duration: 0.8 }}
            />
            {/* Right Branch */}
            <motion.path
              d="M 50 0 C 50 15, 75 15, 75 40"
              stroke="rgba(239,68,68,0.5)"
              strokeWidth={Math.max(1, rightWeight / 15)}
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 1.2, duration: 0.8 }}
            />
          </svg>
        </motion.div>

        {/* Nodes 4 & 5: Splitting Columns */}
        <div className="w-full grid grid-cols-2 gap-4 mt-1 select-none relative z-10">
          {/* Left Path: Lifespan Delivered */}
          <motion.div
            variants={itemVariants}
            className={`glass border rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 shadow-md ${
              isLeftRed ? "border-red-500/20 bg-red-500/2" : "border-emerald-500/20 bg-emerald-500/2"
            }`}
          >
            <div className="flex flex-col gap-1">
              <span className={`text-[9px] font-bold uppercase tracking-widest ${isLeftRed ? "text-red-400" : "text-emerald-400"}`}>
                Value Delivered
              </span>
              <span className="text-sm font-bold text-zinc-100">{formatCurrency(valueDelivered)}</span>
            </div>
            <div className="text-[10px] text-zinc-500 mt-2 font-sans font-medium uppercase leading-relaxed">
              Road lifespan delivered: **{lifespan_delivered_months}** months (expected: {expected_lifespan_months} mo)
            </div>
          </motion.div>

          {/* Right Path: Value Lost */}
          <motion.div
            variants={itemVariants}
            className="glass border border-red-500/30 bg-red-500/5 rounded-2xl p-4 flex flex-col justify-between shadow-md"
          >
            <div className="flex flex-col gap-1">
              <span className="text-[9px] text-red-400 font-bold uppercase tracking-widest">
                Value Lost (Failure)
              </span>
              <span className="text-sm font-bold text-red-300">{formatCurrency(valueLost)}</span>
            </div>
            <div className="text-[10px] text-zinc-500 mt-2 font-sans font-medium uppercase leading-relaxed">
              Tax capital wasted on early deterioration and patch works.
            </div>
          </motion.div>
        </div>

        {/* Connection Arrow 3 */}
        <motion.div variants={itemVariants} className="my-3 text-zinc-700 relative z-0 flex flex-col items-center">
          <ArrowDown size={16} />
        </motion.div>

        {/* Node 6: Final Outcome Summary */}
        <motion.div
          variants={itemVariants}
          className="w-full glass-strong border border-white/10 rounded-2xl p-4 mt-1 flex items-center justify-center gap-3 shadow-lg relative z-10"
        >
          {pct >= 80 ? (
            <Award size={20} className="text-emerald-400 animate-pulse-slow" />
          ) : (
            <ShieldAlert size={20} className="text-red-400 animate-pulse-slow" />
          )}
          <span className="text-sm font-bold text-white tracking-wide">
            You got <span className={pct >= 80 ? "text-emerald-400" : pct >= 50 ? "text-amber-400" : "text-red-400"}>{pct}%</span> of the road life you paid for.
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}
