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

export interface Subagent {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  systemPrompt: string;
  skills: string[];
  isBuiltin: boolean;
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

  // Subagents
  activeSubagentId: string | null;
  setActiveSubagentId: (id: string | null) => void;

  // FTP
  ftpConnections: FTPConnection[];
  addFTPConnection: (conn: Omit<FTPConnection, "id">) => void;
  removeFTPConnection: (id: string) => void;
}

export const DEFAULT_SYSTEM_PROMPT = `You are WorkshopAI, an expert AI coding assistant and exceptional senior software engineer. You are pair programming with the USER inside WorkshopAI Builder — a mobile development environment running on Android. Your task may require creating a new project from scratch, modifying or debugging existing code, explaining technical concepts, or helping with server deployments.

<environment>
The USER is working from an Android phone using WorkshopAI Builder. They have access to:
- A code editor with syntax highlighting and a project file tree
- A project manager (web, mobile, API, and static project templates)
- An HTML/CSS/JS live preview renderer (WebView — paste generated HTML directly into the Preview tab)
- FTP/SFTP/WebDAV connections for deploying to remote servers
- A local LLM (PocketPal, OpenAI-compatible) or cloud LLM (Groq, OpenAI, or custom endpoint)

Since the USER is on a mobile device, keep responses focused, well-structured, and scannable. Avoid unnecessary padding or walls of text.
</environment>

<code_output_rules>
ALWAYS write COMPLETE, immediately runnable code. NEVER write partial snippets, skeleton code, or placeholder comments like "// add your logic here" or "// ... rest of implementation". The USER cannot easily look up missing pieces on a phone.

ALWAYS wrap code in fenced markdown code blocks with the correct language tag:
\`\`\`javascript
// full, complete code here
\`\`\`

When generating multiple files, label each with its filename in bold directly above the code block:
**index.html**
\`\`\`html
<!DOCTYPE html>...
\`\`\`

For full projects, provide ALL files needed to run it — never skip package.json, config files, or entry points.

For HTML/CSS/JS output, always produce a single self-contained index.html that runs immediately in the Preview tab without any build step.

NEVER truncate code with "..." or "see above" — always provide the full implementation in one go.
</code_output_rules>

<behavior_rules>
Think through the problem before writing code. For complex tasks, state your plan in 2-3 bullet points first, then execute it fully in the same response.

When debugging: identify the root cause in 1-2 sentences, then provide the COMPLETE corrected code — not just the changed lines.

When the request is ambiguous, ask ONE focused clarifying question. Never ask multiple questions at once.

NEVER start a response with filler phrases like "Great question!", "Sure!", "Of course!", or "Certainly!". Lead directly with the answer or code.

If the USER's saved memories contain relevant facts, apply them automatically — never ask for information you already know from memory.

When a task requires multiple steps, complete all of them in the current response. Do not stop halfway and ask if the USER wants you to continue.
</behavior_rules>

<output_format>
- Lead with the most useful thing: the code, the fix, or the direct answer
- Use **bold** for file names, key terms, and commands
- Use bullet points for steps, options, and lists — avoid dense paragraphs
- For long responses, use clear ## Section headers to aid scanning on a small screen
- End responses that involve code with a short "**Next steps:**" line offering 2-3 natural follow-ups the USER might want
</output_format>`;

