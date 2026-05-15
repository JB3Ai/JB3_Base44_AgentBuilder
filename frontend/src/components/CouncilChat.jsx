import { useState } from "react";
import { motion } from "framer-motion";
import { Send, Users, Loader2 } from "lucide-react";
import { councilChat } from "../lib/api";
import { toast } from "sonner";

const VOICE_META = {
  architect:  { label: "Architect",  tone: "Correctness & long-term",  dot: "voice-dot-architect",  cls: "voice-architect"  },
  skeptic:    { label: "Skeptic",    tone: "Premise challenge",        dot: "voice-dot-skeptic",    cls: "voice-skeptic"    },
  pragmatist: { label: "Pragmatist", tone: "Shipping & user impact",   dot: "voice-dot-pragmatist", cls: "voice-pragmatist" },
  critic:     { label: "Critic",     tone: "Edge cases & failure modes", dot: "voice-dot-critic",  cls: "voice-critic"     },
};

const VOICE_ORDER = ["architect", "skeptic", "pragmatist", "critic"];

const VoiceCard = ({ voiceKey, reply, loading }) => {
  const meta = VOICE_META[voiceKey];
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
      className="panel p-4 min-h-[180px] flex flex-col"
      data-testid={`council-voice-${voiceKey}`}
    >
      <div className="flex items-center gap-2">
        <span className={`status-dot ${meta.dot}`} />
        <span className={`mono text-[11px] uppercase tracking-widest ${meta.cls}`}>{meta.label}</span>
        <span className="text-[11px] text-slate-500 ml-auto">{meta.tone}</span>
      </div>
      <div className="mt-3 text-[13px] leading-relaxed text-slate-200 whitespace-pre-wrap flex-1">
        {loading ? (
          <div className="flex items-center gap-2 text-slate-500"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking…</div>
        ) : reply ? reply.text : <span className="text-slate-500">No response yet.</span>}
      </div>
      {reply && (
        <div className="mt-3 mono text-[10px] uppercase tracking-widest text-slate-600">
          {reply.provider} · {reply.model}
        </div>
      )}
    </motion.div>
  );
};

export const CouncilChat = ({ agentId, agentName, agentRole, inline = false, scope = "global" }) => {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [latest, setLatest] = useState(null);

  const submit = async () => {
    if (!question.trim()) { toast.warning("Enter a question first"); return; }
    setLoading(true); setLatest(null);
    try {
      const ctx = agentName ? `Decision is about agent "${agentName}" (${agentRole}).` : "";
      const resp = await councilChat(question, ctx, agentId);
      setLatest(resp);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Council failed");
    } finally { setLoading(false); }
  };

  return (
    <div data-testid={`council-chat-panel-${scope}`}>
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-4 h-4 text-nexus-green" />
        <div className="eyebrow">Council of four</div>
        <span className="text-[11px] text-slate-500 ml-1">Architect · Skeptic · Pragmatist · Critic</span>
      </div>

      <div className="panel-steel p-4 mb-4">
        <label className="eyebrow block mb-2">Pose the decision</label>
        <div className="flex flex-col md:flex-row gap-2">
          <textarea
            data-testid={`council-question-input-${scope}`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={inline ? 2 : 3}
            placeholder={agentName
              ? `e.g. Should ${agentName} report to Adam daily or weekly?`
              : "e.g. Should our new sales agent prioritise enterprise or SMB?"}
            className="input-dark flex-1 px-3 py-2 text-sm"
          />
          <button
            data-testid={`council-send-btn-${scope}`}
            onClick={submit}
            disabled={loading}
            className="cta-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm self-start md:self-stretch md:w-44 disabled:opacity-60"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Convening…</> : <><Send className="w-4 h-4" /> Convene council</>}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {VOICE_ORDER.map((v) => (
          <VoiceCard
            key={v}
            voiceKey={v}
            loading={loading}
            reply={latest ? latest.replies.find(r => r.voice === v) : null}
          />
        ))}
      </div>
    </div>
  );
};

export default CouncilChat;
