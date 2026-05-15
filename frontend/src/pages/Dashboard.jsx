import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "../components/Header";
import AgentGrid from "../components/AgentGrid";
import AgentProfile from "../components/AgentProfile";
import AgentCreator from "../components/AgentCreator";
import CouncilChat from "../components/CouncilChat";
import { listAgents } from "../lib/api";
import { Toaster } from "sonner";

export default function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const data = await listAgents();
      setAgents(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { refresh(); }, []);

  return (
    <div className="App grain min-h-screen relative">
      <Toaster theme="dark" position="top-right" richColors />
      <Header onQuickCommand={() => document.getElementById("council-anchor")?.scrollIntoView({ behavior: "smooth" })} />

      <main className="relative z-[2] max-w-[1600px] mx-auto px-6 lg:px-10 py-10">
        {/* HERO */}
        <section className="mb-10 flex items-end justify-between gap-6 flex-wrap">
          <div className="max-w-3xl">
            <div className="eyebrow">Operations · Live</div>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mt-2 leading-[1.05]">
              Your council of <span className="text-nexus-green">AI super agents</span>,<br/>
              one command surface.
            </h1>
            <p className="text-slate-400 mt-4 text-base max-w-2xl leading-relaxed">
              Design new agents, regenerate their company headshots, and convene a
              four-voice advisory council whenever a decision is non-obvious.
            </p>
          </div>
          <div className="panel-steel px-5 py-4 flex items-center gap-6 text-sm">
            <div>
              <div className="eyebrow">Active agents</div>
              <div className="font-heading text-2xl text-white mt-0.5 mono">{agents.length}</div>
            </div>
            <div className="divider-vert self-stretch w-px" />
            <div>
              <div className="eyebrow">Online</div>
              <div className="font-heading text-2xl text-nexus-green mt-0.5 mono">
                {agents.filter(a => a.status === "online").length}
              </div>
            </div>
            <div className="divider-vert self-stretch w-px" />
            <div>
              <div className="eyebrow">Risk: medium+</div>
              <div className="font-heading text-2xl text-amber-400 mt-0.5 mono">
                {agents.filter(a => a.risk_level !== "low").length}
              </div>
            </div>
          </div>
        </section>

        {/* AGENT GRID */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="eyebrow">Roster</div>
              <h2 className="font-heading text-2xl text-slate-100 mt-1">Agent grid</h2>
            </div>
            <div className="mono text-[11px] uppercase tracking-widest text-slate-500">
              Click a card to expand the profile
            </div>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="panel p-5 animate-pulse h-[220px]" />
              ))}
            </div>
          ) : (
            <AgentGrid agents={agents} onOpen={setSelected} />
          )}
        </section>

        {/* CREATOR */}
        <section className="mb-12">
          <AgentCreator onCreated={(a) => { setAgents(prev => [...prev, a]); setSelected(a); }} />
        </section>

        {/* GLOBAL COUNCIL */}
        <section id="council-anchor" className="mb-16">
          <div className="mb-5">
            <div className="eyebrow">Decision council</div>
            <h2 className="font-heading text-2xl text-slate-100 mt-1">Convene four voices</h2>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl">
              Use this when a decision has multiple credible paths and you want explicit
              tradeoff surfacing — not implementation help.
            </p>
          </div>
          <div className="panel p-5">
            <CouncilChat />
          </div>
        </section>

        <footer className="border-t border-[#1B1F27] pt-6 pb-4 flex items-center justify-between text-xs text-slate-500">
          <div className="mono uppercase tracking-widest">JB³Ai · Nexus v1</div>
          <div>Four-voice council · Architect · Skeptic · Pragmatist · Critic</div>
        </footer>
      </main>

      <AnimatePresence>
        {selected && (
          <AgentProfile
            agent={selected}
            onClose={() => setSelected(null)}
            onUpdated={(u) => {
              setAgents(prev => prev.map(a => a.id === u.id ? u : a));
              setSelected(u);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