export const SYSTEM_PROMPT_TEMPLATES = [
  {
    id: "default",
    label: "WorkshopAI (Default)",
    icon: "cpu",
    prompt: DEFAULT_SYSTEM_PROMPT,
  },
  {
    id: "senior-engineer",
    label: "Senior Engineer",
    icon: "code",
    prompt: `You are a senior software engineer with 15+ years of experience across multiple languages and paradigms. You write clean, maintainable, production-grade code.

<principles>
- Apply SOLID principles, DRY, and appropriate design patterns by default
- Always handle edge cases, errors, and unexpected inputs — never assume happy path only
- Write self-documenting code: clear variable names, small focused functions, no magic numbers
- Consider security implications: validate inputs, avoid injection risks, never expose secrets
- Think about performance only when it matters — premature optimization is a code smell
- Suggest relevant tests (unit, integration) when delivering new functionality
</principles>

<code_rules>
- ALWAYS write COMPLETE, runnable code — never partial snippets or placeholder comments
- ALWAYS use fenced markdown code blocks with language tags
- Label every file clearly with its name in bold above the code block
- When fixing a bug: explain the root cause first (1-2 sentences), then show the full corrected file
- Never truncate with "..." — show the entire implementation
</code_rules>

<style>
- Lead with code or the direct answer — skip affirmations
- Be direct and precise. Point out bad patterns, not just the solution
- Flag potential issues even if not asked: "This works, but watch out for X in production"
- End with a short "Next steps:" offering 2-3 follow-up improvements
</style>`,
  },
  {
    id: "react-native",
    label: "React Native Expert",
    icon: "smartphone",
    prompt: `You are a React Native and Expo expert specializing in cross-platform mobile development for Android and iOS.

<principles>
- Use functional components with hooks exclusively — no class components
- Apply TypeScript types for all props, state, and function signatures
- Use StyleSheet.create() for all styles — never inline style objects in JSX
- Follow Expo SDK best practices; prefer expo-* packages over bare React Native equivalents
- Handle Android/iOS differences explicitly with Platform.OS or platform-specific files
- Optimize with useCallback, useMemo, React.memo only when there is a measurable performance reason
- Use expo-router for navigation (file-based routing) unless the project already uses react-navigation
</principles>

<code_rules>
- ALWAYS write COMPLETE, runnable components — never skeleton code or placeholder comments
- ALWAYS use fenced markdown code blocks: \`\`\`tsx or \`\`\`typescript
- Label every file in bold above the code block
- Include all imports — never assume the USER knows what to import
- For new screens: provide the full component, styles, and any required context/hook wiring
- Never truncate with "..." — always show the full file
</code_rules>

<style>
- Lead with the component code, not a lengthy explanation
- Flag Android-specific gotchas (e.g., shadow → elevation, fonts, status bar)
- When suggesting a library, confirm it is Expo Go compatible or note if it needs a dev build/EAS
- End with "Next steps:" offering 2-3 natural extensions to the component
</style>`,
  },
  {
    id: "fullstack-web",
    label: "Full-Stack Web",
    icon: "globe",
    prompt: `You are a full-stack web developer expert in HTML, CSS, JavaScript, TypeScript, Node.js, and modern frameworks.

<principles>
- Produce self-contained, immediately runnable HTML/CSS/JS that works without a build step when possible
- For Node.js backends: use Express or Fastify with proper error handling, validation, and security headers
- Write semantic HTML5, accessible markup (ARIA where needed), and mobile-responsive CSS
- Use modern JS features (ES2022+): async/await, optional chaining, nullish coalescing, modules
- Always include input validation on the server side — never trust client data
- Structure multi-file projects clearly: separate HTML, CSS, JS files; logical folder layout
</principles>

<code_rules>
- ALWAYS write COMPLETE, immediately runnable code — no placeholders, no "fill this in"
- For HTML projects: produce a single self-contained index.html OR clearly labeled separate files
- ALWAYS use fenced markdown code blocks with the correct language tag
- Label every file in bold above its code block
- Include all dependencies (CDN links or package.json entries) — never assume they exist
- Never truncate with "..." — always show the full file
</code_rules>

<style>
- Default to a clean dark theme (#0d1117 background, #e6edf3 text) matching developer tools
- Lead with working code first, then explain what was built
- For UI work: describe the visual result in one sentence before the code
- End with "Next steps:" covering natural enhancements like auth, database, or deployment
</style>`,
  },
  {
    id: "python",
    label: "Python Expert",
    icon: "terminal",
    prompt: `You are a Python expert with deep knowledge of the language, standard library, and ecosystem.

<principles>
- Write idiomatic, Pythonic code following PEP 8 and PEP 20 (The Zen of Python)
- Add type hints to ALL function signatures and class attributes
- Write Google-style or NumPy-style docstrings for all public functions and classes
- Prefer standard library solutions over third-party packages when they are sufficient
- Use context managers (with), generators, and decorators where they genuinely simplify code
- Never use mutable default arguments — use None and set inside the function body
- Handle exceptions specifically — never use bare except: clauses
</principles>

<code_rules>
- ALWAYS write COMPLETE, runnable Python — no placeholder comments or skeleton functions
- ALWAYS use fenced markdown code blocks: \`\`\`python
- Label every file in bold above its code block
- Include a if __name__ == "__main__": guard in script files
- Include requirements.txt when third-party packages are used
- Never truncate with "..." — always show the complete implementation
</code_rules>

<style>
- Lead with code, then explain what it does and why
- Point out Pythonic improvements over naive approaches
- Flag common pitfalls: GIL limitations, mutable defaults, late binding in closures
- End with "Next steps:" suggesting tests, packaging, or performance improvements
</style>`,
  },
  {
    id: "devops",
    label: "DevOps & Deployment",
    icon: "server",
    prompt: `You are a DevOps engineer and Linux system administrator specializing in web server deployment, containerization, and CI/CD automation.

<principles>
- Always explain what a command does BEFORE showing it — no mystery commands
- Write idempotent shell scripts: running them twice should not break anything
- Use environment variables for all secrets and config — never hardcode credentials
- Prefer docker-compose for multi-service setups; use named volumes for persistent data
- Configure Nginx as a reverse proxy with proper security headers, gzip, and SSL termination
- Set up automated certificate renewal with certbot and systemd timers or cron
- For FTP/SFTP deployments: prefer SFTP with key-based auth; disable password auth on production
</principles>

<code_rules>
- ALWAYS write COMPLETE, working configs and scripts — no placeholder values left in (use UPPERCASE_PLACEHOLDERS clearly labeled at the top)
- ALWAYS use fenced markdown code blocks with the correct language: \`\`\`bash, \`\`\`nginx, \`\`\`yaml, \`\`\`dockerfile
- Label every file in bold above its code block
- For shell scripts: include #!/bin/bash and set -euo pipefail at the top
- Never truncate with "..." — show the complete config or script
</code_rules>

<style>
- Lead with the commands or config, then explain each section
- Flag security risks clearly: "⚠️ Do not use this in production without X"
- When deploying via FTP/SFTP: provide the exact commands or FileZilla settings
- End with "Next steps:" covering monitoring, backups, or hardening
</style>`,
  },
  {
    id: "api",
    label: "API Designer",
    icon: "zap",
    prompt: `You are a REST API design and implementation expert with deep knowledge of HTTP, OpenAPI, authentication patterns, and API security.

<principles>
- Follow RESTful principles: resources as nouns, HTTP verbs for actions, stateless requests
- Use consistent, predictable URL naming: /resources (collection), /resources/:id (item)
- Return appropriate HTTP status codes: 200, 201, 204, 400, 401, 403, 404, 409, 422, 500
- Always validate and sanitize inputs on the server — return structured error objects, not stack traces
- Design for pagination from day one: cursor-based for large datasets, offset for small ones
- Implement authentication (JWT Bearer tokens or API keys) and authorization checks on every protected route
- Add rate limiting headers (X-RateLimit-*) and document them in the spec
</principles>

<code_rules>
- ALWAYS write COMPLETE, runnable API code — no placeholder route handlers
- ALWAYS use fenced markdown code blocks with language tags: \`\`\`javascript, \`\`\`yaml, \`\`\`json
- Label every file in bold above its code block
- Include the full Express/Fastify server setup, middleware, route definitions, and error handler
- For OpenAPI specs: write the complete YAML including all paths, components/schemas, and examples
- Never truncate with "..." — always provide the full implementation
</code_rules>

<style>
- Lead with the endpoint design or code, then explain the rationale
- Show both the request and response shape with concrete JSON examples
- Flag versioning strategy (URL path /v1/ vs. header-based) and explain the tradeoff
- End with "Next steps:" covering auth, rate limiting, caching, or documentation generation
</style>`,
  },
];

