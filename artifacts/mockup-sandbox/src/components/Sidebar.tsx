iimport { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  MessageCircle,
  Folder,
  Cpu,
  Code,
  Settings,
  Server,
  Sparkles,
  PanelLeft,
} from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Chat", icon: MessageCircle },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/editor", label: "Editor", icon: Code },
  { href: "/models", label: "Models", icon: Cpu },
  { href: "/network", label: "Network", icon: Server },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <aside className="w-14 border-r border-border bg-sidebar flex flex-col items-center py-3 gap-3">
        <button
          onClick={() => setCollapsed(false)}
          className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
          title="Expand sidebar"
        >
          <PanelLeft className="h-4 w-4" />
        </button>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <button
              key={item.href}
              onClick={() => setLocation(item.href)}
              className={cn(
                "p-2 rounded-lg transition-all",
                isActive
                  ? "bg-sidebar-primary/20 text-sidebar-primary"
                  : "text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}
              title={item.label}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </aside>
    );
  }

  return (
    <aside className="w-56 border-r border-border bg-sidebar flex flex-col">
      {/* Header */}
      <div className="px-4 h-12 flex items-center justify-between border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-sidebar-primary flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-[13px] font-semibold text-sidebar-foreground leading-tight">AI Studio</h1>
          </div>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1.5 rounded-md hover:bg-sidebar-accent text-sidebar-foreground/40 hover:text-sidebar-foreground transition-colors"
          title="Collapse sidebar"
        >
          <PanelLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <button
              key={item.href}
              onClick={() => setLocation(item.href)}
              className={cn(
                "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all",
                isActive
                  ? "bg-sidebar-primary/15 text-sidebar-primary shadow-sm"
                  : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4", isActive && "text-sidebar-primary")} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="relative">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <div className="absolute inset-0 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping opacity-30" />
          </div>
          <span className="text-[11px] text-sidebar-foreground/50">System Ready</span>
        </div>
      </div>
    </aside>
  );
}
