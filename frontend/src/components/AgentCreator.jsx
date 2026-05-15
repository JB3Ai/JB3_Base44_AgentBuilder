import { useState } from "react";
import { Wand2, Plus, Sparkles, Loader2 } from "lucide-react";
import { createAgent, generateHeadshot, suggestFields } from "../lib/api";
import { toast } from "sonner";

const empty = {
  name: "", role: "", status: "online", current_task: "",
  risk_level: "low", last_activity: "Just now",
  personality: "", skills: [], operating_principles: [],
  age: "", gender: "", dress_code: "", automation: "", memory: "",
  avatar_url: "https://static.prod-images.emergentagent.com/jobs/335b4c73-05db-4253-9800-cdf80a7eb6ad/images/5be6bafde2710ced8810a2a4965cb491c85b9642be86c34ad6bacdf6adca6223.png",
};

const Field = ({ label, value, onChange, multiline, placeholder, testid }) => (
  <div>
    <div className="eyebrow mb-1.5">{label}</div>
    {multiline ? (
      <textarea data-testid={testid} value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder={placeholder}
        className="input-dark w-full px-3 py-2 text-sm leading-relaxed" />
    ) : (
      <input data-testid={testid} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="input-dark w-full px-3 py-2 text-sm" />
    )}
  </div>
);

const ListField = ({ label, items, onChange, placeholder, testid }) => (
  <div>
    <div className="eyebrow mb-1.5">{label}</div>
    <textarea
      data-testid={testid}
      value={(items || []).join("\n")}
      onChange={(e) => onChange(e.target.value.split("\n").map(s => s.trim()).filter(Boolean))}
      rows={3}
      placeholder={placeholder}
      className="input-dark w-full px-3 py-2 text-sm font-mono leading-relaxed"
    />
  </div>
);

export const AgentCreator = ({ onCreated }) => {
  const [form, setForm] = useState(empty);
  const [suggesting, setSuggesting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [withHeadshot, setWithHeadshot] = useState(true);

  const patch = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSuggest = async () => {
    if (!form.name && !form.role) { toast.warning("Add a name or role first"); return; }
    setSuggesting(true);
    try {
      const s = await suggestFields(form.name, form.role, form.personality);
      setForm(prev => ({
        ...prev,
        personality: s.personality || prev.personality,
        skills: s.skills || prev.skills,
        operating_principles: s.operating_principles || prev.operating_principles,
        dress_code: s.dress_code || prev.dress_code,
        automation: s.automation || prev.automation,
        memory: s.memory || prev.memory,
      }));
      toast.success("Profile fields suggested");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Suggestion failed");
    } finally { setSuggesting(false); }
  };

  const handleCreate = async () => {
    if (!form.name || !form.role) { toast.warning("Name and role are required"); return; }
    setCreating(true);
    try {
      const payload = { ...form, age: form.age ? Number(form.age) : null };
      const agent = await createAgent(payload);
      let finalAgent = agent;
      if (withHeadshot) {
        toast.message("Generating headshot…", { description: "This can take ~10s" });
        try { finalAgent = await generateHeadshot(agent.id); } catch (e) { /* keep default */ }
      }
      onCreated && onCreated(finalAgent);
      setForm(empty);
      toast.success(`${finalAgent.name} added to the roster`);
    } catch (e) {
      toast.error("Create failed");
    } finally { setCreating(false); }
  };

  return (
    <div className="panel p-6" data-testid="agent-creator-panel">
      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <div>
          <div className="eyebrow">Agent creator</div>
          <h3 className="font-heading text-xl text-slate-100 mt-1">Design a new agent for the company</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            data-testid="suggest-fields-btn"
            onClick={handleSuggest}
            disabled={suggesting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm border border-[#2F3F54] text-slate-200 hover:border-nexus-green hover:text-nexus-green transition-colors disabled:opacity-60"
          >
            {suggesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            Auto-suggest fields
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field testid="create-name-input" label="Name" value={form.name} onChange={(v) => patch("name", v)} placeholder="e.g. Cindy" />
        <Field testid="create-role-input" label="Role" value={form.role} onChange={(v) => patch("role", v)} placeholder="e.g. Content Strategist" />
        <Field testid="create-age-input" label="Age" value={form.age} onChange={(v) => patch("age", v)} placeholder="32" />
        <Field testid="create-gender-input" label="Gender" value={form.gender} onChange={(v) => patch("gender", v)} placeholder="Female / Male / Non-binary" />
        <Field testid="create-dress-input" label="Dress code" value={form.dress_code} onChange={(v) => patch("dress_code", v)} placeholder="Navy blazer, no logo" />
        <Field testid="create-task-input" label="Current task" value={form.current_task} onChange={(v) => patch("current_task", v)} placeholder="Onboarding briefing" />
      </div>

      <div className="mt-4">
        <Field testid="create-personality-input" label="Personality" value={form.personality} onChange={(v) => patch("personality", v)} multiline placeholder="2 sentences max" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <ListField testid="create-skills-input" label="Skills (one per line)" items={form.skills} onChange={(v) => patch("skills", v)} placeholder={"Copywriting\nSEO\nBrand voice"} />
        <ListField testid="create-principles-input" label="Operating principles" items={form.operating_principles} onChange={(v) => patch("operating_principles", v)} placeholder={"Truth over comfort\nShip weekly\nMeasure what matters"} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <Field testid="create-automation-input" label="Automation" value={form.automation} onChange={(v) => patch("automation", v)} multiline />
        <Field testid="create-memory-input" label="Memory" value={form.memory} onChange={(v) => patch("memory", v)} multiline />
      </div>

      <div className="mt-6 flex items-center justify-between gap-4 flex-wrap border-t border-[#1F242E] pt-5">
        <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none" data-testid="generate-headshot-toggle">
          <input
            type="checkbox"
            checked={withHeadshot}
            onChange={(e) => setWithHeadshot(e.target.checked)}
            className="w-4 h-4 accent-nexus-green"
          />
          <Sparkles className="w-4 h-4 text-nexus-green" />
          Generate AI headshot on create
        </label>
        <button
          data-testid="create-agent-btn"
          onClick={handleCreate}
          disabled={creating}
          className="cta-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm disabled:opacity-60"
        >
          {creating ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating…</> : <><Plus className="w-4 h-4" /> Create agent</>}
        </button>
      </div>
    </div>
  );
};

export default AgentCreator;
