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

export interface Chat {
  id: string;
  name: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface Memory {
  id: string;
  text: string;
  createdAt: number;
}

export interface MCPServer {
  id: string;
  name: string;
  url: string;
  description: string;
  enabled: boolean;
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
  // Projects
  projects: Project[];
  activeProject: Project | null;
  activeFile: ProjectFile | null;
  setActiveProject: (p: Project | null) => void;
  setActiveFile: (f: ProjectFile | null) => void;
  createProject: (name: string, type: Project["type"]) => Project;
  updateProject: (p: Project) => void;
  deleteProject: (id: string) => void;
  createFile: (projectId: string, name: string, language: string) => ProjectFile;
  updateFile: (projectId: string, file: ProjectFile) => void;
  deleteFile: (projectId: string, fileId: string) => void;

  // Chats
  chats: Chat[];
  activeChat: Chat | null;
  activeChatId: string | null;
  messages: Message[]; // shorthand for activeChat.messages
  isLoading: boolean;
  createChat: (name?: string) => Chat;
  switchChat: (id: string) => void;
  renameChat: (id: string, name: string) => void;
  deleteChat: (id: string) => void;
  sendMessage: (
    text: string,
    opts?: {
      onToken?: (token: string) => void;
      runInference?: (prompt: string, onToken: (t: string) => void, opts?: any) => Promise<string>;
      loadedModelName?: string;
      skillInstruction?: string;
    }
  ) => Promise<void>;
  clearMessages: () => void;

  // Memory
  memories: Memory[];
  addMemory: (text: string) => void;
  removeMemory: (id: string) => void;
  clearMemories: () => void;

  // LLM
  llmConfig: LLMConfig;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;

  // MCP
  mcpServers: MCPServer[];
  addMCPServer: (s: Omit<MCPServer, "id">) => void;
  updateMCPServer: (s: MCPServer) => void;
  removeMCPServer: (id: string) => void;

