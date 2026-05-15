import { useEffect, useState } from "react";
import { Activity, Command } from "lucide-react";

export const Header = ({ onQuickCommand }) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const dateStr = now.toLocaleDateString("en-GB", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric",
  });
  const timeStr = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <header
      data-testid="app-header"
      className="sticky top-0 z-30 w-full backdrop-blur-xl bg-[#0B0C10]/80 border-b border-[#1B1F27]"
    >
      <div className="max-w-[1600px] mx-auto px-6 lg:px-10 py-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-[#253243] to-[#1B2330] border border-[#2F3F54] flex items-center justify-center">
              <span className="font-heading font-black text-[15px] tracking-tight">JB³</span>
            </div>
            <span className="absolute -bottom-1 -right-1 status-dot status-online" />
          </div>
          <div className="leading-tight">
            <div className="font-heading font-bold text-[15px] tracking-tight">
              JB³Ai <span className="text-nexus-green">Nexus</span> Command Centre
            </div>
            <div className="eyebrow mt-0.5">Multi-agent operations</div>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6">
          <div className="flex items-center gap-2 text-xs" data-testid="system-status">
            <Activity className="w-3.5 h-3.5 text-nexus-green" />
            <span className="text-slate-300">All systems</span>
            <span className="text-nexus-green font-medium">operational</span>
          </div>
          <div className="text-right">
            <div className="mono text-[11px] text-slate-500 uppercase tracking-widest">{dateStr}</div>
            <div data-testid="system-clock" className="mono text-sm text-slate-200">{timeStr}</div>
          </div>
          <button
            data-testid="quick-command-btn"
            onClick={onQuickCommand}
            className="cta-primary inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm"
          >
            <Command className="w-4 h-4" />
            Quick command
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
