import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  MessageCircle,
  Folder,
  Cpu,
  Code,
  Settings,
  Server,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "AI Chat", icon: MessageCircle },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/editor", label: "Editor", icon: Code },
  { href: "/models", label: "Models", icon: Cpu },
  { href: "/network", label: "Network", icon: Server },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const [location, setLocation] = useLocation();

  return (
    <aside className="w-56 border-r border-border bg-card flex flex-col">
      <div className="p-4 border-b border-border">
        <h1 className="text-lg font-bold text-foreground">AI Studio</h1>
        <p className="text-xs text-muted-foreground">Native</p>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <button
              key={item.href}
              onClick={() => setLocation(item.href)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-xs text-muted-foreground">Ready</span>
        </div>
      </div>
    </aside>
  );
}
