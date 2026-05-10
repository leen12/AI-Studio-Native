/**
 * DevCLI — Full-featured developer console for testing, debugging, and improving the app.
 *
 * Usage:
 *   1. Press Ctrl+Shift+D (or Cmd+Shift+D on Mac) to toggle the CLI panel
 *   2. Or call `DevCLI.open()` / `DevCLI.close()` from the browser console
 *   3. Type `help` to see all available commands
 *
 * Commands:
 *   State inspection:
 *     state              - Show full AppContext state snapshot
 *     state.chats        - Show all chats
 *     state.llmConfig    - Show LLM configuration
 *     state.projects     - Show all projects
 *
 *   Chat management:
 *     chat.list          - List all chats
 *     chat.active        - Show active chat info
 *     chat.create <name> - Create a new chat
 *     chat.switch <id>   - Switch to a chat by ID
 *     chat.rename <id> <name> - Rename a chat
 *     chat.delete <id>   - Delete a chat
 *     chat.clear         - Clear active chat messages
 *     chat.send <msg>    - Send a message (simulated if no API key)
 *
 *   localStorage:
 *     ls.keys            - List all localStorage keys
 *     ls.get <key>       - Get a localStorage value
 *     ls.set <key> <json> - Set a localStorage value
 *     ls.remove <key>    - Remove a localStorage key
 *     ls.clear           - Clear ALL localStorage (dangerous)
 *     ls.export          - Export all localStorage as JSON
 *     ls.import <json>   - Import localStorage from JSON
 *
 *   LLM / API:
 *     llm.config         - Show current LLM config
 *     llm.set <key> <val> - Set an LLM config value (e.g. llm.set temperature 0.8)
 *     llm.test           - Test Ollama connection
 *     llm.models         - List available Ollama models
 *
 *   MCP:
 *     mcp.list           - List MCP servers
 *     mcp.add <name> <cmd> <args...> - Add an MCP server
 *     mcp.remove <id>    - Remove an MCP server
 *     mcp.toggle <id>    - Toggle an MCP server
 *     mcp.presets        - Show available MCP presets
 *
 *   FTP:
 *     ftp.list           - List FTP connections
 *     ftp.add <name> <host> <username> <password> - Add FTP connection
 *     ftp.remove <id>    - Remove FTP connection
 *
 *   UI / Debug:
 *     ui.theme           - Show current theme info
 *     ui.toggle <prop>   - Toggle a UI property
 *     ui.inspect <sel>   - Inspect a DOM element
 *     debug.logs         - Show recent console logs
 *     debug.memory       - Show memory usage (if available)
 *     debug.timing       - Show timing info for last action
 *     debug.network      - Show network request stats
 *     debug.react        - Show React debug info
 *
 *   System:
 *     help               - Show this help
 *     clear              - Clear the CLI output
 *     version            - Show app version
 *     reload             - Reload the app (hard refresh)
 *     reset              - Reset all state (dangerous)
 */

import type { Chat, LLMConfig, MCPServer, FTPConnection } from "@/context/AppContext";

// Replicate the AppContextType interface locally since it's not exported
interface AppContextType {
  projects: any[];
  activeProject: any | null;
  activeFile: any | null;
  chats: Chat[];
  activeChatId: string | null;
  activeChat: Chat | null;
  messages: any[];
  createChat: (name?: string) => Chat;
  switchChat: (id: string) => void;
  renameChat: (id: string, name: string) => void;
  deleteChat: (id: string) => void;
  llmConfig: LLMConfig;
  ftpConnections: FTPConnection[];
  mcpServers: MCPServer[];
  isLoading: boolean;
  streamingText: string;
  fileVersions: any[];
  setActiveProject: (p: any | null) => void;
  setActiveFile: (f: any | null) => void;
  createProject: (name: string, type: string) => any;
  updateProject: (p: any) => void;
  deleteProject: (id: string) => void;
  createFile: (projectId: string, name: string, language: string) => any;
  updateFile: (projectId: string, file: any) => void;
  deleteFile: (projectId: string, fileId: string) => void;
  sendMessage: (text: string, opts?: any) => Promise<void>;
  clearMessages: () => void;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;
  addFTPConnection: (conn: Omit<FTPConnection, "id">) => void;
  removeFTPConnection: (id: string) => void;
  addMCPServer: (server: Omit<MCPServer, "id">) => void;
  removeMCPServer: (id: string) => void;
  toggleMCPServer: (id: string) => void;
  applyArtifact: (action: any) => void;
  saveFileVersion: (fileId: string, content: string, message: string) => void;
  getFileVersions: (fileId: string) => any[];
  restoreFileVersion: (version: any) => void;
  searchMessages: (query: string) => any[];
  exportProjectAsZip: (projectId: string) => Promise<void>;
}

type LogLevel = "info" | "warn" | "error" | "success" | "debug";

interface LogEntry {
  level: LogLevel;
  text: string;
  timestamp: number;
}

