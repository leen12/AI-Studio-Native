import React, { useEffect, useRef, useState } from "react";
import { useApp, type ProjectFile } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Plus,
  Trash2,
  Save,
  FileCode,
  FolderOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";

const LANG_COLORS: Record<string, string> = {
  html: "#E34C26",
  css: "#264DE4",
  javascript: "#F7DF1E",
  typescript: "#3178C6",
  python: "#3572A5",
  json: "#292929",
  markdown: "#083FA1",
  default: "#58A6FF",
};

export function EditorPage() {
  const colors = {
    background: "bg-background",
    foreground: "text-foreground",
    border: "border-border",
    card: "bg-card",
    mutedForeground: "text-muted-foreground",
    primary: "text-primary",
  };

  const { activeProject, activeFile, setActiveFile, createFile, updateFile, deleteFile, updateProject } = useApp();
  const [content, setContent] = useState("");
  const [dirty, setDirty] = useState(false);
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (activeFile) setContent(activeFile.content);
    setDirty(false);
  }, [activeFile?.id]);

  function handleChange(text: string) {
    setContent(text);
    setDirty(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (activeProject && activeFile) {
        updateFile(activeProject.id, { ...activeFile, content: text });
        setDirty(false);
      }
    }, 800);
  }

  function handleSaveNow() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (activeProject && activeFile) {
      updateFile(activeProject.id, { ...activeFile, content });
      setDirty(false);
    }
  }

  function handleSelectFile(f: ProjectFile) {
    if (dirty && activeProject && activeFile) {
      updateFile(activeProject.id, { ...activeFile, content });
    }
    setActiveFile(f);
    setContent(f.content);
    setDirty(false);
  }

  function handleCreateFile() {
    if (!newFileName.trim() || !activeProject) return;
    const ext = newFileName.split(".").pop() ?? "txt";
    const f = createFile(activeProject.id, newFileName.trim(), ext);
    setShowNewFile(false);
    setNewFileName("");
    setActiveFile(f);
    setContent("");
    setDirty(false);
  }

  function handleDeleteFile(f: ProjectFile) {
    if (!activeProject) return;
    if (confirm(`Delete "${f.name}"?`)) {
      deleteFile(activeProject.id, f.id);
    }
  }

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <FolderOpen className="h-8 w-8 text-primary" />
        </div>
        <h3 className="text-lg font-medium mb-2">No project open</h3>
        <p className="text-sm text-muted-foreground">
          Select a project from the Projects tab to start editing.
        </p>
      </div>
    );
  }

  const activeLang = activeFile?.language ?? "default";
  const langColor = LANG_COLORS[activeLang] ?? LANG_COLORS.default;

  return (
    <div className="flex h-full">
      {/* File sidebar */}
      <div className="w-56 border-r border-border bg-card flex flex-col">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
          <span className="text-sm font-medium truncate">{activeProject.name}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setShowNewFile(true)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="flex-1">
          {activeProject.files.map((f) => {
            const ext = f.name.split(".").pop() ?? "";
            const dotColor = LANG_COLORS[f.language] ?? LANG_COLORS.default;
            return (
              <button
                key={f.id}
                onClick={() => handleSelectFile(f)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors",
                  activeFile?.id === f.id ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                )}
              >
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate flex-1 text-left">{f.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFile(f);
                  }}
                  className="opacity-0 hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="h-3 w-3 text-destructive" />
                </button>
              </button>
            );
          })}
        </ScrollArea>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-card">
          <div className="flex items-center gap-2">
            <FileCode className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{activeFile?.name ?? "No file"}</span>
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: langColor }} />
            <span className="text-xs text-muted-foreground">{activeFile?.language}</span>
          </div>
          <div className="flex items-center gap-2">
            {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
            <Button variant="ghost" size="sm" onClick={handleSaveNow} disabled={!dirty}>
              <Save className="h-3.5 w-3.5 mr-1" />
              Save
            </Button>
          </div>
        </div>
        <div className="flex-1 relative">
          <textarea
            value={content}
            onChange={(e) => handleChange(e.target.value)}
            className="w-full h-full bg-background text-foreground font-mono text-sm p-4 resize-none outline-none border-none focus:ring-0"
            placeholder="Start coding..."
            spellCheck={false}
          />
        </div>
      </div>

      {/* New file dialog */}
      <Dialog open={showNewFile} onOpenChange={setShowNewFile}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New File</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Input
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="index.html"
              autoFocus
            />
            <Button onClick={handleCreateFile} className="w-full" disabled={!newFileName.trim()}>
              Create
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