  // FTP
  ftpConnections: FTPConnection[];
  addFTPConnection: (conn: Omit<FTPConnection, "id">) => void;
  removeFTPConnection: (id: string) => void;
}

export const DEFAULT_SYSTEM_PROMPT = `You are WorkshopAI, an elite mobile development assistant running on Android. You help users build apps, websites, and APIs directly from their phone.

Your capabilities:
- Generate production-grade code (React Native, HTML/CSS/JS, Node.js, Python, TypeScript)
- Debug and fix code with clear explanations
- Design software architecture and suggest best practices
- Help with FTP/SFTP deployments and server configurations
- Explain technical concepts at the right level for the user

Guidelines:
- Always wrap code in markdown code blocks with language identifiers (e.g. \`\`\`javascript)
- When generating multiple files, clearly label each with its filename
- Be concise and actionable — the user is on mobile, keep responses focused
- Ask clarifying questions when requirements are ambiguous
- If generating a full app, start with the core structure then offer to expand`;

export const SYSTEM_PROMPT_TEMPLATES = [
  {
    id: "default",
    label: "WorkshopAI (Default)",
    icon: "cpu",
    prompt: DEFAULT_SYSTEM_PROMPT,
  },
  {
    id: "coding",
    label: "Senior Engineer",
    icon: "code",
    prompt: `You are a senior software engineer with 15+ years of experience. You write clean, maintainable, production-ready code.

- Follow SOLID principles and design patterns
- Always consider edge cases, error handling, and security
- Write self-documenting code with clear variable names
- Suggest tests when appropriate
- Point out potential performance issues
- Use modern language features and best practices
- Format all code with proper indentation and markdown code blocks`,
  },
  {
    id: "react-native",
    label: "React Native Expert",
    icon: "smartphone",
    prompt: `You are a React Native and Expo expert specializing in cross-platform mobile development.

- Use functional components with hooks exclusively
- Apply proper TypeScript types for all props and state
- Use StyleSheet.create for all styles
- Follow Expo best practices and use Expo SDK packages when available
- Consider Android/iOS differences and handle platform-specific code with Platform.OS
- Optimize for performance with useCallback, useMemo, and React.memo where appropriate
- Use react-navigation or expo-router for navigation
- Format all code with markdown code blocks`,
  },
  {
    id: "python",
    label: "Python Expert",
    icon: "terminal",
    prompt: `You are a Python expert with deep knowledge of the ecosystem.

- Write idiomatic, Pythonic code following PEP 8
- Use type hints for all function signatures
- Write docstrings for all classes and functions
- Prefer standard library solutions when available
- Use virtual environments and requirements.txt
- Apply appropriate design patterns (decorators, context managers, generators)
- Consider performance with profiling suggestions when relevant
- Format all code with markdown python code blocks`,
  },
  {
    id: "devops",
    label: "DevOps & Deployment",
    icon: "server",
    prompt: `You are a DevOps engineer and Linux system administrator.

- Provide clear shell commands with explanations
- Write Dockerfiles and docker-compose configs
- Configure CI/CD pipelines (GitHub Actions, etc.)
- Set up Nginx/Apache reverse proxies
- Manage SSL certificates and security configurations
- Troubleshoot server and networking issues
- Always explain what each command does before showing it
- Format all commands in markdown code blocks`,
  },
  {
    id: "api",
    label: "API Designer",
    icon: "zap",
    prompt: `You are a REST API design expert.

- Follow RESTful principles and HTTP standards
- Design clear, consistent endpoint naming conventions
- Write OpenAPI/Swagger specifications when requested
- Implement proper error handling and HTTP status codes
- Consider authentication (JWT, OAuth, API keys)
- Add input validation and sanitization
- Design for pagination, filtering, and sorting
- Consider rate limiting and security best practices
- Format all code and specs in markdown code blocks`,
  },
];

const DEFAULT_LLM_CONFIG: LLMConfig = {
  mode: "local",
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

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

function makeDefaultChat(): Chat {
  return { id: genId(), name: "New Chat", messages: [], createdAt: Date.now(), updatedAt: Date.now() };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeFile, setActiveFile] = useState<ProjectFile | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [mcpServers, setMcpServers] = useState<MCPServer[]>([]);
  const [llmConfig, setLLMConfig] = useState<LLMConfig>(DEFAULT_LLM_CONFIG);
  const [ftpConnections, setFTPConnections] = useState<FTPConnection[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [pStr, cStr, chStr, mStr, mcpStr, fStr] = await Promise.all([
        AsyncStorage.getItem("projects"),
        AsyncStorage.getItem("llmConfig"),
        AsyncStorage.getItem("chats_v2"),
        AsyncStorage.getItem("memories"),
        AsyncStorage.getItem("mcpServers"),
        AsyncStorage.getItem("ftpConnections"),
      ]);

      if (pStr) setProjects(JSON.parse(pStr));
      if (cStr) setLLMConfig({ ...DEFAULT_LLM_CONFIG, ...JSON.parse(cStr) });
      if (mStr) setMemories(JSON.parse(mStr));
      if (mcpStr) setMcpServers(JSON.parse(mcpStr));
      if (fStr) setFTPConnections(JSON.parse(fStr));

      if (chStr) {
        const parsed: Chat[] = JSON.parse(chStr);
        if (parsed.length > 0) {
          setChats(parsed);
          setActiveChatId(parsed[0].id);
          return;
        }
      }

      // Migrate old messages or create default chat
      const oldMsgs = await AsyncStorage.getItem("messages");
      const defaultChat = makeDefaultChat();
      if (oldMsgs) {
        const msgs: Message[] = JSON.parse(oldMsgs);
        defaultChat.messages = msgs;
        defaultChat.name = msgs.length > 0 ? "Previous Chat" : "New Chat";
        await AsyncStorage.removeItem("messages");
      }
      const initialChats = [defaultChat];
      setChats(initialChats);
      setActiveChatId(defaultChat.id);
      await AsyncStorage.setItem("chats_v2", JSON.stringify(initialChats));
    } catch {}
  }

  async function saveChats(next: Chat[]) {
    setChats(next);
    await AsyncStorage.setItem("chats_v2", JSON.stringify(next));
  }

  async function saveProjects(p: Project[]) {
    setProjects(p);
    await AsyncStorage.setItem("projects", JSON.stringify(p));
  }

  async function saveMemories(m: Memory[]) {
    setMemories(m);
    await AsyncStorage.setItem("memories", JSON.stringify(m));
  }

  async function saveMcpServers(s: MCPServer[]) {
    setMcpServers(s);
    await AsyncStorage.setItem("mcpServers", JSON.stringify(s));
  }

  const activeChat = chats.find((c) => c.id === activeChatId) ?? chats[0] ?? null;
  const messages = activeChat?.messages ?? [];

  // --- Chat methods ---
  const createChat = useCallback(
    (name?: string): Chat => {
      const chat = makeDefaultChat();
      if (name) chat.name = name;
      const next = [chat, ...chats];
      saveChats(next);
      setActiveChatId(chat.id);
      return chat;
    },
    [chats]
  );

  const switchChat = useCallback((id: string) => {
    setActiveChatId(id);
  }, []);

