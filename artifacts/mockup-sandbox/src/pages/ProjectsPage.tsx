import React, { useState } from "react";
import { useLocation } from "wouter";
import { useApp, type Project } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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

const PROJECT_TYPES: { label: string; value: Project["type"]; desc: string }[] = [
  { label: "Web App", value: "web", desc: "HTML, CSS & JavaScript" },
  { label: "Mobile App", value: "mobile", desc: "React Native template" },
  { label: "API Server", value: "api", desc: "Express.js REST API" },
  { label: "Static Site", value: "static", desc: "Simple HTML page" },
];

export function ProjectsPage() {
  const [, setLocation] = useLocation();
  const { projects, createProject, deleteProject, setActiveProject, setActiveFile } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<Project["type"]>("web");

  function handleCreate() {
    if (!newName.trim()) return;
    const p = createProject(newName.trim(), newType);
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

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border">
        <h2 className="text-lg font-semibold">Projects</h2>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" />
              New Project
            </Button>
          </DialogTrigger>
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
                  placeholder="My Awesome App"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {PROJECT_TYPES.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setNewType(t.value)}
                      className={`text-left p-3 rounded-lg border text-sm transition-colors ${
                        newType === t.value
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-accent"
                      }`}
                    >
                      <div className="font-medium">{t.label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
              <Button onClick={handleCreate} className="w-full" disabled={!newName.trim()}>
                Create
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Folder className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-2">No projects yet</h3>
            <p className="text-sm text-muted-foreground max-w-md mb-6">
              Create your first project to start building with AI assistance.
            </p>
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Create Project
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => {
              const Icon = TYPE_ICONS[p.type];
              const colorClass = TYPE_COLORS[p.type];
              return (
                <Card
                  key={p.id}
                  className="p-4 cursor-pointer hover:bg-accent/50 transition-colors group"
                  onClick={() => handleOpen(p)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg bg-background ${colorClass}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-medium">{p.name}</h4>
                        <p className="text-xs text-muted-foreground">
                          {p.files.length} file{p.files.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8"
                      onClick={(e) => handleDelete(e, p)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {new Date(p.updatedAt).toLocaleDateString()}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