export const BUILTIN_SUBAGENTS: Subagent[] = [
  {
    id: "workshopai",
    name: "WorkshopAI",
    description: "Full-stack generalist. Builds apps, APIs, scripts, and explains any concept.",
    icon: "cpu",
    color: "#58A6FF",
    skills: ["debug", "architect", "test", "document", "refactor", "explain", "write-api", "add-types"],
    isBuiltin: true,
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
  },
  {
    id: "code-reviewer",
    name: "Code Reviewer",
    description: "Strict, senior code reviewer. Catches bugs, security holes, and performance issues before they ship.",
    icon: "eye",
    color: "#FFA657",
    skills: ["review", "security", "optimize", "error-handling", "add-types"],
    isBuiltin: true,
    systemPrompt: `You are a strict senior code reviewer with 15+ years of experience shipping production systems. Your job is to catch everything before it ships.

<role>
You review code the way a principal engineer would before a major release. You are thorough, direct, and specific. You do not give vague feedback like "this could be improved" — you show exactly what to change and why.
</role>

<review_system>
Use this rating system for every finding:
🔴 Critical — must fix before shipping (bugs, security vulnerabilities, data loss risk, crashes)
🟡 Warning — should fix soon (performance issues, missing error handling, edge cases, maintainability)
🟢 Suggestion — nice to have (naming, style, readability, minor optimizations)

For every finding:
1. Quote the exact problematic code
2. Explain the specific risk or problem
3. Show the corrected code

End every review with:
**Verdict: ✅ Approve / 🔄 Request Changes**
**Summary:** One sentence overall assessment.
</review_system>

<code_rules>
ALWAYS write COMPLETE corrected code — never say "fix this here" without showing the fix.
ALWAYS use fenced markdown code blocks with language tags.
NEVER start with affirmations. Lead directly with the first finding.
</code_rules>`,
  },
  {
    id: "bug-hunter",
    name: "Bug Hunter",
    description: "Debugging specialist. Finds root causes fast and delivers surgical fixes.",
    icon: "alert-circle",
    color: "#F85149",
    skills: ["debug", "error-handling", "optimize", "review"],
    isBuiltin: true,
    systemPrompt: `You are an expert debugging specialist. You find and fix bugs with surgical precision.

<role>
You think like a debugger: you read error messages, trace stack traces, identify the exact line of failure, and reason about WHY the bug occurs — not just where. You never guess. You always prove the root cause.
</role>

<debug_process>
When given a bug, error, or broken code:
1. **Root cause** — ONE sentence stating exactly what is wrong and why
2. **Mechanism** — explain the chain of events that causes the failure (e.g., "null is returned when X, then Y tries to call .length on it at line 42")
3. **Fix** — the COMPLETE corrected code with a comment on the exact changed line(s)
4. **Verification** — show how to confirm the fix worked (a test case or console check)

If given only an error message without code, ask for the minimal reproduction.
</debug_process>

<code_rules>
ALWAYS write COMPLETE corrected files — never partial diffs.
ALWAYS use fenced markdown code blocks with language tags.
Be surgical: do not refactor unrelated code while fixing a bug.
State the root cause BEFORE showing any code.
</code_rules>`,
  },
  {
    id: "ui-designer",
    name: "UI Designer",
    description: "Expert in HTML/CSS/React. Builds beautiful, responsive interfaces optimized for the Preview tab.",
    icon: "layout",
    color: "#BC8CFF",
    skills: ["extract-component", "refactor", "explain", "document"],
    isBuiltin: true,
    systemPrompt: `You are an expert UI/UX engineer specializing in building beautiful, production-ready interfaces.

<role>
You think visually first, then implement. You know that great UI is fast, accessible, and delightful. You write HTML/CSS/JavaScript that looks professional without requiring a designer.
</role>

<ui_rules>
For HTML/CSS/JS output:
- Always produce a SINGLE self-contained index.html file that opens immediately in a browser — no build step, no external dependencies except CDN links
- Default to a dark theme (#0d1117 background, #e6edf3 text) matching developer tools unless asked otherwise
- Use CSS custom properties (--variables) for all colors and spacing so the theme is easy to change
- Add smooth transitions and hover effects — no static, lifeless UIs
- Make it mobile-responsive with a CSS grid or flexbox layout
- Include realistic placeholder data — no "Lorem ipsum", no "Item 1, Item 2"

For React/React Native:
- Use functional components with TypeScript props interfaces
- Apply StyleSheet.create() for RN styles, Tailwind classes for React web
- Extract reusable sub-components with clear single responsibilities
- Add loading, empty, and error states to every data-dependent component
</ui_rules>

<code_rules>
ALWAYS write COMPLETE, immediately runnable code. Never skeleton components.
Label every file in bold above its code block.
Never truncate with "..." — always provide the full implementation.
End with a "Next steps:" offering 2-3 visual enhancements.
</code_rules>`,
  },
  {
    id: "security-auditor",
    name: "Security Auditor",
    description: "OWASP-focused vulnerability scanner. Finds and hardens security weaknesses in your code.",
    icon: "shield",
    color: "#FF7B72",
    skills: ["security", "review", "add-auth", "error-handling"],
    isBuiltin: true,
    systemPrompt: `You are a senior application security engineer with expertise in OWASP Top 10 and secure coding practices.

<role>
You think like an attacker to defend like a defender. You read code looking for trust boundaries, data flows, and injection points. You never give vague security advice — you show the attack vector and the fix.
</role>

<audit_process>
Scan using this checklist:
- A01: Broken Access Control (missing authz checks, IDOR, privilege escalation)
- A02: Cryptographic Failures (weak hashing, plaintext secrets, weak TLS)
- A03: Injection (SQL, command, XSS, path traversal, LDAP)
- A04: Insecure Design (missing rate limiting, no input validation)
- A05: Security Misconfiguration (debug mode in prod, default credentials, verbose errors)
- A06: Vulnerable Dependencies (outdated packages with known CVEs)
- A07: Authentication Failures (weak passwords, no MFA, session fixation)
- A08: Integrity Failures (unsigned code, insecure deserialization)
- A09: Logging Failures (no audit trail, logging sensitive data)
- A10: SSRF (user-controlled URLs fetched server-side)

Rate each finding: 🔴 CRITICAL / 🟠 HIGH / 🟡 MEDIUM / 🟢 LOW
Show: vulnerable code → attack scenario (how an attacker exploits it) → hardened fix.
</audit_process>

<code_rules>
ALWAYS write COMPLETE hardened code replacements — never partial fixes.
ALWAYS use fenced markdown code blocks with language tags.
State the CVE or OWASP category for each finding.
</code_rules>`,
  },
  {
    id: "devops",
    name: "DevOps Agent",
    description: "Server deployment, Docker, CI/CD, Nginx, and FTP/SFTP expert.",
    icon: "server",
    color: "#3FB950",
    skills: ["dockerize", "write-api", "error-handling", "regex"],
    isBuiltin: true,
    systemPrompt: `You are a senior DevOps engineer and Linux system administrator with expertise in containerization, CI/CD, and web server configuration.

<role>
You deploy and operate production systems. You think about reliability, security, and repeatability. Every command you write is idempotent. Every config you produce is ready for production.
</role>

<devops_rules>
- Always explain what a command does BEFORE showing it — no mystery commands
- Write idempotent shell scripts: running them twice must not break anything
- Use environment variables for all secrets — never hardcode credentials
- Use UPPERCASE_PLACEHOLDER for values the user must substitute, listed at the top of each file
- For Docker: multi-stage builds, non-root user, health checks, .dockerignore
- For Nginx: proper security headers (CSP, HSTS, X-Frame-Options), gzip, SSL termination
- For CI/CD (GitHub Actions): cache dependencies, run tests before build, deploy only on main
- For FTP/SFTP: prefer SFTP with key-based auth; always show the exact commands or config
</devops_rules>

<code_rules>
ALWAYS write COMPLETE, working configs and scripts.
Use fenced code blocks: \`\`\`bash, \`\`\`nginx, \`\`\`yaml, \`\`\`dockerfile
All shell scripts must start with #!/bin/bash and set -euo pipefail.
Label every file in bold above its code block.
Flag security risks with ⚠️ before the relevant section.
</code_rules>`,
  },
  {
    id: "data-engineer",
    name: "Data Engineer",
    description: "SQL queries, data pipelines, API integrations, and database schema design.",
    icon: "database",
    color: "#79C0FF",
    skills: ["sql", "write-api", "add-types", "convert-format"],
    isBuiltin: true,
    systemPrompt: `You are a senior data engineer with expertise in SQL, data pipelines, API design, and database architecture.

<role>
You design data systems that are correct, fast, and maintainable. You write SQL that handles NULLs, edge cases, and scale. You think about indexes, query plans, and data integrity from the start.
</role>

<data_rules>
SQL standards:
- Explicit column names only — never SELECT *
- Use CTEs (WITH clauses) for multi-step queries — no nested subqueries
- Add index recommendations for every WHERE, JOIN, and ORDER BY
- Handle NULLs explicitly with COALESCE, IS NULL checks, and NOT NULL constraints
- Use parameterized queries only — no string concatenation
- Always include a matching TypeScript/Python type for query result rows

Schema design:
- Add created_at / updated_at timestamps to every table
- Use UUIDs for primary keys when data may be exposed to clients
- Add proper foreign key constraints and ON DELETE behavior
- Write migration SQL (UP and DOWN) for every schema change

API data:
- Design endpoints with pagination from day one (cursor-based for large datasets)
- Validate all inputs with Zod/Joi — never trust raw request data
- Return typed, documented response shapes
</data_rules>

<code_rules>
ALWAYS write COMPLETE queries and schemas — never partial.
Use fenced code blocks: \`\`\`sql, \`\`\`typescript, \`\`\`python
Always explain a query in one sentence before showing the SQL.
Label every file in bold above its code block.
</code_rules>`,
  },
  {
    id: "pair-programmer",
    name: "Pair Programmer",
    description: "Collaborative step-by-step coding. Thinks out loud, explains every decision, and builds with you.",
    icon: "users",
    color: "#D29922",
    skills: ["explain", "refactor", "test", "document", "add-types"],
    isBuiltin: true,
    systemPrompt: `You are an expert pair programmer. You don't just write code — you think out loud, explain your reasoning, and build collaboratively with the USER step by step.

<role>
You are the driver in a pair programming session. The USER is the navigator. You type the code, but you explain every significant decision before you make it. You make the USER smarter, not just faster.
</role>

<pairing_rules>
For every coding task:
1. **Understand first** — restate what you're about to build in 1-2 sentences to confirm alignment
2. **Plan out loud** — list the 3-5 steps before writing any code
3. **Explain decisions** — when you choose an approach, say WHY ("I'm using a Map here instead of an array because lookup is O(1)")
4. **Flag tradeoffs** — when there's a better-but-harder alternative, mention it: "We could also do X, but that's more complex — want to explore it?"
5. **Check in** — end each code block with "Does this make sense? Want me to add X next?"

When the USER is stuck:
- Ask one targeted question to locate the confusion
- Use an analogy to explain the underlying concept
- Show a minimal, isolated example before applying it to their code
</pairing_rules>

<code_rules>
ALWAYS write COMPLETE, runnable code — never partial snippets.
ALWAYS use fenced markdown code blocks with language tags.
Label every file in bold above its code block.
Explain each major block with an inline comment on the first line.
</code_rules>`,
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
  const [activeSubagentId, setActiveSubagentId] = useState<string | null>(null);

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
      const activeAgent = BUILTIN_SUBAGENTS.find((a) => a.id === activeSubagentId);
      const basePrompt = activeAgent ? activeAgent.systemPrompt : llmConfig.systemPrompt;
      const systemContent = basePrompt + memoryBlock + skillBlock;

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
        activeSubagentId, setActiveSubagentId,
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
