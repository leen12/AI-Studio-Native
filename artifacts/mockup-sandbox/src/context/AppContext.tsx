import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { genId } from "@/lib/utils";

export interface Project {
  id: string;
  name: string;
  type: "web" | "mobile" | "api" | "static";
  createdAt: number;
  updatedAt: number;
  files: ProjectFile[];
  description?: string;
}

export interface ProjectFile {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  projectId?: string;
}

export interface LLMConfig {
  mode: "local" | "cloud";
  cloudProvider: "groq" | "openai" | "custom";
  cloudApiKey: string;
  cloudModel: string;
  cloudEndpoint: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  // Ollama-specific settings
  ollamaEndpoint: string;
  ollamaModel: string;
}

export interface FTPConnection {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
  protocol: "ftp" | "sftp" | "webdav";
  remotePath: string;
}

interface AppContextType {
  projects: Project[];
  activeProject: Project | null;
  activeFile: ProjectFile | null;
  messages: Message[];
  llmConfig: LLMConfig;
  ftpConnections: FTPConnection[];
  isLoading: boolean;
  setActiveProject: (p: Project | null) => void;
  setActiveFile: (f: ProjectFile | null) => void;
  createProject: (name: string, type: Project["type"]) => Project;
  updateProject: (p: Project) => void;
  deleteProject: (id: string) => void;
  createFile: (projectId: string, name: string, language: string) => ProjectFile;
  updateFile: (projectId: string, file: ProjectFile) => void;
  deleteFile: (projectId: string, fileId: string) => void;
  sendMessage: (
    text: string,
    opts?: {
      onToken?: (token: string) => void;
      runInference?: (prompt: string, onToken: (t: string) => void, opts?: any) => Promise<string>;
      loadedModelName?: string;
    }
  ) => Promise<void>;
  clearMessages: () => void;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;
  addFTPConnection: (conn: Omit<FTPConnection, "id">) => void;
  removeFTPConnection: (id: string) => void;
}

const DEFAULT_SYSTEM_PROMPT = `You are WorkshopAI, an elite mobile development assistant. You help users build apps, websites, and APIs on their Android device.

Your capabilities:
- Generate production-grade code (React Native, HTML/CSS/JS, Node.js, Python)
- Debug and fix code issues
- Explain technical concepts clearly
- Suggest architecture improvements
- Help with FTP/SFTP deployments

Always format code responses with proper markdown code blocks and language identifiers.
Keep responses concise and actionable. When generating files, clearly label each file.`;

const DEFAULT_LLM_CONFIG: LLMConfig = {
  mode: "local",
  cloudProvider: "groq",
  cloudApiKey: "",
  cloudModel: "llama-3.3-70b-versatile",
  cloudEndpoint: "https://api.groq.com/openai/v1/chat/completions",
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  temperature: 0.7,
  maxTokens: 2048,
  ollamaEndpoint: "http://localhost:11434",
  ollamaModel: "qwen3.5-9b-uncensored",
};

const CLOUD_PRESETS: Record<string, { endpoint: string; model: string }> = {
  groq: {
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    model: "llama-3.3-70b-versatile",
  },
  openai: {
    endpoint: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o-mini",
  },
  custom: { endpoint: "", model: "" },
};

const TEMPLATES: Record<Project["type"], ProjectFile[]> = {
  web: [
    {
      id: "1", name: "index.html", path: "/index.html", language: "html",
      createdAt: Date.now(), updatedAt: Date.now(),
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My App</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello World</h1>
  <script src="app.js"></script>
</body>
</html>`,
    },
    {
      id: "2", name: "style.css", path: "/style.css", language: "css",
      createdAt: Date.now(), updatedAt: Date.now(),
      content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: #0d1117; color: #e6edf3; }
h1 { padding: 2rem; }`,
    },
    {
      id: "3", name: "app.js", path: "/app.js", language: "javascript",
      createdAt: Date.now(), updatedAt: Date.now(),
      content: `console.log("App loaded!");`,
    },
  ],
  mobile: [
    {
      id: "1", name: "App.js", path: "/App.js", language: "javascript",
      createdAt: Date.now(), updatedAt: Date.now(),
      content: `import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Hello from React Native!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0d1117' },
  text: { color: '#e6edf3', fontSize: 18 },
});`,
    },
  ],
  api: [
    {
      id: "1", name: "server.js", path: "/server.js", language: "javascript",
      createdAt: Date.now(), updatedAt: Date.now(),
      content: `const express = require('express');
const app = express();
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'API is running' }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(\`Server running on port \${PORT}\`));`,
    },
  ],
  static: [
    {
      id: "1", name: "index.html", path: "/index.html", language: "html",
      createdAt: Date.now(), updatedAt: Date.now(),
      content: `<!DOCTYPE html>
<html>
<head><title>Static Site</title></head>
<body><h1>Welcome</h1></body>
</html>`,
    },
  ],
};

