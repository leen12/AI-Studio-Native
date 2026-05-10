import React, { useState, useEffect, useCallback } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  Cpu,
  Download,
  Trash2,
  Play,
  Square,
  RefreshCw,
  Search,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface OllamaModel {
  name: string;
  size: number;
  digest?: string;
  modified_at?: string;
  details?: {
    parameter_size?: string;
    quantization_level?: string;
    family?: string;
  };
}

interface PullProgress {
  status: string;
  completed?: number;
  total?: number;
  digest?: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "Unknown";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatParamSize(size: string | undefined): string {
  if (!size) return "";
  return size;
}

export function ModelsPage() {
  const { llmConfig, updateLLMConfig } = useApp();
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pulling, setPulling] = useState<string | null>(null);
  const [pullProgress, setPullProgress] = useState<PullProgress | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const ollamaEndpoint = llmConfig.ollamaEndpoint.replace(/\/+$/, "");

  const fetchModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${ollamaEndpoint}/api/tags`);
      if (!res.ok) throw new Error(`Ollama returned ${res.status}`);
      const data = await res.json();
      setModels(data.models || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch models");
      setModels([]);
    } finally {
      setLoading(false);
    }
  }, [ollamaEndpoint]);

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  async function handlePull(modelName: string) {
    setPulling(modelName);
    setPullProgress(null);
    try {
      const res = await fetch(`${ollamaEndpoint}/api/pull`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: modelName, stream: true }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Pull failed: ${errText}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const progress: PullProgress = JSON.parse(line);
            setPullProgress(progress);
          } catch {}
        }
      }

      // Refresh model list after pull completes
      await fetchModels();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pull failed");
    } finally {
      setPulling(null);
      setPullProgress(null);
    }
  }

  async function handleDelete(modelName: string) {
    try {
      const res = await fetch(`${ollamaEndpoint}/api/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: modelName }),
      });
      if (!res.ok) throw new Error(`Delete returned ${res.status}`);
      await fetchModels();
      // If the deleted model was selected, reset selection
      if (llmConfig.ollamaModel === modelName) {
        const remaining = models.filter((m) => m.name !== modelName);
        if (remaining.length > 0) {
          updateLLMConfig({ ollamaModel: remaining[0].name });
        } else {
          updateLLMConfig({ ollamaModel: "" });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function handleSelect(modelName: string) {
    updateLLMConfig({ ollamaModel: modelName, mode: "local" });
  }

  const pullProgressPercent =
    pullProgress?.completed && pullProgress?.total
      ? Math.round((pullProgress.completed / pullProgress.total) * 100)
      : pullProgress?.status === "success"
        ? 100
        : 0;

  const filteredModels = searchQuery
    ? models.filter((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : models;

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-3 border-b border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Models</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage Ollama models on your local machine
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchModels}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Connection status */}
      <div className="px-6 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium">Ollama:</span>
          <code className="px-1.5 py-0.5 rounded bg-muted text-foreground text-[11px]">
            {ollamaEndpoint}
          </code>
          {error ? (
            <span className="flex items-center gap-1 text-destructive">
              <AlertCircle className="h-3 w-3" /> {error}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-green-500">
              <CheckCircle2 className="h-3 w-3" /> Connected ({models.length} models)
            </span>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="px-6 py-3 border-b border-border">
        <div className="relative max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search models..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-sm"
          />
        </div>
      </div>

      {/* Pull progress */}
      {pulling && pullProgress && (
        <div className="px-6 py-3 border-b border-border bg-primary/5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium flex items-center gap-1.5">
              <Download className="h-3.5 w-3.5 animate-bounce" />
              Pulling {pulling}
            </span>
            <span className="text-xs text-muted-foreground">
              {pullProgress.status === "success"
                ? "Complete!"
                : pullProgressPercent > 0
                  ? `${pullProgressPercent}%`
                  : pullProgress.status}
            </span>
          </div>
          {pullProgressPercent > 0 && pullProgressPercent < 100 && (
            <Progress value={pullProgressPercent} className="h-1.5" />
          )}
          {pullProgress.status === "success" && (
            <p className="text-xs text-green-500 mt-1">Model downloaded successfully</p>
          )}
        </div>
      )}

      <ScrollArea className="flex-1 p-6">
        {loading && models.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Cpu className="h-8 w-8 text-primary animate-pulse" />
            </div>
            <h3 className="text-lg font-medium mb-2">Connecting to Ollama...</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Make sure Ollama is running at {ollamaEndpoint}
            </p>
          </div>
        ) : filteredModels.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Cpu className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-2">
              {searchQuery ? "No models match your search" : "No models found"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mb-4">
              {searchQuery
                ? "Try a different search term"
                : "Pull a model from Ollama's library to get started"}
            </p>
            {!searchQuery && (
              <div className="flex flex-wrap gap-2 justify-center">
                {["qwen2.5-coder:7b", "llama3.2:3b", "deepseek-coder-v2:latest", "mistral:latest"].map(
                  (name) => (
                    <Button
                      key={name}
                      variant="outline"
                      size="sm"
                      onClick={() => handlePull(name)}
                      disabled={pulling === name}
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Pull {name}
                    </Button>
                  )
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredModels.map((model) => {
              const isSelected = llmConfig.ollamaModel === model.name;
              const isPulling = pulling === model.name;
              return (
                <Card
                  key={model.name}
                  className={`p-4 transition-colors ${
                    isSelected ? "ring-1 ring-primary" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Cpu
                          className={`h-5 w-5 flex-shrink-0 ${
                            isSelected ? "text-primary" : "text-muted-foreground"
                          }`}
                        />
                        <div className="min-w-0">
                          <h4 className="font-medium text-sm truncate">{model.name}</h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">
                              {formatBytes(model.size)}
                            </span>
                            {model.details?.parameter_size && (
                              <>
                                <span className="text-xs text-muted-foreground">·</span>
                                <span className="text-xs text-muted-foreground">
                                  {formatParamSize(model.details.parameter_size)}
                                </span>
                              </>
                            )}
                            {model.details?.quantization_level && (
                              <>
                                <span className="text-xs text-muted-foreground">·</span>
                                <Badge variant="outline" className="text-[10px] px-1 py-0">
                                  {model.details.quantization_level}
                                </Badge>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 ml-3 flex-shrink-0">
                      {isPulling ? (
                        <div className="w-24">
                          <Progress
                            value={
                              pullProgressPercent > 0 && pullProgressPercent < 100
                                ? pullProgressPercent
                                : pullProgress?.status === "success"
                                  ? 100
                                  : 0
                            }
                            className="h-1.5"
                          />
                        </div>
                      ) : (
                        <>
                          <Button
                            variant={isSelected ? "default" : "outline"}
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => handleSelect(model.name)}
                          >
                            {isSelected ? (
                              <><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Active</>
                            ) : (
                              <><Play className="h-3.5 w-3.5 mr-1" /> Use</>
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => handleDelete(model.name)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Quick pull section */}
        {models.length > 0 && (
          <div className="mt-6 pt-4 border-t border-border">
            <h4 className="text-sm font-medium mb-3">Pull a new model</h4>
            <div className="flex flex-wrap gap-2">
              {[
                "qwen2.5-coder:7b",
                "llama3.2:3b",
                "llama3.2:1b",
                "deepseek-coder-v2:latest",
                "mistral:latest",
                "codellama:7b",
                "phi3:mini",
                "gemma2:2b",
              ].map((name) => {
                const alreadyHave = models.some((m) => m.name === name);
                const isPullingThis = pulling === name;
                return (
                  <Button
                    key={name}
                    variant="outline"
                    size="sm"
                    className="text-xs h-7"
                    onClick={() => handlePull(name)}
                    disabled={alreadyHave || isPullingThis}
                    title={alreadyHave ? "Already downloaded" : `Pull ${name}`}
                  >
                    {isPullingThis ? (
                      <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                    ) : alreadyHave ? (
                      <CheckCircle2 className="h-3 w-3 mr-1 text-green-500" />
                    ) : (
                      <Download className="h-3 w-3 mr-1" />
                    )}
                    {name}
                  </Button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Find more models at{" "}
              <a
                href="https://ollama.com/library"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline inline-flex items-center gap-0.5"
              >
                ollama.com/library <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
