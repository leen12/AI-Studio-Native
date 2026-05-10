import React, { useEffect, useRef, useState, useCallback } from "react";
import { useApp, type ProjectFile, type FileVersion } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Trash2,
  Save,
  FileCode,
  FolderOpen,
  Eye,
  History,
  Download,
  GitBranch,
  RotateCcw,
  Play,
  Copy,
  Check,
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

function PreviewSandbox({ files }: { files: ProjectFile[] }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [previewType, setPreviewType] = useState<"preview" | "console">("preview");
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);

  const generatePreview = useCallback(() => {
    const htmlFile = files.find((f) => f.name.endsWith(".html"));
    if (!htmlFile) return;

    let html = htmlFile.content;

    // Inject CSS files
    const cssFiles = files.filter((f) => f.name.endsWith(".css"));
    const cssTags = cssFiles
      .map((f) => `<style>${f.content}</style>`)
      .join("\n");

    // Inject JS files
    const jsFiles = files.filter((f) => f.name.endsWith(".js"));
    const jsTags = jsFiles
      .map(
        (f) =>
          `<script>${f.content}\n//# sourceURL=${f.name}\n</script>`
      )
      .join("\n");

    // Inject console override
    const consoleOverride = `
<script>
(function() {
  const origLog = console.log;
  const origError = console.error;
  const origWarn = console.warn;
  const logs = [];
  console.log = function(...args) {
    logs.push({ type: 'log', args: args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ') });
    origLog.apply(console, args);
  };
  console.error = function(...args) {
    logs.push({ type: 'error', args: args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ') });
    origError.apply(console, args);
  };
  console.warn = function(...args) {
    logs.push({ type: 'warn', args: args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ') });
    origWarn.apply(console, args);
  };
  window.addEventListener('error', function(e) {
    logs.push({ type: 'error', args: e.message + ' at ' + e.filename + ':' + e.lineno });
  });
  // Expose logs to parent
  window.__getLogs = function() { return logs; };
})();
</script>`;

    // Insert CSS before </head>, JS and console override before </body>
    let fullHtml = html.replace("</head>", `${cssTags}\n</head>`);
    fullHtml = fullHtml.replace("</body>", `${consoleOverride}\n${jsTags}\n</body>`);

    const blob = new Blob([fullHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);

    if (iframeRef.current) {
      iframeRef.current.src = url;
    }

    return () => URL.revokeObjectURL(url);
  }, [files]);

  useEffect(() => {
    const cleanup = generatePreview();
    return () => cleanup?.();
  }, [generatePreview]);

  // Poll for console logs
  useEffect(() => {
    if (previewType !== "console") return;
    const interval = setInterval(() => {
      try {
        const iframe = iframeRef.current;
        if (iframe?.contentWindow) {
          const logs = (iframe.contentWindow as any).__getLogs?.() || [];
          setConsoleLogs(logs);
        }
      } catch {}
    }, 500);
    return () => clearInterval(interval);
  }, [previewType]);

  const hasHtml = files.some((f) => f.name.endsWith(".html"));

  if (!hasHtml) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <Play className="h-12 w-12 text-muted-foreground/30 mb-3" />
        <p className="text-sm text-muted-foreground">
          Add an HTML file to preview your project
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border bg-muted/30">
        <button
          onClick={() => setPreviewType("preview")}
          className={cn(
            "text-xs px-2 py-1 rounded transition-colors",
            previewType === "preview"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Preview
        </button>
        <button
          onClick={() => setPreviewType("console")}
          className={cn(
            "text-xs px-2 py-1 rounded transition-colors",
            previewType === "console"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Console
        </button>
        <div className="flex-1" />
        <button
          onClick={generatePreview}
          className="text-xs text-muted-foreground hover:text-foreground"
          title="Refresh preview"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>
      <div className="flex-1 relative">
        {previewType === "preview" ? (
          <iframe
            ref={iframeRef}
            className="w-full h-full bg-white"
            title="Preview"
            sandbox="allow-scripts allow-modals allow-same-origin"
          />
        ) : (
          <ScrollArea className="h-full p-3">
            {consoleLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No console output yet</p>
            ) : (
              <div className="space-y-1 font-mono text-xs">
                {consoleLogs.map((log, i) => (
                  <div key={i} className="text-foreground">
                    {'>'} {log}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        )}
      </div>
    </div>
  );
}

function FileHistory({ file, versions, onRestore }: {
  file: ProjectFile;
  versions: FileVersion[];
  onRestore: (v: FileVersion) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {versions.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">
          No version history for this file yet.
          Save the file to create a version snapshot.
        </p>
      ) : (
        versions.map((v) => (
          <div
            key={v.id}
            className="flex items-start gap-2 p-2 rounded-lg border border-border bg-card"
          >
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{v.message || "No message"}</p>
              <p className="text-[10px] text-muted-foreground">
                {new Date(v.timestamp).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(v.content);
                  setCopiedId(v.id);
                  setTimeout(() => setCopiedId(null), 2000);
                }}
                className="p-1 hover:bg-accent rounded transition-colors"
                title="Copy version content"
              >
                {copiedId === v.id ? (
                  <Check className="h-3 w-3 text-green-500" />
                ) : (
                  <Copy className="h-3 w-3 text-muted-foreground" />
                )}
              </button>
              <button
                onClick={() => onRestore(v)}
                className="p-1 hover:bg-accent rounded transition-colors"
                title="Restore this version"
              >
                <RotateCcw className="h-3 w-3 text-muted-foreground" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function EditorPage() {
  const {
    activeProject,
    activeFile,
    setActiveFile,
    createFile,
    updateFile,
    deleteFile,
    updateProject,
    saveFileVersion,
    getFileVersions,
    restoreFileVersion,
    exportProjectAsZip,
  } = useApp();
  const [content, setContent] = useState("");
  const [dirty, setDirty] = useState(false);
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [activeTab, setActiveTab] = useState<"editor" | "preview" | "history">("editor");
  const [commitMessage, setCommitMessage] = useState("");
  const [showCommitDialog, setShowCommitDialog] = useState(false);
  const [exporting, setExporting] = useState(false);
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

  function handleCommitSave() {
    if (!activeProject || !activeFile) return;
    const msg = commitMessage.trim() || `Auto-save ${activeFile.name}`;
    saveFileVersion(activeFile.id, content, msg);
    updateFile(activeProject.id, { ...activeFile, content });
    setDirty(false);
    setShowCommitDialog(false);
    setCommitMessage("");
  }

  async function handleExport() {
    if (!activeProject) return;
    setExporting(true);
    try {
      await exportProjectAsZip(activeProject.id);
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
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
  const fileVersions = activeFile ? getFileVersions(activeFile.id) : [];

  return (
    <div className="flex h-full">
      {/* File sidebar */}
      <div className="w-52 border-r border-border bg-card/80 flex flex-col">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
          <span className="text-xs font-medium truncate text-muted-foreground/80">{activeProject.name}</span>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleExport}
              disabled={exporting}
              title="Export as ZIP"
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setShowNewFile(true)}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        <ScrollArea className="flex-1">
          {activeProject.files.map((f) => {
            const dotColor = LANG_COLORS[f.language] ?? LANG_COLORS.default;
            return (
              <button
                key={f.id}
                onClick={() => handleSelectFile(f)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-all group",
                  activeFile?.id === f.id
                    ? "bg-primary/10 text-primary border-l-2 border-primary"
                    : "text-muted-foreground/70 hover:text-foreground hover:bg-accent/50 border-l-2 border-transparent"
                )}
              >
                <div
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate flex-1 text-left">{f.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFile(f);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="h-3 w-3 text-destructive/70 hover:text-destructive" />
                </button>
              </button>
            );
          })}
        </ScrollArea>
      </div>

      {/* Main content area with tabs */}
      <div className="flex-1 flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 flex flex-col">
          {/* Tab bar */}
          <div className="flex items-center justify-between px-3 py-0 border-b border-border bg-card/50">
            <TabsList className="h-8">
              <TabsTrigger value="editor" className="text-[11px] gap-1.5 px-3">
                <FileCode className="h-3 w-3" />
                Editor
              </TabsTrigger>
              <TabsTrigger value="preview" className="text-[11px] gap-1.5 px-3">
                <Eye className="h-3 w-3" />
                Preview
              </TabsTrigger>
              <TabsTrigger value="history" className="text-[11px] gap-1.5 px-3">
                <History className="h-3 w-3" />
                History
              </TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-2">
              {activeTab === "editor" && (
                <>
                  {dirty && <span className="text-[11px] text-muted-foreground/60">Unsaved changes</span>}
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => setShowCommitDialog(true)} disabled={!dirty}>
                    <GitBranch className="h-3 w-3" />
                    Commit
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={handleSaveNow} disabled={!dirty}>
                    <Save className="h-3 w-3" />
                    Save
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Editor tab */}
          <TabsContent value="editor" className="flex-1 m-0 relative">
            {activeFile ? (
              <textarea
                value={content}
                onChange={(e) => handleChange(e.target.value)}
                className="w-full h-full bg-background text-foreground font-mono text-sm p-4 resize-none outline-none border-none focus:ring-0 leading-relaxed"
                placeholder="Start coding..."
                spellCheck={false}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                  <FileCode className="h-6 w-6 text-muted-foreground/40" />
                </div>
                <p className="text-sm text-muted-foreground/60">Select a file to edit</p>
              </div>
            )}
          </TabsContent>

          {/* Preview tab - Code Execution Sandbox */}
          <TabsContent value="preview" className="flex-1 m-0">
            <PreviewSandbox files={activeProject.files} />
          </TabsContent>

          {/* History tab - Git Version History */}
          <TabsContent value="history" className="flex-1 m-0">
            <ScrollArea className="h-full p-4">
              <div className="max-w-2xl mx-auto">
                <div className="flex items-center gap-2 mb-4">
                  <History className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-medium">
                    Version History
                    {activeFile && <span className="text-muted-foreground"> — {activeFile.name}</span>}
                  </h3>
                </div>
                {activeFile ? (
                  <FileHistory
                    file={activeFile}
                    versions={fileVersions}
                    onRestore={(v) => {
                      if (confirm(`Restore version from ${new Date(v.timestamp).toLocaleString()}?`)) {
                        restoreFileVersion(v);
                        setContent(v.content);
                      }
                    }}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Select a file to view its version history
                  </p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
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

      {/* Commit dialog */}
      <Dialog open={showCommitDialog} onOpenChange={setShowCommitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Version</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Input
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              placeholder="Describe what changed (optional)"
              autoFocus
            />
            <Button onClick={handleCommitSave} className="w-full">
              <GitBranch className="h-4 w-4 mr-2" />
              Save Version
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