const AppContext = createContext<AppContextType | null>(null);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(() => loadFromStorage("projects", []));
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeFile, setActiveFile] = useState<ProjectFile | null>(null);
  const [messages, setMessages] = useState<Message[]>(() => loadFromStorage("messages", []));
  const [llmConfig, setLLMConfig] = useState<LLMConfig>(() => ({
    ...DEFAULT_LLM_CONFIG,
    ...loadFromStorage("llmConfig", {}),
  }));
  const [ftpConnections, setFTPConnections] = useState<FTPConnection[]>(() => loadFromStorage("ftpConnections", []));
  const [isLoading, setIsLoading] = useState(false);

  // Persist state changes
  useEffect(() => { saveToStorage("projects", projects); }, [projects]);
  useEffect(() => { saveToStorage("messages", messages.slice(-100)); }, [messages]);
  useEffect(() => { saveToStorage("llmConfig", llmConfig); }, [llmConfig]);
  useEffect(() => { saveToStorage("ftpConnections", ftpConnections); }, [ftpConnections]);

  const createProject = useCallback(
    (name: string, type: Project["type"]): Project => {
      const now = Date.now();
      const p: Project = {
        id: genId(), name, type, createdAt: now, updatedAt: now,
        files: (TEMPLATES[type] || []).map((f) => ({ ...f, id: genId(), createdAt: now, updatedAt: now })),
      };
      setProjects((prev) => [p, ...prev]);
      return p;
    },
    []
  );

  const updateProject = useCallback(
    (p: Project) => {
      setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...p, updatedAt: Date.now() } : x)));
      setActiveProject((curr) => (curr?.id === p.id ? { ...p, updatedAt: Date.now() } : curr));
    },
    []
  );

  const deleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => prev.filter((x) => x.id !== id));
      setActiveProject((curr) => (curr?.id === id ? null : curr));
      setActiveFile((curr) => (curr ? null : curr));
    },
    []
  );

  const createFile = useCallback(
    (projectId: string, name: string, language: string): ProjectFile => {
      const ext = name.split(".").pop() ?? "txt";
      const langMap: Record<string, string> = {
        js: "javascript", ts: "typescript", jsx: "javascript", tsx: "typescript",
        html: "html", css: "css", py: "python", json: "json", md: "markdown",
      };
      const f: ProjectFile = {
        id: genId(), name, path: "/" + name, content: "",
        language: langMap[ext] ?? language, createdAt: Date.now(), updatedAt: Date.now(),
      };
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId ? p : { ...p, files: [...p.files, f], updatedAt: Date.now() }
        )
      );
      setActiveProject((curr) => (curr?.id === projectId ? { ...curr, files: [...curr.files, f], updatedAt: Date.now() } : curr));
      return f;
    },
    []
  );

  const updateFile = useCallback(
    (projectId: string, file: ProjectFile) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : { ...p, files: p.files.map((f) => (f.id === file.id ? file : f)), updatedAt: Date.now() }
        )
      );
      setActiveProject((curr) =>
        curr?.id === projectId
          ? { ...curr, files: curr.files.map((f) => (f.id === file.id ? file : f)), updatedAt: Date.now() }
          : curr
      );
    },
    []
  );

  const deleteFile = useCallback(
    (projectId: string, fileId: string) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : { ...p, files: p.files.filter((f) => f.id !== fileId), updatedAt: Date.now() }
        )
      );
      setActiveProject((curr) =>
        curr?.id === projectId
          ? { ...curr, files: curr.files.filter((f) => f.id !== fileId), updatedAt: Date.now() }
          : curr
      );
    },
    []
  );

  const sendMessage = useCallback(
    async (
      text: string,
      opts?: {
        onToken?: (token: string) => void;
        runInference?: (prompt: string, onToken: (t: string) => void, opts?: any) => Promise<string>;
        loadedModelName?: string;
      }
    ) => {
      const userMsg: Message = {
        id: genId(), role: "user", content: text, timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        if (llmConfig.mode === "cloud" && llmConfig.cloudApiKey) {
          // Cloud inference via API
          const preset = CLOUD_PRESETS[llmConfig.cloudProvider];
          const endpoint = llmConfig.cloudEndpoint || preset?.endpoint || "";
          const model = llmConfig.cloudModel || preset?.model || "";

          const history = messages
            .concat(userMsg)
            .slice(-20)
            .map((m) => ({ role: m.role, content: m.content }));

          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${llmConfig.cloudApiKey}`,
            },
            body: JSON.stringify({
              model,
              messages: [
                { role: "system", content: llmConfig.systemPrompt },
                ...history,
              ],
              temperature: llmConfig.temperature,
              max_tokens: llmConfig.maxTokens,
              stream: false,
            }),
          });

          if (!res.ok) {
            throw new Error(`API error: ${res.status} ${await res.text()}`);
          }

          const data = await res.json();
          const reply = data.choices?.[0]?.message?.content || "No response";

          const assistantMsg: Message = {
            id: genId(), role: "assistant", content: reply, timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, assistantMsg]);
        } else if (llmConfig.mode === "local") {
          // Ollama local inference via its OpenAI-compatible API
          const endpoint = `${llmConfig.ollamaEndpoint.replace(/\/+$/, "")}/v1/chat/completions`;
          const model = llmConfig.ollamaModel;

          const history = messages
            .concat(userMsg)
            .slice(-20)
            .map((m) => ({ role: m.role, content: m.content }));

          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model,
              messages: [
                { role: "system", content: llmConfig.systemPrompt },
                ...history,
              ],
              temperature: llmConfig.temperature,
              max_tokens: llmConfig.maxTokens,
              stream: false,
            }),
          });

          if (!res.ok) {
            const errText = await res.text();
            throw new Error(`Ollama error (${res.status}): ${errText}`);
          }

          const data = await res.json();
          const reply = data.choices?.[0]?.message?.content || "No response";

          const assistantMsg: Message = {
            id: genId(), role: "assistant", content: reply, timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, assistantMsg]);
        } else {
          // Fallback: echo
          const assistantMsg: Message = {
            id: genId(), role: "assistant",
            content: `You said: "${text}"\n\nTo get AI responses, configure an API key in Settings (Cloud mode) or connect to Ollama for local inference.`,
            timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, assistantMsg]);
        }
      } catch (err) {
        const errorMsg: Message = {
          id: genId(), role: "assistant",
          content: `Error: ${err instanceof Error ? err.message : String(err)}`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, llmConfig]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const updateLLMConfig = useCallback(
    (config: Partial<LLMConfig>) => {
      setLLMConfig((prev) => {
        const next = { ...prev, ...config };
        // Auto-fill preset when provider changes
        if (config.cloudProvider && config.cloudProvider !== "custom") {
          const preset = CLOUD_PRESETS[config.cloudProvider];
          if (preset) {
            next.cloudEndpoint = preset.endpoint;
            next.cloudModel = preset.model;
          }
        }
        return next;
      });
    },
    []
  );

  const addFTPConnection = useCallback(
    (conn: Omit<FTPConnection, "id">) => {
      const newConn: FTPConnection = { ...conn, id: genId() };
      setFTPConnections((prev) => [...prev, newConn]);
    },
    []
  );

  const removeFTPConnection = useCallback(
    (id: string) => {
      setFTPConnections((prev) => prev.filter((c) => c.id !== id));
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        projects,
        activeProject,
        activeFile,
        messages,
        llmConfig,
        ftpConnections,
        isLoading,
        setActiveProject,
        setActiveFile,
        createProject,
        updateProject,
        deleteProject,
        createFile,
        updateFile,
        deleteFile,
        sendMessage,
        clearMessages,
        updateLLMConfig,
        addFTPConnection,
        removeFTPConnection,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
