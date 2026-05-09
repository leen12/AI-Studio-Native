import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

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
  pocketpalEndpoint: string;
  pocketpalModel: string;
  cloudProvider: "groq" | "openai" | "custom";
  cloudApiKey: string;
  cloudModel: string;
  cloudEndpoint: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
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
  pocketpalStatus: "online" | "offline" | "checking";
  setActiveProject: (p: Project | null) => void;
  setActiveFile: (f: ProjectFile | null) => void;
  createProject: (name: string, type: Project["type"]) => Project;
  updateProject: (p: Project) => void;
  deleteProject: (id: string) => void;
  createFile: (projectId: string, name: string, language: string) => ProjectFile;
  updateFile: (projectId: string, file: ProjectFile) => void;
  deleteFile: (projectId: string, fileId: string) => void;
  sendMessage: (text: string) => Promise<void>;
  clearMessages: () => void;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;
  addFTPConnection: (conn: Omit<FTPConnection, "id">) => void;
  removeFTPConnection: (id: string) => void;
  checkPocketpalStatus: () => Promise<void>;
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
  pocketpalEndpoint: "http://localhost:3000/v1/chat/completions",
  pocketpalModel: "qwen3.5-9B-Genesis.Q4_K_M",
  cloudProvider: "groq",
  cloudApiKey: "",
  cloudModel: "llama-3.3-70b-versatile",
  cloudEndpoint: "https://api.groq.com/openai/v1/chat/completions",
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  temperature: 0.7,
  maxTokens: 2048,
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
  custom: {
    endpoint: "",
    model: "",
  },
};

