import React, { useState } from "react";
import { useLocation } from "wouter";
import { useApp, type Project } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Globe,
  Smartphone,
  Zap,
  Layout,
  Plus,
  Trash2,
  Folder,
  Download,
  Sparkles,
} from "lucide-react";

const TYPE_ICONS: Record<Project["type"], React.ElementType> = {
  web: Globe,
  mobile: Smartphone,
  api: Zap,
  static: Layout,
};

const TYPE_COLORS: Record<Project["type"], string> = {
  web: "text-blue-500",
  mobile: "text-green-500",
  api: "text-yellow-500",
  static: "text-purple-500",
};

// Auto-detect project type from name
function detectProjectType(name: string): Project["type"] {
  const lower = name.toLowerCase();
  if (lower.includes("api") || lower.includes("server") || lower.includes("backend") || lower.includes("rest")) return "api";
  if (lower.includes("mobile") || lower.includes("app") || lower.includes("react native") || lower.includes("android") || lower.includes("ios")) return "mobile";
  if (lower.includes("static") || lower.includes("landing") || lower.includes("page")) return "static";
  return "web"; // default
}

export function ProjectsPage() {
  const [, setLocation] = useLocation();
  const { projects, createProject, deleteProject, setActiveProject, setActiveFile, exportProjectAsZip } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  function handleCreate() {
    if (!newName.trim()) return;
    const type = detectProjectType(newName.trim());
    const p = createProject(newName.trim(), type);
    setNewName("");
    setShowCreate(false);
    setActiveProject(p);
    setActiveFile(p.files[0] ?? null);
    setLocation("/editor");
  }

  function handleOpen(p: Project) {
    setActiveProject(p);
    setActiveFile(p.files[0] ?? null);
    setLocation("/editor");
  }

  function handleDelete(e: React.MouseEvent, p: Project) {
    e.stopPropagation();
    if (confirm(`Delete "${p.name}"? This cannot be undone.`)) {
      deleteProject(p.id);
    }
  }

  const detectedType = detectProjectType(newName);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/50">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Projects</h2>
          <p className="text-[11px] text-muted-foreground/70 mt-0.5">
            {projects.length} project{projects.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button size="sm" className="h-8 text-xs gap-1" onClick={() => setShowCreate(true)}>
          <Plus className="h-3.5 w-3.5" />
          New Project
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-5 ring-1 ring-primary/10">
              <Folder className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-base font-semibold mb-1.5">No projects yet</h3>
            <p className="text-sm text-muted-foreground/70 max-w-sm mb-8 leading-relaxed">
              Create your first project to start building with AI assistance.
            </p>
            <Button onClick={() => setShowCreate(true)} className="h-9 text-xs gap-1">
              <Plus className="h-3.5 w-3.5" />
              Create Project
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.map((p) => {
              const Icon = TYPE_ICONS[p.type];
              const colorClass = TYPE_COLORS[p.type];
              return (
                <div
                  key={p.id}
                  className="glass rounded-xl p-4 cursor-pointer hover:bg-accent/30 transition-all group"
                  onClick={() => handleOpen(p)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg bg-background/80 ring-1 ring-border/50 ${colorClass}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">{p.name}</h4>
                        <p className="text-[11px] text-muted-foreground/60">
                          {p.files.length} file{p.files.length !== 1 ? "s" : ""} · {p.type}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          exportProjectAsZip(p.id);
                        }}
                        title="Export as ZIP"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-destructive"
                        onClick={(e) => handleDelete(e, p)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 text-[11px] text-muted-foreground/50">
                    {new Date(p.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create dialog - simplified, auto-detects type */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-sm font-medium mb-1 block">Project Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. MyTodoApp, blog-api, landing-page"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
            </div>
            {newName.trim() && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 text-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>
                  Auto-detected as: <strong>{detectedType}</strong>
                </span>
              </div>
            )}
            <Button onClick={handleCreate} className="w-full" disabled={!newName.trim()}>
              Create
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
