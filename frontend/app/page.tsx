"use client";

import { Activity, Bot, CheckCircle2, Clock3, Database, Play, Search, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatEther, type Address, zeroAddress } from "viem";
import { useAccount, useChainId, useReadContract } from "wagmi";
import { useEffect, useMemo, useState } from "react";
import { NEWS_MARKET_AGENT_CONTRACT, OPERATOR_WALLET, RITUAL_ADDRESSES } from "@/lib/addresses";
import { newsMarketAgentAbi, ritualWalletAbi } from "@/lib/abi";
import { DEFAULT_AGENT_PROMPT, DEFAULT_MODEL } from "@/lib/agentPrompt";
import { ritualChain } from "@/lib/chain";

const emptyRef = { platform: "", path: "", keyRef: "" };

export default function Page() {
  // Read-only UI state (derived from contract polling)
  const [displayStatus, setDisplayStatus] = useState<string>("IDLE");
  const [result, setResult] = useState<string | null>(null);
  const [parsedMarkets, setParsedMarkets] = useState<any[]>([]);
  const [topSignal, setTopSignal] = useState<any>(null);

  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const isRitualChain = chainId === ritualChain.id || !isConnected;

  const contractReady = NEWS_MARKET_AGENT_CONTRACT !== zeroAddress;

  // Poll latest run ID from contract
  const { data: latestRunId } = useReadContract({
    address: NEWS_MARKET_AGENT_CONTRACT,
    abi: newsMarketAgentAbi,
    functionName: "latestRunId",
    query: { enabled: contractReady, refetchInterval: 5000 }
  });

  // Poll current run details using latestRunId
  const { data: currentRun } = useReadContract({
    address: NEWS_MARKET_AGENT_CONTRACT,
    abi: newsMarketAgentAbi,
    functionName: "getRun",
    args: latestRunId ? [latestRunId] : undefined,
    query: { enabled: contractReady && latestRunId !== undefined, refetchInterval: 5000 }
  });

  // Operator wallet info (read-only, no user wallet needed)
  const { data: operatorBalance } = useReadContract({
    address: RITUAL_ADDRESSES.RITUAL_WALLET,
    abi: ritualWalletAbi,
    functionName: "balanceOf",
    args: [OPERATOR_WALLET],
    query: { enabled: contractReady, refetchInterval: 30000 }
  });

  // Update display status based on run state
  useEffect(() => {
    if (!currentRun) {
      setDisplayStatus("IDLE");
      setResult(null);
      setParsedMarkets([]);
      setTopSignal(null);
      return;
    }

    const [requester, jobId, submittedBlock, delivered, success, errorMsg, textResponse] = currentRun;

    if (delivered) {
      setDisplayStatus(success ? "SETTLED" : "FAILED");
      setResult(textResponse);
      
      // Parse the JSON response to extract markets and signals
      if (success && textResponse) {
        try {
          const parsed = JSON.parse(textResponse);
          setParsedMarkets(parsed.markets || []);
          setTopSignal(parsed.top_signal || null);
        } catch (e) {
          console.error("Failed to parse agent response:", e);
          setParsedMarkets([]);
          setTopSignal(null);
        }
      }
    } else {
      setDisplayStatus("EXECUTOR_PROCESSING");
      setResult(null);
      setParsedMarkets([]);
      setTopSignal(null);
    }
  }, [currentRun]);

  // Display is read-only: poll and display contract state
  // Backend scheduler handles all agent execution
  const displayRunId = latestRunId?.toString() ?? "0";
  const displayJobId = currentRun ? currentRun[1] : null;
  const isRunDelivered = currentRun ? currentRun[3] : false;
  const runSuccess = currentRun ? currentRun[4] : false;
  const runError = currentRun ? currentRun[5] : "";

  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-5 py-8 lg:px-8">
      <header className="grid gap-5 border-b border-gray-800 pb-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm text-ritual-pink">
            <Bot className="h-4 w-4" />
            Sovereign Agent 0x080C
          </div>
          <h1 className="font-display text-4xl font-bold text-gray-100 sm:text-5xl">News Markets Agent</h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-gray-400">
            Autonomous Ritual workflow that reads live news, filters objective future events, and returns prediction market candidates with resolution rules.
          </p>
        </div>
        <div className="grid gap-3 rounded-xl border border-gray-800 bg-ritual-elevated p-5 shadow-card">
          <Metric icon={Wallet} label="Operator" value={short(OPERATOR_WALLET)} />
          <Metric icon={Database} label="Contract" value={contractReady ? short(NEWS_MARKET_AGENT_CONTRACT) : "not deployed"} />
          <Metric icon={Activity} label="Operator Balance" value={operatorBalance !== undefined ? `${Number(formatEther(operatorBalance)).toFixed(4)} RITUAL` : "loading"} />
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="rounded-xl border border-gray-800 bg-ritual-elevated p-5 shadow-card">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-400">Agent Prompt</label>
          <div className="min-h-[440px] w-full rounded-lg border border-gray-700 bg-ritual-surface p-4 font-mono text-sm leading-6 text-gray-300 overflow-y-auto">
            <p>{DEFAULT_AGENT_PROMPT}</p>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              className="h-11 flex-1 rounded-lg border border-gray-700 bg-black px-3 font-mono text-sm text-gray-300"
              value={DEFAULT_MODEL}
              disabled
              aria-label="Model (read-only)"
            />
            <div className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-600 px-4 font-semibold text-gray-400 bg-gray-900/50 cursor-not-allowed">
              <Play className="h-4 w-4" />
              Backend Executing
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-500">💡 Agent executes via backend scheduler every 5 minutes. Dashboard polls for updates.</p>
        </div>

        <aside className="grid content-start gap-4">
          <Panel title="Readiness" icon={Search}>
            <StatusLine ok={contractReady} label="Contract configured" />
            <StatusLine ok={true} label="Backend agent active" />
            <StatusLine ok={operatorBalance !== undefined && operatorBalance > 0n} label={operatorBalance !== undefined ? `Operator: ${Number(formatEther(operatorBalance)).toFixed(4)} RITUAL` : "Operator balance loading"} />
            <StatusLine ok={isRitualChain} label="Chain ID 1979" />
            <StatusLine ok={true} label="Read-only dashboard" />
          </Panel>

          <Panel title="Lifecycle" icon={Clock3}>
            <div className="grid gap-2">
              {["IDLE", "EXECUTOR_PROCESSING", "SETTLED", "FAILED"].map((state) => (
                <div key={state} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${state === displayStatus ? "border-ritual-pink text-ritual-pink" : "border-gray-800 text-gray-400"}`}>
                  <span>{state}</span>
                  {state === displayStatus ? <CheckCircle2 className="h-4 w-4" /> : null}
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Latest" icon={Database}>
            <Metric icon={Activity} label="Latest run" value={displayRunId} />
            <Metric icon={Activity} label="Job" value={displayJobId ? short(displayJobId as string) : "pending"} />
            <Metric icon={Activity} label="Delivered" value={isRunDelivered ? (runSuccess ? "✅ Success" : "❌ Failed") : "🔄 Processing"} />
          </Panel>

          {topSignal ? (
            <Panel title="🔥 Top Signal" icon={Bot}>
              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold text-ritual-green">{topSignal.asset}</span>
                  <span className={topSignal.direction === "bullish" ? "text-ritual-lime font-semibold" : "text-red-500 font-semibold"}>
                    {topSignal.direction.toUpperCase()}
                  </span>
                </div>
                <p className="text-sm text-gray-300">{topSignal.reason}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className={`px-2 py-1 rounded border ${topSignal.confidence === "high" ? "border-ritual-green text-ritual-green" : topSignal.confidence === "medium" ? "border-ritual-gold text-ritual-gold" : "border-gray-600 text-gray-400"}`}>
                    {topSignal.confidence.toUpperCase()}
                  </span>
                </div>
              </div>
            </Panel>
          ) : null}

          {parsedMarkets.length > 0 ? (
            <Panel title="📊 Prediction Markets" icon={Database}>
              <div className="space-y-3">
                {parsedMarkets.map((market, idx) => (
                  <MarketCard key={idx} market={market} />
                ))}
              </div>
            </Panel>
          ) : null}
          {result ? (
            <Panel title="Result" icon={Bot}>
              <p className="whitespace-pre-wrap text-sm leading-6 text-gray-300">{result}</p>
            </Panel>
          ) : null}
          {runError && isRunDelivered && !runSuccess ? (
            <Panel title="Error" icon={Bot}>
              <p className="text-sm leading-6 text-red-400">{runError}</p>
            </Panel>
          ) : null}
        </aside>
      </section>
    </main>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-800 bg-ritual-elevated p-5 shadow-card">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-300">
        <Icon className="h-4 w-4 text-ritual-green" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-sm text-gray-400">
        <Icon className="h-4 w-4 text-ritual-lime" />
        {label}
      </span>
      <span className="max-w-[190px] truncate font-mono text-xs text-gray-300">{value}</span>
    </div>
  );
}

function StatusLine({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-800 py-2 last:border-b-0">
      <span className="text-sm text-gray-400">{label}</span>
      <span className={ok ? "text-ritual-green" : "text-ritual-gold"}>{ok ? "ready" : "pending"}</span>
    </div>
  );
}

function short(value: string) {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function MarketCard({ market }: { market: any }) {
  const probability = market.probability ?? 50;
  const yesProb = probability;
  const noProb = 100 - probability;
  const confidence = market.confidence || "medium";
  const category = market.category || "crypto";

  return (
    <div className="rounded-lg border border-gray-700 bg-ritual-surface p-3 space-y-3 hover:border-ritual-green/50 transition-colors">
      <div>
        <h3 className="text-sm font-semibold text-gray-100 leading-5">{market.question}</h3>
        <p className="text-xs text-gray-500 mt-1">
          Deadline: <span className="text-gray-300 font-mono">{market.deadline}</span>
        </p>
      </div>

      {/* Probability Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1">
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-ritual-green to-ritual-lime transition-all"
                style={{ width: `${yesProb}%` }}
              />
            </div>
          </div>
          <span className="text-xs font-mono text-gray-400">{yesProb}%</span>
        </div>
      </div>

      {/* YES/NO Buttons */}
      <div className="flex gap-2">
        <button className="flex-1 py-2 px-3 rounded-lg bg-ritual-green/10 border border-ritual-green text-ritual-green hover:bg-ritual-green/20 font-semibold text-sm transition-colors">
          YES {yesProb}%
        </button>
        <button className="flex-1 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500 text-red-400 hover:bg-red-500/20 font-semibold text-sm transition-colors">
          NO {noProb}%
        </button>
      </div>

      {/* Metadata */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-700">
        <span className={`text-xs px-2 py-1 rounded border ${
          confidence === "high" ? "border-ritual-green text-ritual-green bg-ritual-green/5" :
          confidence === "medium" ? "border-ritual-gold text-ritual-gold bg-ritual-gold/5" :
          "border-gray-600 text-gray-400 bg-gray-700/20"
        }`}>
          {confidence.toUpperCase()}
        </span>
        <span className="text-xs text-gray-500 bg-gray-800/50 px-2 py-1 rounded">
          {category.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