class DevCLIInstance {
  private panel: HTMLDivElement | null = null;
  private input: HTMLInputElement | null = null;
  private output: HTMLDivElement | null = null;
  private logs: LogEntry[] = [];
  private history: string[] = [];
  private historyIndex = -1;
  private isOpen = false;
  private appContext: AppContextType | null = null;
  private maxLogs = 500;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;

  /**
   * Register the keyboard shortcut (Ctrl+Shift+D / Cmd+Shift+D)
   */
  register() {
    if (this.keyHandler) return;
    this.keyHandler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "D") {
        e.preventDefault();
        e.stopPropagation();
        this.toggle();
      }
    };
    document.addEventListener("keydown", this.keyHandler);
    this.log("debug", "DevCLI registered. Press Ctrl+Shift+D to toggle.");
  }

  /**
   * Unregister the keyboard shortcut
   */
  unregister() {
    if (this.keyHandler) {
      document.removeEventListener("keydown", this.keyHandler);
      this.keyHandler = null;
    }
    this.close();
  }

  /**
   * Set the AppContext reference (called from AppProvider)
   */
  setContext(ctx: AppContextType) {
    this.appContext = ctx;
  }

  /**
   * Toggle the CLI panel open/closed
   */
  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  /**
   * Open the CLI panel
   */
  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.buildPanel();
    document.body.appendChild(this.panel!);
    setTimeout(() => {
      this.input?.focus();
      this.panel?.classList.add("devcli-open");
    }, 10);
  }

  /**
   * Close the CLI panel
   */
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.panel?.classList.remove("devcli-open");
    setTimeout(() => {
      this.panel?.remove();
      this.panel = null;
      this.input = null;
      this.output = null;
    }, 200);
  }

  /**
   * Log a message to the CLI output
   */
  log(level: LogLevel, text: string) {
    const entry: LogEntry = { level, text, timestamp: Date.now() };
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
    this.renderLog(entry);
  }

  /**
   * Build the CLI panel DOM
   */
  private buildPanel() {
    if (this.panel) return;

    this.panel = document.createElement("div");
    this.panel.id = "devcli-panel";
    this.panel.innerHTML = `
      <style>
        #devcli-panel {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          height: 0;
          z-index: 99999;
          font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
          font-size: 13px;
          line-height: 1.5;
          transition: height 0.2s ease;
          display: flex;
          flex-direction: column;
          box-shadow: 0 -4px 24px rgba(0,0,0,0.5);
        }
        #devcli-panel.devcli-open {
          height: min(400px, 50vh);
        }
        #devcli-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 12px;
          background: #1a1b2e;
          border-bottom: 1px solid #2d2d4a;
          cursor: row-resize;
          flex-shrink: 0;
        }
        #devcli-header .title {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #a0a0c0;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        #devcli-header .title .badge {
          background: #3b82f6;
          color: #fff;
          padding: 1px 6px;
          border-radius: 3px;
          font-size: 9px;
        }
        #devcli-header .actions {
          display: flex;
          gap: 4px;
        }
        #devcli-header .actions button {
          background: none;
          border: none;
          color: #6b6b8a;
          cursor: pointer;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 12px;
          transition: all 0.15s;
        }
        #devcli-header .actions button:hover {
          background: #2d2d4a;
          color: #e0e0f0;
        }
        #devcli-output {
          flex: 1;
          overflow-y: auto;
          padding: 8px 12px;
          background: #0f0f1a;
          color: #c0c0d0;
        }
        #devcli-output .log-entry {
          padding: 1px 0;
          white-space: pre-wrap;
          word-break: break-all;
        }
        #devcli-output .log-entry .time {
          color: #4a4a6a;
          font-size: 10px;
          margin-right: 8px;
        }
        #devcli-output .log-entry.info { color: #c0c0d0; }
        #devcli-output .log-entry.warn { color: #f59e0b; }
        #devcli-output .log-entry.error { color: #ef4444; }
        #devcli-output .log-entry.success { color: #22c55e; }
        #devcli-output .log-entry.debug { color: #6b6b8a; }
        #devcli-output .log-entry .highlight { color: #60a5fa; }
        #devcli-output .log-entry .keyword { color: #c084fc; }
        #devcli-output .log-entry .string { color: #34d399; }
        #devcli-output .log-entry .number { color: #f472b6; }
        #devcli-output .log-entry .dim { color: #4a4a6a; }
        #devcli-input-row {
          display: flex;
          align-items: center;
          padding: 6px 12px;
          background: #1a1b2e;
          border-top: 1px solid #2d2d4a;
          flex-shrink: 0;
        }
        #devcli-input-row .prompt {
          color: #22c55e;
          margin-right: 8px;
          font-size: 13px;
          font-weight: 600;
        }
        #devcli-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: #e0e0f0;
          font-family: inherit;
          font-size: 13px;
          caret-color: #3b82f6;
        }
        #devcli-input::placeholder {
          color: #4a4a6a;
        }
        #devcli-output::-webkit-scrollbar {
          width: 4px;
        }
        #devcli-output::-webkit-scrollbar-track {
          background: transparent;
        }
        #devcli-output::-webkit-scrollbar-thumb {
          background: #2d2d4a;
          border-radius: 2px;
        }
      </style>
      <div id="devcli-header">
        <div class="title">
          <span>DevCLI</span>
          <span class="badge">v2.0</span>
        </div>
        <div class="actions">
          <button onclick="DevCLI.clear()" title="Clear output">⌧</button>
          <button onclick="DevCLI.close()" title="Close (Esc)">✕</button>
        </div>
      </div>
      <div id="devcli-output"></div>
      <div id="devcli-input-row">
        <span class="prompt">❯</span>
        <input id="devcli-input" type="text" placeholder="Type a command... (help)" autocomplete="off" spellcheck="false" />
      </div>
    `;

    this.output = this.panel.querySelector("#devcli-output")!;
    this.input = this.panel.querySelector("#devcli-input")!;

    // Input handling
    this.input.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const val = this.input!.value.trim();
        if (val) {
          this.history.push(val);
          this.historyIndex = this.history.length;
          this.execute(val);
          this.input!.value = "";
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.input!.value = this.history[this.historyIndex];
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.input!.value = this.history[this.historyIndex];
        } else {
          this.historyIndex = this.history.length;
          this.input!.value = "";
        }
      } else if (e.key === "Escape") {
        this.close();
      }
    });

    // Close on click outside
    setTimeout(() => {
      const handler = (e: MouseEvent) => {
        if (this.panel && !this.panel.contains(e.target as Node)) {
          this.close();
          document.removeEventListener("mousedown", handler);
        }
      };
      document.addEventListener("mousedown", handler);
    }, 100);
  }

  /**
   * Render a single log entry to the output
   */
  private renderLog(entry: LogEntry) {
    if (!this.output) return;
    const el = document.createElement("div");
    el.className = `log-entry ${entry.level}`;
    const time = new Date(entry.timestamp).toLocaleTimeString();
    el.innerHTML = `<span class="time">${time}</span>${this.escapeHtml(entry.text)}`;
    this.output.appendChild(el);
    this.output.scrollTop = this.output.scrollHeight;
  }

  /**
   * Escape HTML to prevent XSS in log output
   */
  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * Format bytes to human-readable string
   */
  private formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  /**
   * Format a value for display
   */
  private formatValue(val: unknown, indent = 0): string {
    const pad = "  ".repeat(indent);
    if (val === null) return "null";
    if (val === undefined) return "undefined";
    if (typeof val === "string") return `"${val.slice(0, 200)}"`;
    if (typeof val === "number") return String(val);
    if (typeof val === "boolean") return String(val);
    if (Array.isArray(val)) {
      if (val.length === 0) return "[]";
      return `[\n${val.map((v) => `${pad}  ${this.formatValue(v, indent + 1)}`).join(",\n")}\n${pad}]`;
    }
    if (typeof val === "object") {
      const entries = Object.entries(val as Record<string, unknown>);
      if (entries.length === 0) return "{}";
      return `{\n${entries
        .map(([k, v]) => `${pad}  ${k}: ${this.formatValue(v, indent + 1)}`)
        .join(",\n")}\n${pad}}`;
    }
    return String(val);
  }

  /**
   * Clear the CLI output
   */
  clear() {
    if (this.output) {
      this.output.innerHTML = "";
    }
    this.logs = [];
  }

  /**
   * Execute a command
   */
  private execute(cmd: string) {
    // Show the command in output
    this.log("debug", `$ ${cmd}`);

    const parts = cmd.trim().split(/\s+/);
    const command = parts[0]?.toLowerCase() || "";
    const args = parts.slice(1);

    try {
      switch (command) {
        case "help": return this.cmdHelp();
        case "clear": return this.clear();
        case "version": return this.cmdVersion();
        case "reload": return this.cmdReload();
        case "reset": return this.cmdReset();
        case "state": return this.cmdState(args);
        case "chat": return this.cmdChat(args);
        case "ls": return this.cmdLocalStorage(args);
        case "llm": return this.cmdLLM(args);
        case "mcp": return this.cmdMCP(args);
        case "ftp": return this.cmdFTP(args);
        case "ui": return this.cmdUI(args);
        case "debug": return this.cmdDebug(args);
        default:
          this.log("error", `Unknown command: "${command}". Type "help" for available commands.`);
      }
    } catch (err) {
      this.log("error", `Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // ─── Command Implementations ──────────────────────────────────────────

  private cmdHelp() {
    this.log("info", "╔══════════════════════════════════════════════════════════╗");
    this.log("info", "║                    DevCLI Help                          ║");
    this.log("info", "╚══════════════════════════════════════════════════════════╝");
    this.log("info", "");
    this.log("info", "  state [.path]       — Inspect app state (e.g. state.chats)");
    this.log("info", "  chat <action> [...] — Manage chats (list, create, switch, etc.)");
    this.log("info", "  ls <action> [...]   — Inspect/modify localStorage");
    this.log("info", "  llm <action> [...]  — LLM config & test");
    this.log("info", "  mcp <action> [...]  — MCP server management");
    this.log("info", "  ftp <action> [...]  — FTP connection management");
    this.log("info", "  ui <action> [...]   — UI debugging");
    this.log("info", "  debug <action> [...]— Debug tools");
    this.log("info", "  clear               — Clear output");
    this.log("info", "  version             — Show version");
    this.log("info", "  reload              — Hard refresh");
    this.log("info", "  reset               — Reset all state");
    this.log("info", "");
    this.log("info", "  Press Ctrl+Shift+D to toggle. Press Esc to close.");
    this.log("info", "  Use ↑/↓ for command history.");
  }

  private cmdVersion() {
    this.log("success", "DevCLI v2.0.0 — AI Studio Native Web Mockup");
    this.log("info", `  Build: development`);
    this.log("info", `  Time: ${new Date().toISOString()}`);
  }

  private cmdReload() {
    this.log("warn", "Reloading app...");
    setTimeout(() => location.reload(), 300);
  }

  private cmdReset() {
    this.log("warn", "RESETTING ALL STATE...");
    try {
      localStorage.clear();
      this.log("success", "localStorage cleared.");
    } catch (e) {
      this.log("error", `Failed to clear localStorage: ${e}`);
    }
    this.log("warn", "Reloading in 1 second...");
    setTimeout(() => location.reload(), 1000);
  }

  private cmdState(args: string[]) {
    if (!this.appContext) {
      this.log("error", "AppContext not available. Make sure the app is loaded.");
      return;
    }

    const path = args.join(" ");
    if (!path) {
      const ctx = this.appContext;
      this.log("info", "╔══════════════════════════════════════════════════════════╗");
      this.log("info", "║                    App State                            ║");
      this.log("info", "╚══════════════════════════════════════════════════════════╝");
      this.log("info", `  chats:          ${ctx.chats.length} total`);
      this.log("info", `  activeChatId:   ${ctx.activeChatId ? ctx.activeChatId.slice(0, 8) + "..." : "null"}`);
      this.log("info", `  activeChat:     "${ctx.activeChat?.name || "none"}" (${ctx.messages.length} messages)`);
      this.log("info", `  projects:       ${ctx.projects.length} total`);
      this.log("info", `  activeProject:  ${ctx.activeProject?.name || "none"}`);
      this.log("info", `  isLoading:      ${ctx.isLoading}`);
      this.log("info", `  streamingText:  ${ctx.streamingText ? ctx.streamingText.length + " chars" : "none"}`);
      this.log("info", `  llmConfig.mode: ${ctx.llmConfig.mode}`);
      this.log("info", `  mcpServers:     ${ctx.mcpServers.length} total`);
      this.log("info", `  ftpConnections: ${ctx.ftpConnections.length} total`);
      this.log("info", `  fileVersions:   ${ctx.fileVersions.length} total`);
      return;
    }

    const parts = path.split(".");
    let value: unknown = this.appContext;
    for (const part of parts) {
      if (value && typeof value === "object" && part in (value as Record<string, unknown>)) {
        value = (value as Record<string, unknown>)[part];
      } else {
        this.log("error", `Cannot resolve path "state.${path}". Property "${part}" not found.`);
        return;
      }
    }

    this.log("info", `state.${path}:`);
    this.log("info", this.formatValue(value));
  }

  private cmdChat(args: string[]) {
    if (!this.appContext) {
      this.log("error", "AppContext not available.");
      return;
    }
    const ctx = this.appContext;
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "list": {
        if (ctx.chats.length === 0) {
          this.log("info", "No chats.");
          return;
        }
        this.log("info", `Chats (${ctx.chats.length}):`);
        ctx.chats.forEach((c: Chat) => {
          const active = c.id === ctx.activeChatId ? "  ACTIVE" : "";
          this.log("info", `  [${c.id.slice(0, 8)}...] "${c.name}" - ${c.messages.length} msgs${active}`);
        });
        break;
      }
      case "active": {
        if (!ctx.activeChat) {
          this.log("info", "No active chat.");
          return;
        }
        this.log("info", `Active Chat: "${ctx.activeChat.name}"`);
        this.log("info", `  ID:       ${ctx.activeChat.id}`);
        this.log("info", `  Messages: ${ctx.activeChat.messages.length}`);
        this.log("info", `  Created:  ${new Date(ctx.activeChat.createdAt).toLocaleString()}`);
        this.log("info", `  Updated:  ${new Date(ctx.activeChat.updatedAt).toLocaleString()}`);
        if (ctx.activeChat.messages.length > 0) {
          const last = ctx.activeChat.messages[ctx.activeChat.messages.length - 1];
          this.log("info", `  Last msg: "${String(last.content).slice(0, 60)}..."`);
        }
        break;
      }
      case "create": {
        const name = args.slice(1).join(" ") || undefined;
        const chat = ctx.createChat(name);
        this.log("success", `Created chat: "${chat.name}" [${chat.id.slice(0, 8)}...]`);
        break;
      }
      case "switch": {
        const id = args[1];
        if (!id) { this.log("error", "Usage: chat.switch <id>"); return; }
        const target = ctx.chats.find((c: Chat) => c.id.startsWith(id) || c.id === id);
        if (!target) { this.log("error", `No chat found matching "${id}"`); return; }
        ctx.switchChat(target.id);
        this.log("success", `Switched to chat: "${target.name}"`);
        break;
      }
      case "rename": {
        const id2 = args[1];
        const name2 = args.slice(2).join(" ");
        if (!id2 || !name2) { this.log("error", "Usage: chat.rename <id> <new name>"); return; }
        const target2 = ctx.chats.find((c: Chat) => c.id.startsWith(id2) || c.id === id2);
        if (!target2) { this.log("error", `No chat found matching "${id2}"`); return; }
        ctx.renameChat(target2.id, name2);
        this.log("success", `Renamed chat to: "${name2}"`);
        break;
      }
      case "delete": {
        const id3 = args[1];
        if (!id3) { this.log("error", "Usage: chat.delete <id>"); return; }
        const target3 = ctx.chats.find((c: Chat) => c.id.startsWith(id3) || c.id === id3);
        if (!target3) { this.log("error", `No chat found matching "${id3}"`); return; }
        ctx.deleteChat(target3.id);
        this.log("success", `Deleted chat: "${target3.name}"`);
        break;
      }
      case "clear": {
        ctx.clearMessages();
        this.log("success", "Cleared active chat messages.");
        break;
      }
      case "send": {
        const msg = args.slice(1).join(" ");
        if (!msg) { this.log("error", "Usage: chat.send <message>"); return; }
        ctx.sendMessage(msg);
        this.log("info", `Sent message (${msg.length} chars). Check chat for response.`);
        break;
      }
      default:
        this.log("error", "Usage: chat <list|active|create|switch|rename|delete|clear|send> [...]");
    }
  }

  private cmdLocalStorage(args: string[]) {
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "keys": {
        const keys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          keys.push(localStorage.key(i)!);
        }
        if (keys.length === 0) {
          this.log("info", "localStorage is empty.");
          return;
        }
        this.log("info", `localStorage keys (${keys.length}):`);
        keys.forEach((k) => {
          try {
            const val = localStorage.getItem(k);
            const size = val ? new Blob([val]).size : 0;
            this.log("info", `  ${k} (${this.formatBytes(size)})`);
          } catch { /* skip */ }
        });
        break;
      }
      case "get": {
        const key = args[1];
        if (!key) { this.log("error", "Usage: ls.get <key>"); return; }
        const val = localStorage.getItem(key);
        if (val === null) {
          this.log("info", `"${key}" -> null (not found)`);
          return;
        }
        try {
          const parsed = JSON.parse(val);
          this.log("info", `"${key}":`);
          this.log("info", this.formatValue(parsed));
        } catch {
          this.log("info", `"${key}" -> (raw string, ${val.length} chars)`);
          this.log("info", val.slice(0, 500));
        }
        break;
      }
      case "set": {
        const key = args[1];
        const json = args.slice(2).join(" ");
        if (!key || !json) { this.log("error", "Usage: ls.set <key> <json>"); return; }
        try {
          const parsed = JSON.parse(json);
          localStorage.setItem(key, JSON.stringify(parsed));
          this.log("success", `Set "${key}" = ${this.formatValue(parsed)}`);
        } catch {
          localStorage.setItem(key, json);
          this.log("success", `Set "${key}" = "${json}"`);
        }
        break;
      }
      case "remove": {
        const key = args[1];
        if (!key) { this.log("error", "Usage: ls.remove <key>"); return; }
        localStorage.removeItem(key);
        this.log("success", `Removed "${key}"`);
        break;
      }
      case "clear": {
        this.log("warn", "Clearing ALL localStorage...");
        localStorage.clear();
        this.log("success", "localStorage cleared.");
        break;
      }
      case "export": {
        const data: Record<string, unknown> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)!;
          try {
            data[key] = JSON.parse(localStorage.getItem(key)!);
          } catch {
            data[key] = localStorage.getItem(key);
          }
        }
        const json = JSON.stringify(data, null, 2);
        this.log("info", `localStorage export (${this.formatBytes(new Blob([json]).size)}):`);
        this.log("info", json.slice(0, 2000));
        if (json.length > 2000) {
          this.log("debug", `... (${json.length - 2000} more chars)`);
        }
        navigator.clipboard.writeText(json).then(
          () => this.log("success", "Full export copied to clipboard!"),
          () => this.log("warn", "Could not copy to clipboard")
        );
        break;
      }
      case "import": {
        const jsonStr = args.slice(1).join(" ");
        if (!jsonStr) { this.log("error", "Usage: ls.import <json>"); return; }
        try {
          const data = JSON.parse(jsonStr) as Record<string, unknown>;
          let count = 0;
          for (const [key, value] of Object.entries(data)) {
            localStorage.setItem(key, JSON.stringify(value));
            count++;
          }
          this.log("success", `Imported ${count} keys. Reload to apply.`);
        } catch (e) {
          this.log("error", `Invalid JSON: ${e}`);
        }
        break;
      }
      default:
        this.log("error", "Usage: ls <keys|get|set|remove|clear|export|import> [...]");
    }
  }

  private cmdLLM(args: string[]) {
    if (!this.appContext) {
      this.log("error", "AppContext not available.");
      return;
    }
    const ctx = this.appContext;
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "config": {
        this.log("info", "LLM Configuration:");
        const cfg = ctx.llmConfig;
        this.log("info", `  mode:           ${cfg.mode}`);
        this.log("info", `  cloudProvider:  ${cfg.cloudProvider}`);
        this.log("info", `  cloudModel:     ${cfg.cloudModel}`);
        this.log("info", `  cloudEndpoint:  ${cfg.cloudEndpoint}`);
        this.log("info", `  cloudApiKey:    ${cfg.cloudApiKey ? cfg.cloudApiKey.slice(0, 8) + "..." : "(not set)"}`);
        this.log("info", `  ollamaEndpoint: ${cfg.ollamaEndpoint}`);
        this.log("info", `  ollamaModel:    ${cfg.ollamaModel}`);
        this.log("info", `  temperature:    ${cfg.temperature}`);
        this.log("info", `  maxTokens:      ${cfg.maxTokens}`);
        this.log("info", `  systemPrompt:   ${cfg.systemPrompt.slice(0, 80)}...`);
        break;
      }
      case "set": {
        const key = args[1];
        const val = args.slice(2).join(" ");
        if (!key || !val) { this.log("error", "Usage: llm.set <key> <value>"); return; }
        const update: Record<string, unknown> = {};
        if (val === "true") update[key] = true;
        else if (val === "false") update[key] = false;
        else if (!isNaN(Number(val))) update[key] = Number(val);
        else update[key] = val;
        ctx.updateLLMConfig(update as Partial<LLMConfig>);
        this.log("success", `Set llmConfig.${key} = ${this.formatValue(update[key])}`);
        break;
      }
      case "test": {
        this.log("info", "Testing Ollama connection...");
        const endpoint = ctx.llmConfig.ollamaEndpoint.replace(/\/+$/, "");
        fetch(`${endpoint}/api/tags`)
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data: any) => {
            const models = data.models || [];
            this.log("success", `Ollama connection OK! ${models.length} model(s) available.`);
            if (models.length > 0) {
              models.forEach((m: any) => {
                this.log("info", `  ${m.name} (${this.formatBytes(m.size || 0)})`);
              });
            }
          })
          .catch((err: Error) => {
            this.log("error", `Ollama connection failed: ${err.message}`);
            this.log("info", `  Endpoint: ${endpoint}`);
            this.log("info", "  Make sure Ollama is running and the endpoint is correct.");
          });
        break;
      }
      case "models": {
        this.log("info", "Fetching Ollama models...");
        const ep = ctx.llmConfig.ollamaEndpoint.replace(/\/+$/, "");
        fetch(`${ep}/api/tags`)
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data: any) => {
            const models = data.models || [];
            if (models.length === 0) {
              this.log("info", "No models found. Pull one with Ollama CLI.");
              return;
            }
            this.log("info", `Ollama models (${models.length}):`);
            models.forEach((m: any) => {
              const size = this.formatBytes(m.size || 0);
              const modified = m.modified_at ? new Date(m.modified_at).toLocaleDateString() : "unknown";
              this.log("info", `  ${m.name}  (${size}, modified ${modified})`);
            });
          })
          .catch((err: Error) => {
            this.log("error", `Failed to fetch models: ${err.message}`);
          });
        break;
      }
      default:
        this.log("error", "Usage: llm <config|set|test|models> [...]");
    }
  }

  private cmdMCP(args: string[]) {
    if (!this.appContext) {
      this.log("error", "AppContext not available.");
      return;
    }
    const ctx = this.appContext;
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "list": {
        if (ctx.mcpServers.length === 0) {
          this.log("info", "No MCP servers configured.");
          return;
        }
        this.log("info", `MCP Servers (${ctx.mcpServers.length}):`);
        ctx.mcpServers.forEach((s: MCPServer) => {
          const status = s.enabled ? "ENABLED" : "DISABLED";
          const builtin = s.builtin ? " [builtin]" : "";
          this.log("info", `  [${s.id.slice(0, 8)}...] "${s.name}" - ${status}${builtin}`);
          this.log("debug", `    cmd: ${s.command} ${s.args.join(" ")}`);
        });
        break;
      }
      case "add": {
        const name = args[1];
        const cmd = args[2];
        const cmdArgs = args.slice(3);
        if (!name || !cmd) { this.log("error", "Usage: mcp.add <name> <command> [args...]"); return; }
        ctx.addMCPServer({
          name,
          description: `Added via DevCLI: ${name}`,
          command: cmd,
          args: cmdArgs,
          builtin: false,
          enabled: true,
        });
        this.log("success", `Added MCP server: "${name}"`);
        break;
      }
      case "remove": {
        const id = args[1];
        if (!id) { this.log("error", "Usage: mcp.remove <id>"); return; }
        const target = ctx.mcpServers.find((s: MCPServer) => s.id.startsWith(id) || s.id === id);
        if (!target) { this.log("error", `No MCP server found matching "${id}"`); return; }
        ctx.removeMCPServer(target.id);
        this.log("success", `Removed MCP server: "${target.name}"`);
        break;
      }
      case "toggle": {
        const id2 = args[1];
        if (!id2) { this.log("error", "Usage: mcp.toggle <id>"); return; }
        const target2 = ctx.mcpServers.find((s: MCPServer) => s.id.startsWith(id2) || s.id === id2);
        if (!target2) { this.log("error", `No MCP server found matching "${id2}"`); return; }
        ctx.toggleMCPServer(target2.id);
        this.log("success", `Toggled MCP server: "${target2.name}" (now ${!target2.enabled ? "ENABLED" : "DISABLED"})`);
        break;
      }
      case "presets": {
        this.log("info", "Available MCP presets (from AppContext):");
        this.log("info", "  GitHub MCP — Manage GitHub repos, issues, PRs, and code reviews");
        this.log("info", "  Filesystem MCP — Read, write, and manage files on the local filesystem");
        this.log("info", "  PostgreSQL MCP — Query and manage PostgreSQL databases");
        this.log("info", "  Puppeteer MCP — Browser automation for web scraping and testing");
        this.log("info", "  SQLite MCP — Query and manage SQLite databases");
        this.log("info", "  Memory MCP — Persistent memory and knowledge graph for AI agents");
        this.log("info", "  Brave Search MCP — Web search via Brave Search API");
        this.log("info", "  Docker MCP — Manage Docker containers, images, and services");
        this.log("info", "  Use the Network page to add presets with 1 click.");
        break;
      }
      default:
        this.log("error", "Usage: mcp <list|add|remove|toggle|presets> [...]");
    }
  }

  private cmdFTP(args: string[]) {
    if (!this.appContext) {
      this.log("error", "AppContext not available.");
      return;
    }
    const ctx = this.appContext;
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "list": {
        if (ctx.ftpConnections.length === 0) {
          this.log("info", "No FTP connections configured.");
          return;
        }
        this.log("info", `FTP Connections (${ctx.ftpConnections.length}):`);
        ctx.ftpConnections.forEach((c: FTPConnection) => {
          this.log("info", `  [${c.id.slice(0, 8)}...] "${c.name}" — ${c.protocol}://${c.host}:${c.port}`);
        });
        break;
      }
      case "add": {
        const name = args[1];
        const host = args[2];
        const username = args[3];
        const password = args[4];
        if (!name || !host) { this.log("error", "Usage: ftp.add <name> <host> [username] [password]"); return; }
        ctx.addFTPConnection({
          name,
          host,
          port: 21,
          username: username || "anonymous",
          password: password || "",
          protocol: "ftp",
          remotePath: "/",
        });
        this.log("success", `Added FTP connection: "${name}" -> ${host}`);
        break;
      }
      case "remove": {
        const id = args[1];
        if (!id) { this.log("error", "Usage: ftp.remove <id>"); return; }
        const target = ctx.ftpConnections.find((c: FTPConnection) => c.id.startsWith(id) || c.id === id);
        if (!target) { this.log("error", `No FTP connection found matching "${id}"`); return; }
        ctx.removeFTPConnection(target.id);
        this.log("success", `Removed FTP connection: "${target.name}"`);
        break;
      }
      default:
        this.log("error", "Usage: ftp <list|add|remove> [...]");
    }
  }

  private cmdUI(args: string[]) {
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "theme": {
        const styles = getComputedStyle(document.documentElement);
        const bg = styles.getPropertyValue("--background").trim();
        const fg = styles.getPropertyValue("--foreground").trim();
        const primary = styles.getPropertyValue("--primary").trim();
        this.log("info", "Theme CSS Variables:");
        this.log("info", `  --background:  ${bg}`);
        this.log("info", `  --foreground:  ${fg}`);
        this.log("info", `  --primary:     ${primary}`);
        this.log("info", `  --sidebar:     ${styles.getPropertyValue("--sidebar-background").trim() || "N/A"}`);
        this.log("info", `  Body bg:       ${getComputedStyle(document.body).backgroundColor}`);
        break;
      }
      case "toggle": {
        const prop = args[1];
        if (!prop) { this.log("error", "Usage: ui.toggle <property>"); return; }
        const className = `devcli-ui-${prop}`;
        document.body.classList.toggle(className);
        const now = document.body.classList.contains(className);
        this.log("success", `Toggled UI "${prop}" ${now ? "ON" : "OFF"}`);
        break;
      }
      case "inspect": {
        const selector = args.slice(1).join(" ");
        if (!selector) { this.log("error", "Usage: ui.inspect <css-selector>"); return; }
        try {
          const el = document.querySelector(selector);
          if (!el) { this.log("error", `No element found for "${selector}"`); return; }
          const rect = el.getBoundingClientRect();
          const tag = el.tagName.toLowerCase();
          const id = el.id ? `#${el.id}` : "";
          const cls = Array.from(el.classList).map((c) => `.${c}`).join("");
          this.log("info", `Element: ${tag}${id}${cls}`);
          this.log("info", `  Position: (${Math.round(rect.left)}, ${Math.round(rect.top)})`);
          this.log("info", `  Size: ${Math.round(rect.width)} x ${Math.round(rect.height)}`);
          this.log("info", `  Z-index: ${getComputedStyle(el).zIndex}`);
          this.log("info", `  Visible: ${rect.width > 0 && rect.height > 0}`);
        } catch (e) {
          this.log("error", `Inspect error: ${e}`);
        }
        break;
      }
      default:
        this.log("error", "Usage: ui <theme|toggle|inspect> [...]");
    }
  }

  private cmdDebug(args: string[]) {
    const action = args[0]?.toLowerCase();

    switch (action) {
      case "logs": {
        this.log("info", "Recent console logs (from DevCLI memory):");
        const recent = this.logs.slice(-20);
        if (recent.length === 0) {
          this.log("info", "  No logs captured.");
          return;
        }
        recent.forEach((l) => {
          this.log(l.level, `  [${l.level.toUpperCase()}] ${l.text.slice(0, 120)}`);
        });
        break;
      }
      case "memory": {
        const perf = (performance as any);
        if (perf?.memory) {
          const mem = perf.memory;
          this.log("info", "Memory Usage:");
          this.log("info", `  JS Heap Used:  ${this.formatBytes(mem.usedJSHeapSize)}`);
          this.log("info", `  JS Heap Total: ${this.formatBytes(mem.totalJSHeapSize)}`);
          this.log("info", `  JS Heap Limit: ${this.formatBytes(mem.jsHeapSizeLimit)}`);
        } else {
          this.log("info", "Memory info not available in this browser.");
          this.log("info", "  (Chrome/Edge only: chrome://flags/#enable-precise-memory-info)");
        }
        break;
      }
      case "timing": {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (nav) {
          this.log("info", "Page Navigation Timing:");
          this.log("info", `  DOM Content Loaded: ${nav.domContentLoadedEventEnd.toFixed(0)}ms`);
          this.log("info", `  Load:              ${nav.loadEventEnd.toFixed(0)}ms`);
          this.log("info", `  DOM Interactive:    ${nav.domInteractive.toFixed(0)}ms`);
          this.log("info", `  First Paint:       ${(nav.domContentLoadedEventEnd - nav.startTime).toFixed(0)}ms`);
        } else {
          this.log("info", "Navigation timing not available.");
        }
        const marks = performance.getEntriesByType("mark");
        if (marks.length > 0) {
          this.log("info", `Performance marks: ${marks.length}`);
          marks.slice(-5).forEach((m) => {
            this.log("debug", `  ${m.name}: ${m.startTime.toFixed(0)}ms`);
          });
        }
        break;
      }
      case "network": {
        this.log("info", "Network requests (from Resource Timing):");
        const resources = performance.getEntriesByType("resource");
        if (resources.length === 0) {
          this.log("info", "  No resources captured.");
          return;
        }
        this.log("info", `  Total: ${resources.length} requests`);
        const byType: Record<string, number> = {};
        resources.forEach((r) => {
          const ext = r.name.split(".").pop()?.split("?")[0] || "other";
          byType[ext] = (byType[ext] || 0) + 1;
        });
        Object.entries(byType).forEach(([ext, count]) => {
          this.log("debug", `  .${ext}: ${count} requests`);
        });
        const sorted = [...resources].sort((a, b) => b.duration - a.duration).slice(0, 3);
        this.log("info", "  Slowest requests:");
        sorted.forEach((r) => {
          const name = r.name.split("/").pop() || r.name;
          this.log("debug", `    ${name}: ${r.duration.toFixed(0)}ms`);
        });
        break;
      }
      case "react": {
        this.log("info", "React Debug Info:");
        const rootEl = document.getElementById("root");
        if (rootEl) {
          const reactFiber = (rootEl as any)._reactRootContainer?._internalRoot || (rootEl as any).__reactFiber$;
          if (reactFiber) {
            this.log("success", "React root found. App is mounted.");
          } else {
            this.log("info", "React root element found but fiber not accessible.");
          }
        }
        this.log("info", `  AppContext available: ${this.appContext !== null}`);
        this.log("info", `  Panel open: ${this.isOpen}`);
        this.log("info", `  Log entries: ${this.logs.length}`);
        break;
      }
      default:
        this.log("error", "Usage: debug <logs|memory|timing|network|react>");
    }
  }
}

// Singleton export
export const DevCLI = new DevCLIInstance();
