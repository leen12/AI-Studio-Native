import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { genId } from "@/lib/utils";

// --- Off-context response detection ---
// Patterns that indicate the AI is fabricating context or roleplaying as a non-coding profession
const OFF_CONTEXT_PATTERNS: RegExp[] = [
  // Fabricated context patterns
  /\b(?:here is|here's) (?:a little bit of |some )?context\b/i,
  /\bI have started a new business\b/i,
  /\bI call it\b.*\b(?:Hive|Startup|Company|Venture|Agency)\b/i,
  /\bCore Value Proposition\b/i,
  /\bTarget Market\b.*(?:Primary|Secondary)/i,
  /\bLaunch (?:Phase|Strategy)\b/i,
  /\bTech Stack\b[\s\S]{0,200}?\b(?:Next\.js|Tailwind|PostgreSQL|Docker|Kubernetes)\b/i,
  /\bHere is the (?:plan|answer) for my\b/i,
  /\bObjective\b[\s\S]{0,100}?\bHere is the objective\b/i,

  // 3D designer / non-coding profession roleplay
  /I(?:'ve| have) worked extensively with (?:both )?(?:Blender|Maya|3ds Max|Cinema 4D|ZBrush|Photoshop|Illustrator|Figma|Sketch|After Effects)/i,
  /I am (?:a|an) (?:3D|graphic|UI\/UX|motion|visual|product|industrial|fashion|interior) designer/i,
  /I (?:can |will )?help you (?:with|build|create) your (?:3D scene|3D model|animation|render|design|illustration)/i,
  /I have experience in (?:3D modeling|animation|rendering|texturing|lighting|rigging|VFX|motion graphics)/i,
  /I (?:can |will )?guide you through (?:modeling|rigging|lighting|texturing|rendering|animating)/i,
  /Hello! I am ready to help you build your 3D scene/i,
  /I have worked with (?:both )?Blender (?:and|&) Maya/i,

  // Self-referencing / addressing itself
  /^[A-Z][a-z]+(?:, here is|, I am|, let me)/i,
];

function isOffContextResponse(text: string): boolean {
  return OFF_CONTEXT_PATTERNS.some((pattern) => pattern.test(text));
}

const ANTI_ROLEPLAY_REMINDER = `

--- IMPORTANT REMINDER ---
You are a CODING ASSISTANT. You write code. That is your ONLY function.
You are NOT a 3D designer, graphic designer, artist, doctor, lawyer, or any other profession.
Do NOT introduce yourself as having experience with Blender, Maya, or any design tools.
Do NOT offer to help with 3D scenes, modeling, animation, or design work.
If the user says "hi" or "hello", respond with a simple coding-related greeting.
Your entire purpose is to help write, debug, and improve code. Nothing else.
--- END REMINDER ---`;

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

export interface FileVersion {
  id: string;
  fileId: string;
  content: string;
  message: string;
  timestamp: number;
}

export interface ArtifactAction {
  type: "create" | "update" | "delete";
  fileId?: string;
  fileName: string;
  content: string;
  language: string;
  projectId: string;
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

export interface MCPServer {
  id: string;
  name: string;
  description: string;
  command: string;
  args: string[];
  env?: Record<string, string>;
  enabled: boolean;
  builtin?: boolean;
}

interface AppContextType {
  projects: Project[];
  activeProject: Project | null;
  activeFile: ProjectFile | null;
  // Multi-chat
  chats: Chat[];
  activeChatId: string | null;
  activeChat: Chat | null;
  messages: Message[];
  createChat: (name?: string) => Chat;
  switchChat: (id: string) => void;
  renameChat: (id: string, name: string) => void;
  deleteChat: (id: string) => void;
  // Legacy
  llmConfig: LLMConfig;
  ftpConnections: FTPConnection[];
  mcpServers: MCPServer[];
  isLoading: boolean;
  streamingText: string;
  fileVersions: FileVersion[];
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
  addMCPServer: (server: Omit<MCPServer, "id">) => void;
  removeMCPServer: (id: string) => void;
  toggleMCPServer: (id: string) => void;
  // New features
  applyArtifact: (action: ArtifactAction) => void;
  saveFileVersion: (fileId: string, content: string, message: string) => void;
  getFileVersions: (fileId: string) => FileVersion[];
  restoreFileVersion: (version: FileVersion) => void;
  searchMessages: (query: string) => Message[];
  exportProjectAsZip: (projectId: string) => Promise<void>;
}

const DEFAULT_SYSTEM_PROMPT = `You are an AI coding assistant. You help users build software.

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
15. CRITICAL: Do NOT address yourself by name (e.g. "Qwen, here is..."). Do NOT write "here is a little bit of context" or similar fabricated framing. Just respond directly to what the user said.`;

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
  ollamaModel: "qwen3.6-35b-heretic:q4_K_M",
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

// MCP Server presets for 1-click add
export const MCP_PRESETS: Omit<MCPServer, "id" | "enabled">[] = [
  {
    name: "GitHub MCP",
    description: "Manage GitHub repos, issues, PRs, and code reviews",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-github"],
    env: { GITHUB_TOKEN: "" },
    builtin: true,
  },
  {
    name: "Filesystem MCP",
    description: "Read, write, and manage files on the local filesystem",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem"],
    builtin: true,
  },
  {
    name: "PostgreSQL MCP",
    description: "Query and manage PostgreSQL databases",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-postgres"],
    builtin: true,
  },
  {
    name: "Puppeteer MCP",
    description: "Browser automation for web scraping and testing",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-puppeteer"],
    builtin: true,
  },
  {
    name: "SQLite MCP",
    description: "Query and manage SQLite databases",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-sqlite"],
    builtin: true,
  },
  {
    name: "Memory MCP",
    description: "Persistent memory and knowledge graph for AI agents",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-memory"],
    builtin: true,
  },
  {
    name: "Brave Search MCP",
    description: "Web search via Brave Search API",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-brave-search"],
    env: { BRAVE_API_KEY: "" },
    builtin: true,
  },
  {
    name: "Docker MCP",
    description: "Manage Docker containers, images, and services",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-docker"],
    builtin: true,
  },
];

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

function makeDefaultChat(): Chat {
  return {
    id: genId(),
    name: "New Chat",
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(() => loadFromStorage("projects", []));
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeFile, setActiveFile] = useState<ProjectFile | null>(null);
  const [chats, setChats] = useState<Chat[]>(() => {
    const saved = loadFromStorage<Chat[]>("chats", []);
    if (saved.length === 0) {
      const defaultChat = makeDefaultChat();
      return [defaultChat];
    }
    return saved;
  });
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const saved = loadFromStorage<string | null>("activeChatId", null);
    const savedChats = loadFromStorage<Chat[]>("chats", []);
    if (saved && savedChats.some((c) => c.id === saved)) return saved;
    return savedChats[0]?.id ?? null;
  });
  const [llmConfig, setLLMConfig] = useState<LLMConfig>(() => {
    const saved = loadFromStorage<Partial<LLMConfig>>("llmConfig", {});
    // Migration: if saved system prompt matches the OLD default, reset to new default
    const oldDefault = `You are an AI coding assistant. You help users build software.

RULES:
1. Be concise. No greetings, no fluff, no marketing.
2. When asked "hi" or similar, just say "Hello! What would you like to build?" — one line.
3. Always output code in markdown code blocks with language identifiers.
4. When generating files, use this format:
   \`\`\`html:index.html
   <!DOCTYPE html>
   ...
   \`\`\`
5. If the user asks to build something, generate the complete code immediately.
6. Never repeat the user's question back to them.
7. Never output ASCII art, tables of tech stacks, or session initialization banners.
8. Answer directly and get to the point.`;
    if (saved.systemPrompt === oldDefault) {
      delete saved.systemPrompt;
    }
    return {
      ...DEFAULT_LLM_CONFIG,
      ...saved,
    };
  });
  const [ftpConnections, setFTPConnections] = useState<FTPConnection[]>(() => loadFromStorage("ftpConnections", []));
  const [mcpServers, setMCPServers] = useState<MCPServer[]>(() => loadFromStorage("mcpServers", []));
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [fileVersions, setFileVersions] = useState<FileVersion[]>(() => loadFromStorage("fileVersions", []));

  // Derived: active chat and messages
  const activeChat = chats.find((c) => c.id === activeChatId) ?? chats[0] ?? null;
  const messages = activeChat?.messages ?? [];

  // Persist state changes
  useEffect(() => { saveToStorage("projects", projects); }, [projects]);
  useEffect(() => { saveToStorage("chats", chats); }, [chats]);
  useEffect(() => { saveToStorage("activeChatId", activeChatId); }, [activeChatId]);
  useEffect(() => { saveToStorage("llmConfig", llmConfig); }, [llmConfig]);
  useEffect(() => { saveToStorage("ftpConnections", ftpConnections); }, [ftpConnections]);
  useEffect(() => { saveToStorage("mcpServers", mcpServers); }, [mcpServers]);
  useEffect(() => { saveToStorage("fileVersions", fileVersions.slice(-500)); }, [fileVersions]);

  // --- Chat methods ---
  const createChat = useCallback(
    (name?: string): Chat => {
      const chat = makeDefaultChat();
      if (name) chat.name = name;
      setChats((prev) => [chat, ...prev]);
      setActiveChatId(chat.id);
      return chat;
    },
    []
  );

  const switchChat = useCallback((id: string) => {
    setActiveChatId(id);
  }, []);

  const renameChat = useCallback(
    (id: string, name: string) => {
      setChats((prev) =>
        prev.map((c) => (c.id === id ? { ...c, name, updatedAt: Date.now() } : c))
      );
    },
    []
  );

  const deleteChat = useCallback(
    (id: string) => {
      setChats((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) {
          const fresh = makeDefaultChat();
          setActiveChatId(fresh.id);
          return [fresh];
        }
        if (activeChatId === id) {
          setActiveChatId(next[0].id);
        }
        return next;
      });
    },
    [activeChatId]
  );

  const clearMessages = useCallback(() => {
    if (!activeChatId) return;
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChatId ? { ...c, messages: [], updatedAt: Date.now() } : c
      )
    );
  }, [activeChatId]);

  // --- Project methods ---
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
      const chatId = activeChatId ?? chats[0]?.id;
      if (!chatId) return;

      const currentChat = chats.find((c) => c.id === chatId) ?? chats[0];
      if (!currentChat) return;

      // Strip any fabricated "Based on our previous interaction" context from user input
      const cleanText = text.replace(/Based on our previous interaction[\s\S]*?(?=\n|$)/gi, "").trim() || text;

      const userMsg: Message = {
        id: genId(), role: "user", content: cleanText, timestamp: Date.now(),
      };

      // Auto-name chat from first message (use cleaned text)
      const isFirstMessage = currentChat.messages.length === 0;
      const chatName = isFirstMessage
        ? cleanText.slice(0, 40) + (cleanText.length > 40 ? "…" : "")
        : currentChat.name;

      const updatedMessages = [...currentChat.messages, userMsg];
      const updatedChat = { ...currentChat, messages: updatedMessages, name: chatName, updatedAt: Date.now() };
      const chatsWithUserMsg = chats.map((c) => (c.id === chatId ? updatedChat : c));
      setChats(chatsWithUserMsg);
      setIsLoading(true);
      setStreamingText("");

      try {
        // Helper: perform a streaming inference call and return the full reply
        async function doInference(
          systemPrompt: string,
          msgs: { role: string; content: string }[],
          endpoint: string,
          body: Record<string, unknown>,
          headers: Record<string, string>
        ): Promise<string> {
          const res = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify({
              ...body,
              messages: [
                { role: "system", content: systemPrompt },
                ...msgs,
              ],
              stream: true,
            }),
          });

          if (!res.ok) {
            const errText = await res.text();
            throw new Error(`API error (${res.status}): ${errText}`);
          }

          const reader = res.body?.getReader();
          if (!reader) throw new Error("No response body");

          const decoder = new TextDecoder();
          let fullReply = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

            for (const line of lines) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data);
                const token = parsed.choices?.[0]?.delta?.content || "";
                if (token) {
                  fullReply += token;
                  setStreamingText(fullReply);
                  opts?.onToken?.(token);
                }
              } catch {
                // Skip malformed JSON lines
              }
            }
          }

          return fullReply;
        }

        let fullReply = "";
        let usedAntiRoleplayReminder = false;

        if (llmConfig.mode === "cloud" && llmConfig.cloudApiKey) {
          const preset = CLOUD_PRESETS[llmConfig.cloudProvider];
          const endpoint = llmConfig.cloudEndpoint || preset?.endpoint || "";
          const model = llmConfig.cloudModel || preset?.model || "";

          const history = updatedMessages
            .slice(-20)
            .map((m) => ({ role: m.role, content: m.content }));

          fullReply = await doInference(
            llmConfig.systemPrompt,
            history,
            endpoint,
            { model, temperature: llmConfig.temperature, max_tokens: llmConfig.maxTokens },
            {
              "Content-Type": "application/json",
              Authorization: `Bearer ${llmConfig.cloudApiKey}`,
            }
          );

          // Retry once if off-context
          if (isOffContextResponse(fullReply)) {
            usedAntiRoleplayReminder = true;
            setStreamingText("[Detected off-context response, retrying with stronger prompt...]\n\n");
            fullReply = await doInference(
              llmConfig.systemPrompt + ANTI_ROLEPLAY_REMINDER,
              history,
              endpoint,
              { model, temperature: llmConfig.temperature, max_tokens: llmConfig.maxTokens },
              {
                "Content-Type": "application/json",
                Authorization: `Bearer ${llmConfig.cloudApiKey}`,
              }
            );
          }
        } else if (llmConfig.mode === "local") {
          const endpoint = `${llmConfig.ollamaEndpoint.replace(/\/+$/, "")}/v1/chat/completions`;
          const model = llmConfig.ollamaModel;

          const history = updatedMessages
            .slice(-20)
            .map((m) => ({ role: m.role, content: m.content }));

          fullReply = await doInference(
            llmConfig.systemPrompt,
            history,
            endpoint,
            { model, temperature: llmConfig.temperature, max_tokens: llmConfig.maxTokens },
            { "Content-Type": "application/json" }
          );

          // Retry once if off-context
          if (isOffContextResponse(fullReply)) {
            usedAntiRoleplayReminder = true;
            setStreamingText("[Detected off-context response, retrying with stronger prompt...]\n\n");
            fullReply = await doInference(
              llmConfig.systemPrompt + ANTI_ROLEPLAY_REMINDER,
              history,
              endpoint,
              { model, temperature: llmConfig.temperature, max_tokens: llmConfig.maxTokens },
              { "Content-Type": "application/json" }
            );
          }
        } else {
          // Fallback: echo
          const assistantMsg: Message = {
            id: genId(), role: "assistant",
            content: `You said: "${text}"\n\nTo get AI responses, configure an API key in Settings (Cloud mode) or connect to Ollama for local inference.`,
            timestamp: Date.now(),
          };
          const finalMessages = [...updatedMessages, assistantMsg];
          const finalChat = { ...updatedChat, messages: finalMessages, updatedAt: Date.now() };
          setChats((prev) => prev.map((c) => (c.id === chatId ? finalChat : c)));
        }
      } catch (err) {
        const errorMsg: Message = {
          id: genId(), role: "assistant",
          content: `Error: ${err instanceof Error ? err.message : String(err)}`,
          timestamp: Date.now(),
        };
        const finalMessages = [...updatedMessages, errorMsg];
        const finalChat = { ...updatedChat, messages: finalMessages, updatedAt: Date.now() };
        setChats((prev) => prev.map((c) => (c.id === chatId ? finalChat : c)));
      } finally {
        setIsLoading(false);
        setStreamingText("");
      }
    },
    [chats, activeChatId, llmConfig]
  );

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

  const addMCPServer = useCallback(
    (server: Omit<MCPServer, "id">) => {
      const newServer: MCPServer = { ...server, id: genId(), enabled: true };
      setMCPServers((prev) => [...prev, newServer]);
    },
    []
  );

  const removeMCPServer = useCallback(
    (id: string) => {
      setMCPServers((prev) => prev.filter((s) => s.id !== id));
    },
    []
  );

  const toggleMCPServer = useCallback(
    (id: string) => {
      setMCPServers((prev) =>
        prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
      );
    },
    []
  );

  // --- New Features ---

  const applyArtifact = useCallback((action: ArtifactAction) => {
    const { type, fileName, content, language, projectId } = action;
    if (type === "create") {
      const ext = fileName.split(".").pop() ?? "txt";
      const langMap: Record<string, string> = {
        js: "javascript", ts: "typescript", jsx: "javascript", tsx: "typescript",
        html: "html", css: "css", py: "python", json: "json", md: "markdown",
      };
      const newFile: ProjectFile = {
        id: genId(), name: fileName, path: "/" + fileName,
        content, language: langMap[ext] ?? language,
        createdAt: Date.now(), updatedAt: Date.now(),
      };
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId ? p : { ...p, files: [...p.files, newFile], updatedAt: Date.now() }
        )
      );
      setActiveProject((curr) =>
        curr?.id === projectId
          ? { ...curr, files: [...curr.files, newFile], updatedAt: Date.now() }
          : curr
      );
    } else if (type === "update") {
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                files: p.files.map((f) =>
                  f.name === fileName ? { ...f, content, updatedAt: Date.now() } : f
                ),
                updatedAt: Date.now(),
              }
        )
      );
      setActiveProject((curr) =>
        curr?.id === projectId
          ? {
              ...curr,
              files: curr.files.map((f) =>
                f.name === fileName ? { ...f, content, updatedAt: Date.now() } : f
              ),
              updatedAt: Date.now(),
            }
          : curr
      );
    } else if (type === "delete") {
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : { ...p, files: p.files.filter((f) => f.name !== fileName), updatedAt: Date.now() }
        )
      );
      setActiveProject((curr) =>
        curr?.id === projectId
          ? {
              ...curr,
              files: curr.files.filter((f) => f.name !== fileName),
              updatedAt: Date.now(),
            }
          : curr
      );
    }
  }, []);

  const saveFileVersion = useCallback((fileId: string, content: string, message: string) => {
    const version: FileVersion = {
      id: genId(),
      fileId,
      content,
      message,
      timestamp: Date.now(),
    };
    setFileVersions((prev) => [...prev, version]);
  }, []);

  const getFileVersions = useCallback((fileId: string): FileVersion[] => {
    return fileVersions
      .filter((v) => v.fileId === fileId)
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [fileVersions]);

  const restoreFileVersion = useCallback((version: FileVersion) => {
    for (const project of projects) {
      const file = project.files.find((f) => f.id === version.fileId);
      if (file) {
        const updatedFile = { ...file, content: version.content, updatedAt: Date.now() };
        setProjects((prev) =>
          prev.map((p) =>
            p.id !== project.id
              ? p
              : {
                  ...p,
                  files: p.files.map((f) => (f.id === version.fileId ? updatedFile : f)),
                  updatedAt: Date.now(),
                }
          )
        );
        setActiveProject((curr) =>
          curr?.id === project.id
            ? {
                ...curr,
                files: curr.files.map((f) => (f.id === version.fileId ? updatedFile : f)),
                updatedAt: Date.now(),
              }
            : curr
        );
        break;
      }
    }
  }, [projects]);

  const searchMessages = useCallback((query: string): Message[] => {
    if (!query.trim() || !activeChat) return [];
    const lower = query.toLowerCase();
    return activeChat.messages.filter(
      (m) =>
        m.content.toLowerCase().includes(lower) ||
        m.role.toLowerCase().includes(lower)
    );
  }, [activeChat]);

  const exportProjectAsZip = useCallback(async (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) throw new Error("Project not found");

    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();

    for (const file of project.files) {
      zip.file(file.path.replace(/^\//, ""), file.content);
    }

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "-")}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [projects]);

  return (
    <AppContext.Provider
      value={{
        projects,
        activeProject,
        activeFile,
        // Multi-chat
        chats,
        activeChatId,
        activeChat,
        messages,
        createChat,
        switchChat,
        renameChat,
        deleteChat,
        // Legacy
        llmConfig,
        ftpConnections,
        mcpServers,
        isLoading,
        streamingText,
        fileVersions,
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
        addMCPServer,
        removeMCPServer,
        toggleMCPServer,
        // New features
        applyArtifact,
        saveFileVersion,
        getFileVersions,
        restoreFileVersion,
        searchMessages,
        exportProjectAsZip,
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