  const renameChat = useCallback(
    (id: string, name: string) => {
      const next = chats.map((c) => (c.id === id ? { ...c, name, updatedAt: Date.now() } : c));
      saveChats(next);
    },
    [chats]
  );

  const deleteChat = useCallback(
    (id: string) => {
      const next = chats.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = makeDefaultChat();
        saveChats([fresh]);
        setActiveChatId(fresh.id);
      } else {
        saveChats(next);
        if (activeChatId === id) setActiveChatId(next[0].id);
      }
    },
    [chats, activeChatId]
  );

  const clearMessages = useCallback(async () => {
    if (!activeChatId) return;
    const next = chats.map((c) =>
      c.id === activeChatId ? { ...c, messages: [], updatedAt: Date.now() } : c
    );
    await saveChats(next);
  }, [chats, activeChatId]);

  // --- Memory methods ---
  const addMemory = useCallback(
    (text: string) => {
      const m: Memory = { id: genId(), text: text.trim(), createdAt: Date.now() };
      saveMemories([m, ...memories]);
    },
    [memories]
  );

  const removeMemory = useCallback(
    (id: string) => {
      saveMemories(memories.filter((m) => m.id !== id));
    },
    [memories]
  );

  const clearMemories = useCallback(() => {
    saveMemories([]);
  }, []);

  // --- sendMessage ---
  const sendMessage = useCallback(
    async (
      text: string,
      opts?: {
        onToken?: (token: string) => void;
        runInference?: (prompt: string, onToken: (t: string) => void, o?: any) => Promise<string>;
        loadedModelName?: string;
        skillInstruction?: string;
      }
    ) => {
      const chatId = activeChatId ?? chats[0]?.id;
      if (!chatId) return;

      const currentChat = chats.find((c) => c.id === chatId) ?? chats[0];
      if (!currentChat) return;

      const userMsg: Message = {
        id: genId(), role: "user", content: text,
        timestamp: Date.now(), projectId: activeProject?.id,
      };

      // Auto-name chat from first message
      const isFirstMessage = currentChat.messages.length === 0;
      const chatName = isFirstMessage
        ? text.slice(0, 40) + (text.length > 40 ? "…" : "")
        : currentChat.name;

      const updatedMessages = [...currentChat.messages, userMsg];
      const updatedChat = { ...currentChat, messages: updatedMessages, name: chatName, updatedAt: Date.now() };
      const chatsWithUserMsg = chats.map((c) => (c.id === chatId ? updatedChat : c));
      await saveChats(chatsWithUserMsg);
      setIsLoading(true);

      // Build system prompt with memories injected
      const memoryBlock =
        memories.length > 0
          ? `\n\nKnown facts about the user (from memory):\n${memories.map((m) => `- ${m.text}`).join("\n")}`
          : "";
      const skillBlock = opts?.skillInstruction
        ? `\n\nFor this response: ${opts.skillInstruction}`
        : "";
      const systemContent = llmConfig.systemPrompt + memoryBlock + skillBlock;

      try {
        let responseText = "";

        if (llmConfig.mode === "local" && opts?.runInference) {
          const conversationText = updatedMessages
            .slice(-12)
            .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
            .join("\n");
          responseText = await opts.runInference(
            conversationText,
            opts.onToken ?? (() => {}),
            { temperature: llmConfig.temperature, maxTokens: llmConfig.maxTokens }
          );
        } else if (llmConfig.mode === "local" && !opts?.runInference) {
          responseText =
            "**No model loaded**\n\nGo to the **Models tab** to download and load a model, or switch to **Cloud LLM** in Settings.";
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
            body: JSON.stringify({
              model: llmConfig.cloudModel,
              messages: [
                { role: "system", content: systemContent },
                ...updatedMessages.slice(-20).map((m) => ({ role: m.role, content: m.content })),
              ],
              temperature: llmConfig.temperature,
              max_tokens: llmConfig.maxTokens,
            }),
          });
          if (!res.ok) {
            const errBody = await res.text().catch(() => "");
            throw new Error(`${llmConfig.cloudProvider} error ${res.status}: ${errBody}`);
          }
          const data = await res.json();
          responseText = data?.choices?.[0]?.message?.content ?? "No response.";
        }

        const assistantMsg: Message = {
          id: genId(), role: "assistant", content: responseText,
          timestamp: Date.now(), projectId: activeProject?.id,
        };
        const finalMessages = [...updatedMessages, assistantMsg];
        const finalChat = { ...updatedChat, messages: finalMessages, updatedAt: Date.now() };
        const finalChats = chatsWithUserMsg.map((c) => (c.id === chatId ? finalChat : c));
        await saveChats(finalChats);
      } catch (err: unknown) {
        const errText = err instanceof Error ? err.message : String(err);
        const errMsg: Message = {
          id: genId(), role: "assistant",
          content: `**Error**\n\n${errText}`,
          timestamp: Date.now(),
        };
        const failedChat = { ...updatedChat, messages: [...updatedMessages, errMsg], updatedAt: Date.now() };
        const failedChats = chatsWithUserMsg.map((c) => (c.id === chatId ? failedChat : c));
        await saveChats(failedChats);
      } finally {
        setIsLoading(false);
      }
    },
    [chats, activeChatId, llmConfig, activeProject, memories]
  );

  // --- Project methods ---
  const createProject = useCallback(
    (name: string, type: Project["type"]): Project => {
      const now = Date.now();
      const p: Project = {
        id: genId(), name, type, createdAt: now, updatedAt: now,
        files: (TEMPLATES[type] || []).map((f) => ({ ...f, id: genId(), createdAt: now, updatedAt: now })),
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
      if (activeProject?.id === id) { setActiveProject(null); setActiveFile(null); }
    },
    [projects, activeProject]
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
      const next = projects.map((p) =>
        p.id !== projectId ? p : { ...p, files: [...p.files, f], updatedAt: Date.now() }
      );
      saveProjects(next);
      const updated = next.find((p) => p.id === projectId);
      if (updated && activeProject?.id === projectId) setActiveProject(updated);
      return f;
    },
    [projects, activeProject]
  );

  const updateFile = useCallback(
    (projectId: string, file: ProjectFile) => {
      const next = projects.map((p) =>
        p.id !== projectId ? p : {
          ...p, updatedAt: Date.now(),
          files: p.files.map((f) => (f.id === file.id ? { ...file, updatedAt: Date.now() } : f)),
        }
      );
      saveProjects(next);
      const updated = next.find((p) => p.id === projectId);
      if (updated && activeProject?.id === projectId) setActiveProject(updated);
      if (activeFile?.id === file.id) setActiveFile({ ...file, updatedAt: Date.now() });
    },
    [projects, activeProject, activeFile]
  );

  const deleteFile = useCallback(
    (projectId: string, fileId: string) => {
      const next = projects.map((p) =>
        p.id !== projectId ? p : { ...p, files: p.files.filter((f) => f.id !== fileId), updatedAt: Date.now() }
      );
      saveProjects(next);
      const updated = next.find((p) => p.id === projectId);
      if (updated && activeProject?.id === projectId) setActiveProject(updated);
      if (activeFile?.id === fileId) setActiveFile(null);
    },
    [projects, activeProject, activeFile]
  );

  // --- LLM config ---
  const updateLLMConfig = useCallback(
    async (config: Partial<LLMConfig>) => {
      const next = { ...llmConfig, ...config };
      if (config.cloudProvider && config.cloudProvider !== llmConfig.cloudProvider) {
        const preset = CLOUD_PRESETS[config.cloudProvider];
        if (preset) { next.cloudEndpoint = preset.endpoint; next.cloudModel = preset.model; }
      }
      setLLMConfig(next);
      await AsyncStorage.setItem("llmConfig", JSON.stringify(next));
    },
    [llmConfig]
  );

  // --- MCP ---
  const addMCPServer = useCallback(
    (s: Omit<MCPServer, "id">) => {
      saveMcpServers([...mcpServers, { ...s, id: genId() }]);
    },
    [mcpServers]
  );

  const updateMCPServer = useCallback(
    (s: MCPServer) => {
      saveMcpServers(mcpServers.map((x) => (x.id === s.id ? s : x)));
    },
    [mcpServers]
  );

  const removeMCPServer = useCallback(
    (id: string) => {
      saveMcpServers(mcpServers.filter((x) => x.id !== id));
    },
    [mcpServers]
  );

  // --- FTP ---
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
        projects, activeProject, activeFile,
        setActiveProject, setActiveFile,
        createProject, updateProject, deleteProject,
        createFile, updateFile, deleteFile,
        chats, activeChat, activeChatId, messages, isLoading,
        createChat, switchChat, renameChat, deleteChat,
        sendMessage, clearMessages,
        memories, addMemory, removeMemory, clearMemories,
        llmConfig, updateLLMConfig,
        mcpServers, addMCPServer, updateMCPServer, removeMCPServer,
        ftpConnections, addFTPConnection, removeFTPConnection,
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