const TEMPLATES: Record<Project["type"], ProjectFile[]> = {
  web: [
    {
      id: "1",
      name: "index.html",
      path: "/index.html",
      language: "html",
      createdAt: Date.now(),
      updatedAt: Date.now(),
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
      id: "2",
      name: "style.css",
      path: "/style.css",
      language: "css",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: #0d1117; color: #e6edf3; }
h1 { padding: 2rem; }`,
    },
    {
      id: "3",
      name: "app.js",
      path: "/app.js",
      language: "javascript",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      content: `console.log("App loaded!");`,
    },
  ],
  mobile: [
    {
      id: "1",
      name: "App.js",
      path: "/App.js",
      language: "javascript",
      createdAt: Date.now(),
      updatedAt: Date.now(),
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
      id: "1",
      name: "server.js",
      path: "/server.js",
      language: "javascript",
      createdAt: Date.now(),
      updatedAt: Date.now(),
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
      id: "1",
      name: "index.html",
      path: "/index.html",
      language: "html",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      content: `<!DOCTYPE html>
<html>
<head><title>Static Site</title></head>
<body><h1>Welcome</h1></body>
</html>`,
    },
  ],
};

const AppContext = createContext<AppContextType | null>(null);

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeFile, setActiveFile] = useState<ProjectFile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [llmConfig, setLLMConfig] = useState<LLMConfig>(DEFAULT_LLM_CONFIG);
  const [ftpConnections, setFTPConnections] = useState<FTPConnection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pocketpalStatus, setPocketpalStatus] = useState<"online" | "offline" | "checking">("checking");

  useEffect(() => {
    loadData();
    checkPocketpalStatus();
  }, []);

  async function loadData() {
    try {
      const [pStr, mStr, cStr, fStr] = await Promise.all([
        AsyncStorage.getItem("projects"),
        AsyncStorage.getItem("messages"),
        AsyncStorage.getItem("llmConfig"),
        AsyncStorage.getItem("ftpConnections"),
      ]);
      if (pStr) setProjects(JSON.parse(pStr));
      if (mStr) setMessages(JSON.parse(mStr));
      if (cStr) setLLMConfig({ ...DEFAULT_LLM_CONFIG, ...JSON.parse(cStr) });
      if (fStr) setFTPConnections(JSON.parse(fStr));
    } catch {}
  }

  async function saveProjects(p: Project[]) {
    setProjects(p);
    await AsyncStorage.setItem("projects", JSON.stringify(p));
  }

  async function saveMessages(m: Message[]) {
    setMessages(m);
    await AsyncStorage.setItem("messages", JSON.stringify(m.slice(-100)));
  }

  const checkPocketpalStatus = useCallback(async () => {
    setPocketpalStatus("checking");
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:3000/v1/models", {
        signal: ctrl.signal,
      });
      clearTimeout(timeout);
      setPocketpalStatus(res.ok ? "online" : "offline");
    } catch {
      setPocketpalStatus("offline");
    }
  }, []);

  const createProject = useCallback(
    (name: string, type: Project["type"]): Project => {
      const now = Date.now();
      const templateFiles = (TEMPLATES[type] || []).map((f) => ({
        ...f,
        id: genId(),
        createdAt: now,
        updatedAt: now,
      }));
      const p: Project = {
        id: genId(),
        name,
        type,
        createdAt: now,
        updatedAt: now,
        files: templateFiles,
      };
      const next = [p, ...projects];
      saveProjects(next);
      return p;
    },
    [projects]
  );

  const updateProject = useCallback(
    (p: Project) => {
      const next = projects.map((x) => (x.id === p.id ? { ...p, updatedAt: Date.now() } : x));
      saveProjects(next);
      if (activeProject?.id === p.id) setActiveProject({ ...p, updatedAt: Date.now() });
    },
    [projects, activeProject]
  );

  const deleteProject = useCallback(
    (id: string) => {
      const next = projects.filter((x) => x.id !== id);
      saveProjects(next);
      if (activeProject?.id === id) {
        setActiveProject(null);
        setActiveFile(null);
      }
    },
    [projects, activeProject]
  );

  const createFile = useCallback(
    (projectId: string, name: string, language: string): ProjectFile => {
      const ext = name.split(".").pop() ?? "txt";
      const langMap: Record<string, string> = {
        js: "javascript",
        ts: "typescript",
        jsx: "javascript",
        tsx: "typescript",
        html: "html",
        css: "css",
        py: "python",
        json: "json",
        md: "markdown",
      };
      const f: ProjectFile = {
        id: genId(),
        name,
        path: "/" + name,
        content: "",
        language: langMap[ext] ?? language,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const next = projects.map((p) => {
        if (p.id !== projectId) return p;
        return { ...p, files: [...p.files, f], updatedAt: Date.now() };
      });
      saveProjects(next);
      const updated = next.find((p) => p.id === projectId);
      if (updated && activeProject?.id === projectId) setActiveProject(updated);
      return f;
    },
    [projects, activeProject]
  );

  const updateFile = useCallback(
    (projectId: string, file: ProjectFile) => {
      const next = projects.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updatedAt: Date.now(),
          files: p.files.map((f) => (f.id === file.id ? { ...file, updatedAt: Date.now() } : f)),
        };
      });
      saveProjects(next);
      const updated = next.find((p) => p.id === projectId);
      if (updated && activeProject?.id === projectId) setActiveProject(updated);
      if (activeFile?.id === file.id) setActiveFile({ ...file, updatedAt: Date.now() });
    },
    [projects, activeProject, activeFile]
  );

  const deleteFile = useCallback(
    (projectId: string, fileId: string) => {
      const next = projects.map((p) => {
        if (p.id !== projectId) return p;
        return { ...p, files: p.files.filter((f) => f.id !== fileId), updatedAt: Date.now() };
      });
      saveProjects(next);
      const updated = next.find((p) => p.id === projectId);
      if (updated && activeProject?.id === projectId) setActiveProject(updated);
      if (activeFile?.id === fileId) setActiveFile(null);
    },
    [projects, activeProject, activeFile]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const userMsg: Message = {
        id: genId(),
        role: "user",
        content: text,
        timestamp: Date.now(),
        projectId: activeProject?.id,
      };
      const contextMsgs = [...messages, userMsg];
      await saveMessages(contextMsgs);
      setIsLoading(true);

      try {
        let responseText = "";
        const chatPayload = {
          model: llmConfig.mode === "local" ? llmConfig.pocketpalModel : llmConfig.cloudModel,
          messages: [
            { role: "system", content: llmConfig.systemPrompt },
            ...contextMsgs.slice(-20).map((m) => ({ role: m.role, content: m.content })),
          ],
          temperature: llmConfig.temperature,
          max_tokens: llmConfig.maxTokens,
        };

        if (llmConfig.mode === "local") {
          const res = await fetch(llmConfig.pocketpalEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(chatPayload),
          });
          if (!res.ok) {
            const errBody = await res.text().catch(() => "");
            throw new Error(`PocketPal error ${res.status}: ${errBody}`);
          }
          const data = await res.json();
          responseText = data?.choices?.[0]?.message?.content ?? "No response from local model.";
        } else {
          if (!llmConfig.cloudApiKey.trim()) {
            throw new Error("No API key set. Go to Settings → Cloud and enter your API key.");
          }
          const endpoint = llmConfig.cloudEndpoint || CLOUD_PRESETS[llmConfig.cloudProvider]?.endpoint;
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${llmConfig.cloudApiKey}`,
            },
            body: JSON.stringify(chatPayload),
          });
          if (!res.ok) {
            const errBody = await res.text().catch(() => "");
            throw new Error(`${llmConfig.cloudProvider} error ${res.status}: ${errBody}`);
          }
          const data = await res.json();
          responseText = data?.choices?.[0]?.message?.content ?? "No response from cloud model.";
        }

        const assistantMsg: Message = {
          id: genId(),
          role: "assistant",
          content: responseText,
          timestamp: Date.now(),
          projectId: activeProject?.id,
        };
        await saveMessages([...contextMsgs, assistantMsg]);
      } catch (err: unknown) {
        const isLocal = llmConfig.mode === "local";
        const errText = err instanceof Error ? err.message : String(err);
        const hint = isLocal
          ? "Make sure PocketPal is open on your device with the API server enabled."
          : "Check your API key in Settings.";
        const errMsg: Message = {
          id: genId(),
          role: "assistant",
          content: `**Error**\n\n${errText}\n\n${hint}`,
          timestamp: Date.now(),
        };
        await saveMessages([...contextMsgs, errMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, llmConfig, activeProject]
  );

  const clearMessages = useCallback(async () => {
    await saveMessages([]);
  }, []);

  const updateLLMConfig = useCallback(
    async (config: Partial<LLMConfig>) => {
      const next = { ...llmConfig, ...config };
      // Auto-fill endpoint and model when switching providers
      if (config.cloudProvider && config.cloudProvider !== llmConfig.cloudProvider) {
        const preset = CLOUD_PRESETS[config.cloudProvider];
        if (preset) {
          next.cloudEndpoint = preset.endpoint;
          next.cloudModel = preset.model;
        }
      }
      setLLMConfig(next);
      await AsyncStorage.setItem("llmConfig", JSON.stringify(next));
    },
    [llmConfig]
  );

  const addFTPConnection = useCallback(
    async (conn: Omit<FTPConnection, "id">) => {
      const next = [...ftpConnections, { ...conn, id: genId() }];
      setFTPConnections(next);
      await AsyncStorage.setItem("ftpConnections", JSON.stringify(next));
    },
    [ftpConnections]
  );

  const removeFTPConnection = useCallback(
    async (id: string) => {
      const next = ftpConnections.filter((c) => c.id !== id);
      setFTPConnections(next);
      await AsyncStorage.setItem("ftpConnections", JSON.stringify(next));
    },
    [ftpConnections]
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
        pocketpalStatus,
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
        checkPocketpalStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
