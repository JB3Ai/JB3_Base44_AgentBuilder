import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Download, RefreshCcw, Save } from "lucide-react";
import { generateHeadshot, updateAgent } from "../lib/api";
import { toast } from "sonner";
import CouncilChat from "./CouncilChat";

const Field = ({ label, value, onChange, multiline, testid }) => (
  <div>
    <div className="eyebrow mb-1.5">{label}</div>
    {multiline ? (
      <textarea
        data-testid={testid}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="input-dark w-full px-3 py-2 text-sm leading-relaxed"
      />
    ) : (
      <input
        data-testid={testid}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="input-dark w-full px-3 py-2 text-sm"
      />
    )}
  </div>
);

const ListField = ({ label, items, onChange, testid }) => (
  <div>
    <div className="eyebrow mb-1.5">{label}</div>
    <textarea
      data-testid={testid}
      value={(items || []).join("\n")}
      onChange={(e) => onChange(e.target.value.split("\n").map(s => s.trim()).filter(Boolean))}
      rows={4}
      placeholder="One per line"
      className="input-dark w-full px-3 py-2 text-sm leading-relaxed font-mono"
    />
  </div>
);

export const AgentProfile = ({ agent, onClose, onUpdated }) => {
  const [local, setLocal] = useState(agent);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const patch = (key, value) => setLocal(prev => ({ ...prev, [key]: value }));

  const handleRegenerate = async () => {
    setGenerating(true);
    try {
      const updated = await generateHeadshot(local.id);
      setLocal(updated);
      onUpdated && onUpdated(updated);
      toast.success("New headshot generated");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Headshot generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        name: local.name, role: local.role, status: local.status,
        current_task: local.current_task, risk_level: local.risk_level,
        last_activity: local.last_activity, personality: local.personality,
        skills: local.skills, operating_principles: local.operating_principles,
        age: local.age ? Number(local.age) : null, gender: local.gender,
        dress_code: local.dress_code, automation: local.automation, memory: local.memory,
      };
      const updated = await updateAgent(local.id, payload);
      setLocal(updated);
      onUpdated && onUpdated(updated);
      toast.success("Profile saved");
    } catch (e) {
      toast.error("Save failed");
    } finally { setSaving(false); }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-[#06080C]/80 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
        data-testid="agent-profile-overlay"
      >
        <motion.div
          layoutId={`agent-card-${agent.id}`}
          onClick={(e) => e.stopPropagation()}
          className="relative mx-auto my-8 max-w-[1280px] panel p-0 overflow-hidden"
        >
          <button
            data-testid="close-profile-btn"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-9 h-9 rounded-md bg-[#15171C] border border-[#2A2F3A] hover:border-nexus-green flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr]">
            {/* Hero column */}
            <div className="panel-steel rounded-none lg:rounded-r-none p-6 lg:p-8 border-0 lg:border-r border-[#2F3F54]">
              <motion.div layoutId={`agent-avatar-${agent.id}`} className="relative">
                <img
                  src={local.avatar_url}
                  alt={local.name}
                  className="w-full aspect-square object-cover rounded-lg border border-[#2F3F54] bg-[#0B0C10]"
                  data-testid="profile-headshot-img"
                />
                <div className="absolute top-3 left-3 mono text-[10px] tracking-widest uppercase bg-[#0B0C10]/70 backdrop-blur px-2 py-1 rounded border border-[#2F3F54]">
                  Company headshot
                </div>
              </motion.div>

              <div className="mt-5 flex items-center gap-2">
                <button
                  data-testid="regenerate-headshot-btn"
                  onClick={handleRegenerate}
                  disabled={generating}
                  className="cta-primary flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm disabled:opacity-60 disabled:cursor-wait"
                >
                  {generating ? (
                    <><RefreshCcw className="w-4 h-4 animate-spin" /> Generating…</>
                  ) : (
                    <><Sparkles className="w-4 h-4" /> Regenerate headshot</>
                  )}
                </button>
                {local.headshot_b64 && (
                  <a
                    data-testid="download-headshot-link"
                    href={local.headshot_b64}
                    download={`${local.name}-headshot.png`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#2F3F54] hover:border-nexus-green transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                )}
              </div>

              <div className="mt-6">
                <h2 className="font-heading text-3xl font-bold tracking-tight text-white">
                  {local.name}
                </h2>
                <div className="eyebrow mt-1">{local.role}</div>
                <p className="text-slate-300 text-sm mt-3 leading-relaxed">{local.personality}</p>
              </div>
            </div>

            {/* Details column */}
            <div className="p-6 lg:p-8 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="eyebrow">Agent profile</div>
                  <h3 className="font-heading text-xl text-slate-100 mt-1">Identity, skills & operating system</h3>
                </div>
                <button
                  data-testid="save-profile-btn"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm border border-nexus-green/40 text-nexus-green hover:bg-nexus-green/10 transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save changes"}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field testid="profile-name-input" label="Name" value={local.name} onChange={(v) => patch("name", v)} />
                <Field testid="profile-role-input" label="Role" value={local.role} onChange={(v) => patch("role", v)} />
                <Field testid="profile-age-input" label="Age" value={local.age || ""} onChange={(v) => patch("age", v)} />
                <Field testid="profile-gender-input" label="Gender" value={local.gender} onChange={(v) => patch("gender", v)} />
                <Field testid="profile-dress-input" label="Dress code" value={local.dress_code} onChange={(v) => patch("dress_code", v)} />
                <Field testid="profile-activity-input" label="Last activity" value={local.last_activity} onChange={(v) => patch("last_activity", v)} />
              </div>

              <Field testid="profile-task-input" label="Current task" value={local.current_task} onChange={(v) => patch("current_task", v)} />
              <Field testid="profile-personality-input" label="Personality" value={local.personality} onChange={(v) => patch("personality", v)} multiline />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ListField testid="profile-skills-input" label="Skills" items={local.skills} onChange={(v) => patch("skills", v)} />
                <ListField testid="profile-principles-input" label="Operating principles" items={local.operating_principles} onChange={(v) => patch("operating_principles", v)} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field testid="profile-automation-input" label="Automation" value={local.automation} onChange={(v) => patch("automation", v)} multiline />
                <Field testid="profile-memory-input" label="Memory" value={local.memory} onChange={(v) => patch("memory", v)} multiline />
              </div>

              <div className="border-t border-[#1F242E] pt-6">
                <CouncilChat agentId={local.id} agentName={local.name} agentRole={local.role} scope="profile" />
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AgentProfile;
