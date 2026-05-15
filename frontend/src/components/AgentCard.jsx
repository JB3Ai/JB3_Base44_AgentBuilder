import { motion } from "framer-motion";
import { ChevronRight, Activity } from "lucide-react";

const statusLabel = { online: "Online", busy: "Busy", offline: "Offline" };

export const AgentCard = ({ agent, onOpen }) => {
  const riskClass = `risk-${agent.risk_level || "low"}`;
  const statusClass = `status-${agent.status || "online"}`;

  return (
    <motion.div
      layoutId={`agent-card-${agent.id}`}
      data-testid={`agent-card-${agent.name.toLowerCase()}`}
      onClick={() => onOpen(agent)}
      whileHover={{ y: -2 }}
      className="agent-card panel p-5 cursor-pointer group"
    >
      <div className="flex items-start gap-4">
        <motion.div layoutId={`agent-avatar-${agent.id}`} className="relative shrink-0">
          <img
            src={agent.avatar_url}
            alt={agent.name}
            className="w-16 h-16 rounded-md object-cover border border-[#2A2F3A] bg-[#101319]"
          />
          <span className={`status-dot ${statusClass} absolute -bottom-1 -right-1 ring-2 ring-[#15171C]`} />
        </motion.div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold tracking-tight text-slate-100">
              {agent.name}
            </h3>
            <span className={`mono text-[10px] uppercase tracking-widest px-2 py-0.5 rounded ${riskClass}`}>
              {agent.risk_level || "low"} risk
            </span>
          </div>
          <div className="eyebrow mt-1">{agent.role}</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <div className="eyebrow mb-1">Status</div>
          <div className="flex items-center gap-2 text-slate-200">
            <span className={`status-dot ${statusClass}`} />
            {statusLabel[agent.status] || "Online"}
          </div>
        </div>
        <div>
          <div className="eyebrow mb-1">Last activity</div>
          <div className="text-slate-300 mono text-[12px]">{agent.last_activity || "—"}</div>
        </div>
      </div>

      <div className="mt-4">
        <div className="eyebrow mb-1">Current task</div>
        <div className="text-sm text-slate-200 leading-snug line-clamp-2">
          {agent.current_task || "No active task"}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#1F242E] pt-4">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <Activity className="w-3 h-3" /> <span className="mono uppercase tracking-widest">Live</span>
        </div>
        <button
          data-testid={`open-profile-btn-${agent.name.toLowerCase()}`}
          onClick={(e) => { e.stopPropagation(); onOpen(agent); }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-nexus-green hover:text-white transition-colors"
        >
          Open profile <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};

export default AgentCard;
