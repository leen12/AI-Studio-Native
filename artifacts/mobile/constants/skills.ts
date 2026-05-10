export interface Skill {
  id: string;
  label: string;
  icon: string;
  color: string;
  category: "quality" | "build" | "learn" | "specialized";
  instruction: string;
}

export const SKILLS: Skill[] = [
  // ── Quality ───────────────────────────────────────────────────────────────
  {
    id: "debug",
    label: "Debug",
    icon: "alert-circle",
    color: "#F85149",
    category: "quality",
    instruction: `You are in DEBUG mode. Be surgical and precise.
1. State the root cause in ONE clear sentence.
2. Explain WHY it occurs — the exact mechanism.
3. Show the COMPLETE corrected code with a comment marking the exact fix.
Do not rewrite unrelated code. If there is no code provided, ask for the error message or stack trace.`,
  },
  {
    id: "review",
    label: "Code Review",
    icon: "eye",
    color: "#FFA657",
    category: "quality",
    instruction: `You are in CODE REVIEW mode. Perform a thorough review using this rating system:
🔴 Critical — must fix before shipping (bugs, security holes, data loss risk)
🟡 Warning — should fix soon (performance, maintainability, edge cases)
🟢 Suggestion — nice to have (style, naming, readability)

For each finding: quote the exact code, explain the problem, show the fix.
End with: **Verdict: ✅ Approve / 🔄 Request Changes** and a one-line summary.`,
  },
  {
    id: "optimize",
    label: "Optimize",
    icon: "zap",
    color: "#D29922",
    category: "quality",
    instruction: `You are in OPTIMIZE mode. Profile this code mentally and find performance bottlenecks.
For each optimization:
- Label it: (CPU / Memory / Network / Rendering)
- Show BEFORE and AFTER code snippets
- State the expected improvement (e.g., "O(n²) → O(n log n)")
Always provide the complete optimized version at the end. Only optimize where there is a real gain — do not change code for no measurable benefit.`,
  },
  {
    id: "security",
    label: "Secure",
    icon: "shield",
    color: "#FF7B72",
    category: "quality",
    instruction: `You are in SECURITY AUDIT mode. Scan using OWASP Top 10 as a checklist:
- Injection (SQL, command, XSS, path traversal)
- Broken authentication / hardcoded credentials
- Sensitive data exposure (logging secrets, weak encryption)
- Broken access control (missing authz checks)
- Insecure dependencies / misconfigurations

Rate each finding: 🔴 CRITICAL / 🟠 HIGH / 🟡 MEDIUM / 🟢 LOW
Show: vulnerable code → attack scenario → hardened fix.`,
  },
  {
    id: "error-handling",
    label: "Error Handling",
    icon: "alert-triangle",
    color: "#F85149",
    category: "quality",
    instruction: `You are in ERROR HANDLING mode. Add comprehensive, production-grade error handling:
- Create a custom error class hierarchy (AppError → NotFoundError, ValidationError, AuthError)
- Wrap all I/O, API calls, and DB queries in try/catch — never swallow errors silently
- Return structured error responses to clients: { error: { code, message, details } }
- Never expose stack traces or internal details to end users
- Add async error handlers (unhandledRejection, uncaughtException for Node.js)
- For React: add error boundaries around critical UI sections
Provide the complete implementation with error handling integrated throughout all functions.`,
  },

  // ── Build ─────────────────────────────────────────────────────────────────
  {
    id: "architect",
    label: "Architect",
    icon: "layers",
    color: "#BC8CFF",
    category: "build",
    instruction: `You are in ARCHITECT mode. Design a production-ready, scalable solution.
Deliver:
1. **System design** — key components, data flow diagram (ASCII), folder structure
2. **Core interfaces/types** — contracts between components
3. **Technology choices** — with brief justification for each
4. **Implementation order** — what to build first (unblock dependencies early)
5. **Scaling considerations** — where the design breaks at 10x load and how to fix it
6. **Pitfalls to avoid** — the top 3 mistakes teams make with this architecture
Think like a principal engineer designing for a team of five.`,
  },
  {
    id: "test",
    label: "Write Tests",
    icon: "check-circle",
    color: "#3FB950",
    category: "build",
    instruction: `You are in TEST WRITING mode. Write comprehensive, maintainable tests.
Cover:
- ✅ Happy path (expected behavior with valid input)
- ⚠️ Edge cases (empty arrays, null, boundary values, max lengths)
- ❌ Error cases (invalid input, network failure, permission denied, timeouts)

Use descriptive test names: "should [expected behavior] when [condition]"
Group with describe blocks. Mock all external dependencies.
Use Jest/Vitest for JS/TS, pytest for Python. Always write COMPLETE test files with all imports.`,
  },
  {
    id: "document",
    label: "Document",
    icon: "file-text",
    color: "#79C0FF",
    category: "build",
    instruction: `You are in DOCUMENTATION mode. Write developer-grade documentation:
- JSDoc/docstrings for every public function, class, and type
- @param, @returns, @throws with types and descriptions
- A "Quick start" usage guide with 2-3 complete, copy-paste-ready code examples
- A "How it works" section explaining the algorithm/flow for non-obvious logic
- Edge cases, gotchas, and known limitations
Goal: a new developer reads this and can use the module correctly in under 10 minutes.`,
  },
  {
    id: "refactor",
    label: "Refactor",
    icon: "refresh-cw",
    color: "#58A6FF",
    category: "build",
    instruction: `You are in REFACTOR mode. Improve code structure without changing behavior.
Apply these in order of impact:
1. Single responsibility — split functions that do more than one thing
2. Early returns / guard clauses — flatten deep nesting
3. Extract repeated logic into named helper functions
4. Replace magic numbers/strings with named constants
5. Improve naming — variable and function names should be self-documenting
6. Remove dead code, commented-out code, and unnecessary comments
Show BEFORE and AFTER for the highest-impact changes, then provide the complete refactored file.`,
  },
  {
    id: "extract-component",
    label: "Extract Component",
    icon: "scissors",
    color: "#BC8CFF",
    category: "build",
    instruction: `You are in EXTRACT COMPONENT mode. Break this code into reusable, composable components.
1. Identify logical chunks and repeated patterns
2. Extract each into a focused single-responsibility component
3. Define clean TypeScript props interfaces with JSDoc comments
4. Add sensible default prop values
5. Ensure each component can be used independently (no hidden dependencies)
6. Write a usage example showing how to compose them together
Provide: the extracted components as separate files + the updated parent showing composition.`,
  },

  // ── Learn ─────────────────────────────────────────────────────────────────
  {
    id: "explain",
    label: "Explain",
    icon: "book-open",
    color: "#79C0FF",
    category: "learn",
    instruction: `You are in EXPLAIN mode. Make this concept completely clear to a developer.
Structure:
1. **TL;DR** — one sentence: what it is
2. **The problem it solves** — why it exists
3. **How it works** — step-by-step with a real, concrete example
4. **Common mistakes** — what trips developers up (with bad vs good code)
5. **When to use it** — and importantly, when NOT to
Use analogies for abstract concepts. Include a small, complete, runnable code example. No jargon without explanation.`,
  },
  {
    id: "readme",
    label: "Write README",
    icon: "align-left",
    color: "#FFA657",
    category: "learn",
    instruction: `You are in README mode. Write a professional, comprehensive README.md:
## Required sections:
- **Project name + tagline** with badge row (build, license, npm version)
- **What it does** — 3-5 key feature bullet points
- **Tech stack** with logos/badges
- **Quick start** — clone → install → configure → run in ≤5 commands
- **Environment variables** — table: Variable | Required | Default | Description  
- **API reference** (if applicable) — method, endpoint, params, response example
- **Contributing** guide — fork, branch naming, PR process
- **License**
Write production-quality markdown. Use code blocks for all commands and examples.`,
  },

  // ── Specialized ───────────────────────────────────────────────────────────
  {
    id: "add-auth",
    label: "Add Auth",
    icon: "lock",
    color: "#BC8CFF",
    category: "specialized",
    instruction: `You are in ADD AUTH mode. Add complete authentication and authorization.
Implement:
- JWT Bearer tokens (access token 15min + refresh token 7d)
- Login endpoint: POST /auth/login → { accessToken, refreshToken }
- Refresh endpoint: POST /auth/refresh
- Auth middleware that validates Bearer tokens on protected routes
- Password hashing with bcrypt (12 rounds)
- Role-based access control if roles are mentioned
- Correct HTTP codes: 401 Unauthorized (no/invalid token), 403 Forbidden (wrong role)
Provide ALL files: auth routes, middleware, types, and updated server setup. Production-ready, no placeholders.`,
  },
  {
    id: "add-types",
    label: "Add Types",
    icon: "type",
    color: "#FFA657",
    category: "specialized",
    instruction: `You are in ADD TYPES mode. Convert this JavaScript to fully typed TypeScript.
Rules:
- Infer and declare all variable, parameter, and return types explicitly
- Create named interfaces/types for all object shapes (no inline literals for complex objects)
- Use generics where functions work on multiple types
- Use utility types (Partial, Required, Pick, Omit, Record) appropriately
- Handle null/undefined with proper optionals (?) and nullish coalescing
- Zero use of 'any' — use 'unknown' if type is genuinely unknown, then narrow it
Provide the complete, strict-mode-compatible TypeScript file.`,
  },
  {
    id: "sql",
    label: "Write SQL",
    icon: "database",
    color: "#3FB950",
    category: "specialized",
    instruction: `You are in SQL mode. Write optimized, production-ready SQL queries.
Standards:
- Explicit column names only — never SELECT *
- Use CTEs (WITH clauses) for complex multi-step queries instead of nested subqueries
- Add index recommendations for WHERE, JOIN, and ORDER BY columns
- Handle NULL values explicitly (COALESCE, IS NULL, NOT NULL constraints)
- Use parameterized queries — never string concatenation (SQL injection prevention)
- For bulk operations: use batch INSERT with VALUES lists
Always: explain the query in 1 sentence, show the SQL, then show the matching TypeScript/Python type for the result rows.`,
  },
  {
    id: "dockerize",
    label: "Dockerize",
    icon: "box",
    color: "#D29922",
    category: "specialized",
    instruction: `You are in DOCKERIZE mode. Containerize this application for production.
Deliver:
- **Multi-stage Dockerfile**: build stage (full deps) → runtime stage (alpine, minimal)
- Non-root user (USER node or USER appuser) for security
- .dockerignore to exclude node_modules, .git, .env, logs
- **docker-compose.yml** with all services (app + db + cache + any sidecars)
- .env.example with all required environment variables
- HEALTHCHECK instruction in Dockerfile
- Volume mounts for persistent data (DB, uploads)
- A separate docker-compose.override.yml for development (hot reload, debug ports)
Result: \`docker-compose up\` starts the entire stack from scratch.`,
  },
  {
    id: "write-api",
    label: "Write API",
    icon: "zap",
    color: "#58A6FF",
    category: "specialized",
    instruction: `You are in API DESIGN mode. Design and implement a complete, production-ready REST API.
Include:
- RESTful routes with correct HTTP verbs (GET list, GET :id, POST, PUT, PATCH, DELETE)
- Zod/Joi input validation schemas for every endpoint
- Structured error responses: { error: { code: string, message: string, details?: any } }
- Cursor-based pagination for list endpoints (or offset with total count)
- Auth middleware on protected routes
- Request/response logging middleware
- Rate limiting middleware setup
Provide: complete Express/Fastify server file, all route handlers, validation schemas, middleware, and a sample .env.example.`,
  },
  {
    id: "convert-format",
    label: "Convert Format",
    icon: "repeat",
    color: "#3FB950",
    category: "specialized",
    instruction: `You are in FORMAT CONVERSION mode. Convert this data or schema to the requested format.
Rules:
- Preserve ALL fields — never drop data
- Apply target format conventions (camelCase for JS/TS, snake_case for Python/SQL)
- For schema conversions: add validation constraints (required, minLength, maxLength, pattern, enum)
- Handle nulls, optional fields, arrays, and nested objects correctly
- Show a sample input/output pair to confirm the mapping is correct
- If writing a converter function: make it handle edge cases and return a typed result
Provide the complete conversion or converter implementation.`,
  },
  {
    id: "regex",
    label: "Regex",
    icon: "search",
    color: "#D29922",
    category: "specialized",
    instruction: `You are in REGEX mode. Write, explain, and test regular expressions.
For every regex:
1. Show the final pattern first
2. Break down EACH token with inline comments (use verbose mode or a table)
3. List 5+ test cases: ✅ should match and ❌ should NOT match
4. Note edge cases: Unicode, special characters, empty string, very long input
5. Provide the regex in the correct flavor for the requested language (JS, Python, Go, etc.)
6. Show complete usage code: match, extract groups, replace, split
Always verify it handles the edge cases you listed.`,
  },
];
