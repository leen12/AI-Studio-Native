import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Zap, Cpu, Settings, ChevronDown, ChevronUp, Eye, EyeOff } from "lucide-react";

const CLOUD_PROVIDERS = [
  { id: "groq", label: "Groq", icon: "zap", note: "Free tier · fast LLaMA", url: "https://console.groq.com" },
  { id: "openai", label: "OpenAI", icon: "cpu", note: "GPT-4o-mini", url: "https://platform.openai.com/api-keys" },
  { id: "custom", label: "Custom", icon: "settings", note: "Any OpenAI-compatible API", url: null },
] as const;

export function SettingsPage() {
  const { llmConfig, updateLLMConfig } = useApp();
  const [expanded, setExpanded] = useState<string | null>("mode");
  const [showApiKey, setShowApiKey] = useState(false);

  function toggle(id: string) {
    setExpanded((p) => (p === id ? null : id));
  }

  function Section({ id, title, icon, children }: {
    id: string; title: string; icon: string; children: React.ReactNode;
  }) {
    const open = expanded === id;
    return (
      <Card className="overflow-hidden">
        <button
          onClick={() => toggle(id)}
          className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            {icon === "zap" && <Zap className="h-4 w-4 text-primary" />}
            {icon === "cpu" && <Cpu className="h-4 w-4 text-primary" />}
            {icon === "settings" && <Settings className="h-4 w-4 text-primary" />}
            <span className="font-medium">{title}</span>
          </div>
          {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </button>
        {open && <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">{children}</div>}
      </Card>
    );
  }

  function Field({ label, value, onChange, placeholder, secure, multiline }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder?: string; secure?: boolean; multiline?: boolean;
  }) {
    return (
      <div className="space-y-1.5">
        <Label className="text-sm text-muted-foreground">{label}</Label>
        <div className="relative">
          {multiline ? (
            <Textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="min-h-[80px]"
            />
          ) : (
            <Input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              type={secure && !showApiKey ? "password" : "text"}
              className={secure ? "pr-10" : ""}
            />
          )}
          {secure && (
            <button
              onClick={() => setShowApiKey((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    );
  }

  const activeProvider = CLOUD_PROVIDERS.find((p) => p.id === llmConfig.cloudProvider);

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-3 border-b border-border">
        <h2 className="text-lg font-semibold">Settings</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure AI provider and model settings
        </p>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-2xl mx-auto space-y-3">
          {/* Mode Selection */}
          <Section id="mode" title="AI Mode" icon="cpu">
            <div className="flex gap-3">
              <button
                onClick={() => updateLLMConfig({ mode: "cloud" })}
                className={`flex-1 p-4 rounded-lg border text-left transition-colors ${
                  llmConfig.mode === "cloud"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-accent"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="h-4 w-4 text-yellow-500" />
                  <span className="font-medium">Cloud</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Use remote AI APIs (Groq, OpenAI)
                </p>
              </button>
              <button
                onClick={() => updateLLMConfig({ mode: "local" })}
                className={`flex-1 p-4 rounded-lg border text-left transition-colors ${
                  llmConfig.mode === "local"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-accent"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Cpu className="h-4 w-4 text-blue-500" />
                  <span className="font-medium">Local</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Run models on your device
                </p>
              </button>
            </div>
          </Section>

          {/* Cloud Provider Settings */}
          {llmConfig.mode === "cloud" && (
            <Section id="provider" title="Cloud Provider" icon="zap">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Provider</Label>
                  <Select
                    value={llmConfig.cloudProvider}
                    onValueChange={(v) => updateLLMConfig({ cloudProvider: v as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLOUD_PROVIDERS.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.label} — {p.note}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Field
                  label="API Key"
                  value={llmConfig.cloudApiKey}
                  onChange={(v) => updateLLMConfig({ cloudApiKey: v })}
                  placeholder={activeProvider?.url ? `Get key at ${activeProvider.url}` : "Enter API key"}
                  secure
                />

                {llmConfig.cloudProvider === "custom" && (
                  <>
                    <Field
                      label="Custom Endpoint"
                      value={llmConfig.cloudEndpoint}
                      onChange={(v) => updateLLMConfig({ cloudEndpoint: v })}
                      placeholder="https://your-api.com/v1/chat/completions"
                    />
                    <Field
                      label="Model Name"
                      value={llmConfig.cloudModel}
                      onChange={(v) => updateLLMConfig({ cloudModel: v })}
                      placeholder="gpt-4o-mini"
                    />
                  </>
                )}

                <Field
                  label="System Prompt"
                  value={llmConfig.systemPrompt}
                  onChange={(v) => updateLLMConfig({ systemPrompt: v })}
                  multiline
                />

                <div className="space-y-1.5">
                  <Label>Temperature: {llmConfig.temperature}</Label>
                  <Slider
                    value={[llmConfig.temperature]}
                    onValueChange={([v]) => updateLLMConfig({ temperature: v })}
                    min={0}
                    max={2}
                    step={0.1}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Max Tokens: {llmConfig.maxTokens}</Label>
                  <Slider
                    value={[llmConfig.maxTokens]}
                    onValueChange={([v]) => updateLLMConfig({ maxTokens: v })}
                    min={256}
                    max={8192}
                    step={256}
                  />
                </div>
              </div>
            </Section>
          )}

          {/* Local / Ollama Settings */}
          {llmConfig.mode === "local" && (
            <Section id="ollama" title="Ollama Connection" icon="cpu">
              <div className="space-y-4">
                <Field
                  label="Ollama Endpoint"
                  value={llmConfig.ollamaEndpoint}
                  onChange={(v) => updateLLMConfig({ ollamaEndpoint: v })}
                  placeholder="http://localhost:11434"
                />
                <div className="space-y-1.5">
                  <Label className="text-sm text-muted-foreground">Active Model</Label>
                  <p className="text-sm font-medium">
                    {llmConfig.ollamaModel || "None selected"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Select a model from the Models tab. Make sure Ollama is running.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const res = await fetch(
                          `${llmConfig.ollamaEndpoint.replace(/\/+$/, "")}/api/tags`
                        );
                        if (res.ok) {
                          const data = await res.json();
                          const count = (data.models || []).length;
                          alert(`Ollama is connected! ${count} model(s) available.`);
                        } else {
                          alert(`Ollama returned status ${res.status}`);
                        }
                      } catch (err) {
                        alert(
                          `Cannot connect to Ollama at ${llmConfig.ollamaEndpoint}. Make sure Ollama is running.`
                        );
                      }
                    }}
                  >
                    Test Connection
                  </Button>
                </div>
              </div>
            </Section>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
