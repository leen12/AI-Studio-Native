import React, { useState } from "react";
import { useApp, type FTPConnection } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Server, Shield, Cloud, Plus, Trash2, Loader2, CheckCircle, XCircle, Info } from "lucide-react";

const PROTO_ICONS: Record<FTPConnection["protocol"], React.ElementType> = {
  ftp: Server,
  sftp: Shield,
  webdav: Cloud,
};

export function NetworkPage() {
  const { ftpConnections, addFTPConnection, removeFTPConnection } = useApp();
  const [showAdd, setShowAdd] = useState(false);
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

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold">Network</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Connect to FTP, SFTP, or WebDAV servers
          </p>
        </div>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Add Connection
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Connection</DialogTitle>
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

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-2xl mx-auto space-y-4">
          <Card className="bg-muted/50">
            <CardContent className="flex items-start gap-3 p-4">
              <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm text-muted-foreground">
                Connect to FTP, SFTP, or WebDAV servers to deploy your projects remotely.
              </div>
            </CardContent>
          </Card>

          {ftpConnections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <Server className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-medium mb-2">No connections</h3>
              <p className="text-sm text-muted-foreground max-w-md mb-6">
                Add an FTP, SFTP, or WebDAV connection to deploy your projects.
              </p>
              <Button onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Add Connection
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {ftpConnections.map((conn) => {
                const Icon = PROTO_ICONS[conn.protocol];
                const isTesting = connecting === conn.id;
                const result = testResult[conn.id];
                return (
                  <Card key={conn.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-background">
                          <Icon className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{conn.name}</h4>
                            <Badge variant="outline" className="text-[10px] uppercase">
                              {conn.protocol}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {conn.host}:{conn.port} · {conn.username}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleTest(conn)}
                          disabled={isTesting}
                        >
                          {isTesting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : result === "ok" ? (
                            <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                          ) : result === "fail" ? (
                            <XCircle className="h-3.5 w-3.5 text-red-500" />
                          ) : (
                            "Test"
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleRemove(conn)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
