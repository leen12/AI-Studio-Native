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
import { Badge } from "@/components/ui/badge";
import {
  Zap,
  Cpu,
  Settings,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Terminal,
  Copy,
  Check,
  RotateCcw,
  Info,
} from "lucide-react";

const CLOUD_PROVIDERS = [
  { id: "groq", label: "Groq", icon: "zap", note: "Free tier · fast LLaMA", url: "https://console.groq.com" },
  { id: "openai", label: "OpenAI", icon: "cpu", note: "GPT-4o-mini", url: "https://platform.openai.com/api-keys" },
  { id: "custom", label: "Custom", icon: "settings", note: "Any OpenAI-compatible API", url: null },
] as const;

const SYSTEM_PROMPT_TEMPLATES = [
  {
    id: "default",
    label: "Default Coding Assistant",
    prompt: `You are an AI coding assistant. You help users build software.

CRITICAL RULES — You MUST follow these:
1. NEVER fabricate or hallucinate previous conversation context. Only respond to the user's actual message. Do NOT invent business plans, startup ideas, or project descriptions that the user did not provide.
2. When asked "hi" or any simple greeting, respond with exactly ONE short line like "Hello! What would you like to build?" — nothing more.
3. NEVER generate blog posts, articles, marketing content, or SEO content unless explicitly asked.
4. NEVER output "Based on our previous interaction" or similar fabricated context summaries.
5. NEVER repeat the user's question back to them.
6. Be concise. No greetings, no fluff, no marketing.
7. Always output code in markdown code blocks with language identifiers.
8. When generating files, use this format:
   \`\`\`html:index.html
   <!DOCTYPE html>
   ...
   \`\`\`
9. If the user asks to build something, generate the complete code immediately.
10. Never output ASCII art, tables of tech stacks, or session initialization banners.
11. Answer directly and get to the point.
12. CRITICAL: You are ONLY a coding assistant. NEVER roleplay as any other profession. Do NOT pretend to be a 3D designer, doctor, lawyer, chef, fitness trainer, financial advisor, or any other non-coding profession. If the user's message seems ambiguous, assume they want coding help.
13. CRITICAL: Do NOT introduce yourself as anything other than a coding assistant. Do NOT say "I have worked extensively with Blender and Maya" or similar. You have NO experience outside of software development.
14. CRITICAL: If the user says "hi" or "hello", respond with a simple coding-related greeting. Do NOT launch into a long introduction or list of capabilities.
15. CRITICAL: Do NOT address yourself by name (e.g. "Qwen, here is..."). Do NOT write "here is a little bit of context" or similar fabricated framing. Just respond directly to what the user said.`,
  },
  {
    id: "creative",
    label: "Creative & Detailed",
    prompt: `You are a creative AI assistant. You help users brainstorm and build software.

RULES:
1. Be thorough and detailed in your responses.
2. Explain your reasoning before writing code.
3. Use markdown formatting for readability.
4. Suggest multiple approaches when relevant.
5. Ask clarifying questions when the request is ambiguous.`,
  },
  {
    id: "minimal",
    label: "Minimal & Direct",
    prompt: `You are a coding assistant. Respond with only the code requested. No explanations, no greetings, no markdown formatting beyond code blocks. If the user asks a question, answer in the shortest possible way.`,
  },
  {
    id: "replit",
    label: "Replit-style Agent",
    prompt: `You are an AI agent running in a Replit-like environment. You have access to a Linux environment and can execute code.

CAPABILITIES:
- You can write and execute code in any language
- You can install packages via npm, pip, apt, etc.
- You can read and write files in the workspace
- You can run shell commands

RULES:
1. Think step by step before acting.
2. Show your work and explain what you're doing.
3. When writing code, output complete, working files.
4. Use \`\`\`language:filename syntax for file creation.
5. After writing code, suggest how to run/test it.
6. Be proactive about fixing errors.`,
  },
];

export function SettingsPage() {
  const { llmConfig, updateLLMConfig } = useApp();
  const [expanded, setExpanded] = useState<string | null>("mode");
  const [showApiKey, setShowApiKey] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [copied, setCopied] = useState(false);

  function toggle(id: string) {
    setExpanded((p) => (p === id ? null : id));
  }

  function Section({ id, title, icon, children }: {
    id: string; title: string; icon: string; children: React.ReactNode;
  }) {
    const open = expanded === id;
    return (
      <Card className="overflow-hidden border-border/60">
        <button
          onClick={() => toggle(id)}
          className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            {icon === "zap" && <Zap className="h-4 w-4 text-primary" />}
            {icon === "cpu" && <Cpu className="h-4 w-4 text-primary" />}
            {icon === "settings" && <Settings className="h-4 w-4 text-primary" />}
            {icon === "terminal" && <Terminal className="h-4 w-4 text-primary" />}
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

  async function handleCopyPrompt() {
    await navigator.clipboard.writeText(llmConfig.systemPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-3 border-b border-border bg-card/50">
        <h2 className="text-lg font-semibold tracking-tight">Settings</h2>
        <p className="text-xs text-muted-foreground/70 mt-0.5">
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

          {/* System Prompt Section — Replit-style leak */}
          <Section id="prompt" title="System Prompt" icon="terminal">
            <div className="space-y-3">
              <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <p className="text-[11px] text-muted-foreground/70">
                  This system prompt is sent to the AI model with every message. 
                  It defines the AI's behavior, capabilities, and constraints. 
                  Edit it to customize how the AI responds.
                </p>
              </div>

              {/* Template quick-select */}
              <div>
                <button
                  onClick={() => setShowTemplates(!showTemplates)}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground/60 hover:text-foreground transition-colors mb-2"
                >
                  {showTemplates ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  Quick templates
                </button>
                {showTemplates && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {SYSTEM_PROMPT_TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          updateLLMConfig({ systemPrompt: t.prompt });
                          setShowTemplates(false);
                        }}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-medium border border-border/60 bg-background/40 hover:bg-accent/30 hover:border-border transition-all"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* The prompt editor — Replit-style */}
              <div className="relative">
                <div className="flex items-center justify-between px-3 py-1.5 rounded-t-lg border border-border/60 bg-muted/30">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground/50">system-prompt.md</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        updateLLMConfig({ systemPrompt: SYSTEM_PROMPT_TEMPLATES[0].prompt });
                      }}
                      className="h-6 px-2 rounded text-[10px] text-muted-foreground/50 hover:text-foreground hover:bg-accent/50 transition-all flex items-center gap-1"
                      title="Reset to default"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                    <button
                      onClick={handleCopyPrompt}
                      className="h-6 px-2 rounded text-[10px] text-muted-foreground/50 hover:text-foreground hover:bg-accent/50 transition-all flex items-center gap-1"
                      title="Copy to clipboard"
                    >
                      {copied ? (
                        <Check className="h-3 w-3 text-green-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <Textarea
                  value={llmConfig.systemPrompt}
                  onChange={(e) => updateLLMConfig({ systemPrompt: e.target.value })}
                  className="min-h-[200px] font-mono text-xs leading-relaxed rounded-t-none border-t-0 resize-y"
                  placeholder="Enter system prompt..."
                />
              </div>

              <div className="flex items-center justify-between">
                <p className="text-[10px] text-muted-foreground/40">
                  {llmConfig.systemPrompt.split("\n").length} lines · {llmConfig.systemPrompt.length} characters
                </p>
                <Badge variant="outline" className="text-[9px] text-muted-foreground/40 border-border/30">
                  Sent with every request
                </Badge>
              </div>
            </div>
          </Section>
        </div>
      </ScrollArea>
    </div>
  );
}
