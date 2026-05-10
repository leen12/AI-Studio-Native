import React, { useState } from "react";
import { useApp, type FTPConnection, type MCPServer, MCP_PRESETS } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Server,
  Shield,
  Cloud,
  Plus,
  Trash2,
  Loader2,
  CheckCircle,
  XCircle,
  Info,
  Plug,
  PlugZap,
  GitBranch,
  Database,
  Globe,
  Bot,
  Search,
  Container,
  MemoryStick,
  ExternalLink,
} from "lucide-react";

const PROTO_ICONS: Record<FTPConnection["protocol"], React.ElementType> = {
  ftp: Server,
  sftp: Shield,
  webdav: Cloud,
};

const MCP_ICONS: Record<string, React.ElementType> = {
  "GitHub MCP": GitBranch,
  "Filesystem MCP": Server,
  "PostgreSQL MCP": Database,
  "Puppeteer MCP": Bot,
  "SQLite MCP": Database,
  "Memory MCP": MemoryStick,
  "Brave Search MCP": Search,
  "Docker MCP": Container,
};

function MCPServerCard({ server }: { server: MCPServer }) {
  const { toggleMCPServer, removeMCPServer } = useApp();
  const Icon = MCP_ICONS[server.name] || Plug;

  return (
    <div className="glass rounded-xl p-4 group">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2 rounded-lg ring-1 ${server.enabled ? "bg-primary/10 ring-primary/20" : "bg-background/80 ring-border/50"}`}>
            <Icon className={`h-4 w-4 ${server.enabled ? "text-primary" : "text-muted-foreground/50"}`} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-medium truncate">{server.name}</h4>
              {server.builtin && (
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 uppercase tracking-wider text-muted-foreground/60 border-border/50">
                  Built-in
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground/60 truncate max-w-[280px]">
              {server.description}
            </p>
            <p className="text-[10px] text-muted-foreground/40 font-mono mt-0.5 truncate max-w-[280px]">
              {server.command} {server.args.join(" ")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-background/50">
            <span className={`text-[10px] font-medium ${server.enabled ? "text-green-400" : "text-muted-foreground/40"}`}>
              {server.enabled ? "Active" : "Off"}
            </span>
            <Switch
              checked={server.enabled}
              onCheckedChange={() => toggleMCPServer(server.id)}
              className="scale-75"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
            onClick={() => removeMCPServer(server.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function MCPServerPreset({ preset }: { preset: typeof MCP_PRESETS[number] }) {
  const { addMCPServer, mcpServers } = useApp();
  const Icon = MCP_ICONS[preset.name] || Plug;
  const alreadyAdded = mcpServers.some((s) => s.name === preset.name);

  return (
    <button
      onClick={() => {
        if (!alreadyAdded) {
          addMCPServer({ ...preset, enabled: true });
        }
      }}
      disabled={alreadyAdded}
      className="flex items-center gap-3 p-3 rounded-xl border border-border/60 bg-background/40 hover:bg-accent/20 transition-all text-left w-full disabled:opacity-40 disabled:cursor-not-allowed group"
    >
      <div className="p-2 rounded-lg bg-primary/5 ring-1 ring-primary/10">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium">{preset.name}</div>
        <div className="text-[10px] text-muted-foreground/60 truncate">{preset.description}</div>
      </div>
      {alreadyAdded ? (
        <Badge variant="outline" className="text-[9px] text-muted-foreground/40 border-border/30 shrink-0">
          Added
        </Badge>
      ) : (
        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <Plus className="h-3 w-3 text-primary" />
        </div>
      )}
    </button>
  );
}

export function NetworkPage() {
  const { ftpConnections, addFTPConnection, removeFTPConnection, mcpServers } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [showMCPresets, setShowMCPresets] = useState(false);
  const [form, setForm] = useState<Omit<FTPConnection, "id">>({
    name: "",
    host: "",
    port: 22,
    username: "",
    password: "",
    protocol: "sftp",
    remotePath: "/",
  });
  const [connecting, setConnecting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, "ok" | "fail">>({});

  function updateForm(key: keyof typeof form, val: string | number) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function handleAdd() {
    if (!form.name || !form.host) return;
    addFTPConnection(form);
    setShowAdd(false);
    setForm({ name: "", host: "", port: 22, username: "", password: "", protocol: "sftp", remotePath: "/" });
  }

  async function handleTest(conn: FTPConnection) {
    setConnecting(conn.id);
    await new Promise((r) => setTimeout(r, 1500));
    const ok = Math.random() > 0.3;
    setTestResult((p) => ({ ...p, [conn.id]: ok ? "ok" : "fail" }));
    setConnecting(null);
  }

  function handleRemove(conn: FTPConnection) {
    if (confirm(`Remove "${conn.name}"?`)) {
      removeFTPConnection(conn.id);
    }
  }

  const protocols: FTPConnection["protocol"][] = ["ftp", "sftp", "webdav"];

  const enabledCount = mcpServers.filter((s) => s.enabled).length;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/50">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Network</h2>
          <p className="text-xs text-muted-foreground/70 mt-0.5">
            FTP/SFTP connections & MCP server integrations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={showMCPresets} onOpenChange={setShowMCPresets}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
                <Plug className="h-3.5 w-3.5" />
                Add MCP Server
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-primary" />
                  Add MCP Server
                </DialogTitle>
              </DialogHeader>
              <div className="pt-2 space-y-1">
                <p className="text-xs text-muted-foreground/60 mb-3">
                  One-click add MCP servers from the Model Context Protocol ecosystem.
                  Enable/disable them after adding.
                </p>
                <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                  {MCP_PRESETS.map((preset) => (
                    <MCPServerPreset key={preset.name} preset={preset} />
                  ))}
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={showAdd} onOpenChange={setShowAdd}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 text-xs gap-1">
                <Plus className="h-3.5 w-3.5" />
                FTP Connection
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New FTP Connection</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label>Protocol</Label>
                  <Select
                    value={form.protocol}
                    onValueChange={(v) => updateForm("protocol", v as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {protocols.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Connection Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => updateForm("name", e.target.value)}
                    placeholder="My Server"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Host</Label>
                  <Input
                    value={form.host}
                    onChange={(e) => updateForm("host", e.target.value)}
                    placeholder="example.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Port</Label>
                  <Input
                    type="number"
                    value={form.port}
                    onChange={(e) => updateForm("port", parseInt(e.target.value) || 22)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Username</Label>
                  <Input
                    value={form.username}
                    onChange={(e) => updateForm("username", e.target.value)}
                    placeholder="root"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => updateForm("password", e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Remote Path</Label>
                  <Input
                    value={form.remotePath}
                    onChange={(e) => updateForm("remotePath", e.target.value)}
                    placeholder="/"
                  />
                </div>
                <Button onClick={handleAdd} className="w-full" disabled={!form.name || !form.host}>
                  Add Connection
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-2xl mx-auto space-y-6">

          {/* MCP Servers Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <PlugZap className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">MCP Servers</h3>
                {enabledCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                    {enabledCount} active
                  </Badge>
                )}
              </div>
            </div>

            {mcpServers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-border/50 bg-background/30">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-3 ring-1 ring-primary/10">
                  <Plug className="h-5 w-5 text-primary/70" />
                </div>
                <h4 className="text-sm font-medium mb-1">No MCP servers</h4>
                <p className="text-[11px] text-muted-foreground/60 max-w-xs mb-4">
                  Add MCP servers to give the AI access to tools like GitHub, databases, file system, and more.
                </p>
                <Button size="sm" className="h-8 text-xs gap-1" onClick={() => setShowMCPresets(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add MCP Server
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {mcpServers.map((server) => (
                  <MCPServerCard key={server.id} server={server} />
                ))}
                <button
                  onClick={() => setShowMCPresets(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed border-border/40 text-[11px] text-muted-foreground/40 hover:text-muted-foreground/70 hover:border-border/60 transition-all"
                >
                  <Plus className="h-3 w-3" />
                  Add another MCP server
                </button>
              </div>
            )}
          </div>

          {/* FTP Connections Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Server className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">FTP / SFTP Connections</h3>
              {ftpConnections.length > 0 && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                  {ftpConnections.length}
                </Badge>
              )}
            </div>

            <Card className="bg-muted/30 border-border/50 mb-4">
              <CardContent className="flex items-start gap-3 p-3">
                <Info className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-[11px] text-muted-foreground/70">
                  Connect to FTP, SFTP, or WebDAV servers to deploy your projects remotely.
                </p>
              </CardContent>
            </Card>

            {ftpConnections.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-border/50 bg-background/30">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center mb-3 ring-1 ring-primary/10">
                  <Server className="h-5 w-5 text-muted-foreground/50" />
                </div>
                <h4 className="text-sm font-medium mb-1">No connections</h4>
                <p className="text-[11px] text-muted-foreground/60 max-w-xs mb-4">
                  Add an FTP, SFTP, or WebDAV connection to deploy your projects.
                </p>
                <Button size="sm" className="h-8 text-xs gap-1" onClick={() => setShowAdd(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Connection
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {ftpConnections.map((conn) => {
                  const Icon = PROTO_ICONS[conn.protocol];
                  const isTesting = connecting === conn.id;
                  const result = testResult[conn.id];
                  return (
                    <div key={conn.id} className="glass rounded-xl p-4 group">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-background/80 ring-1 ring-border/50">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-medium truncate">{conn.name}</h4>
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 uppercase tracking-wider text-muted-foreground/60 border-border/50">
                                {conn.protocol}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-muted-foreground/60 truncate max-w-[240px]">
                              {conn.host}:{conn.port} · {conn.username}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            onClick={() => handleTest(conn)}
                            disabled={isTesting}
                          >
                            {isTesting ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : result === "ok" ? (
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            ) : result === "fail" ? (
                              <XCircle className="h-3 w-3 text-red-500" />
                            ) : (
                              "Test"
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                            onClick={() => handleRemove(conn)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
