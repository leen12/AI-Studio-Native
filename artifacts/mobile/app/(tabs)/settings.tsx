import React, { useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useApp, SYSTEM_PROMPT_TEMPLATES, BUILTIN_SUBAGENTS, type MCPServer } from "@/context/AppContext";
import { useModel } from "@/context/ModelContext";
import { SKILLS } from "@/constants/skills";

const CLOUD_PROVIDERS = [
  { id: "groq", label: "Groq", icon: "zap", note: "Free tier · fast LLaMA", url: "https://console.groq.com" },
  { id: "openai", label: "OpenAI", icon: "cpu", note: "GPT-4o-mini", url: "https://platform.openai.com/api-keys" },
  { id: "custom", label: "Custom", icon: "settings", note: "Any OpenAI-compatible", url: null },
] as const;

const MCP_PRESETS = [
  {
    name: "Filesystem",
    cmd: "npx -y @modelcontextprotocol/server-filesystem /home/user/projects",
    description: "Read, write, and list files on the local filesystem",
    icon: "folder",
    color: "#D29922",
  },
  {
    name: "GitHub",
    cmd: "npx -y @modelcontextprotocol/server-github",
    description: "Search repos, read files, create issues and PRs",
    icon: "github",
    color: "#58A6FF",
  },
  {
    name: "Brave Search",
    cmd: "npx -y @modelcontextprotocol/server-brave-search",
    description: "Real-time web search via Brave Search API",
    icon: "search",
    color: "#FFA657",
  },
  {
    name: "SQLite",
    cmd: "npx -y @modelcontextprotocol/server-sqlite ./data.db",
    description: "Query and modify a local SQLite database",
    icon: "database",
    color: "#3FB950",
  },
  {
    name: "Fetch / Web",
    cmd: "npx -y @modelcontextprotocol/server-fetch",
    description: "Fetch any URL and extract text or HTML content",
    icon: "globe",
    color: "#79C0FF",
  },
  {
    name: "Memory Store",
    cmd: "npx -y @modelcontextprotocol/server-memory",
    description: "Persistent key-value memory across conversations",
    icon: "bookmark",
    color: "#BC8CFF",
  },
  {
    name: "PostgreSQL",
    cmd: "npx -y @modelcontextprotocol/server-postgres postgresql://localhost/mydb",
    description: "Run SQL queries against a PostgreSQL database",
    icon: "database",
    color: "#79C0FF",
  },
  {
    name: "Puppeteer",
    cmd: "npx -y @modelcontextprotocol/server-puppeteer",
    description: "Browser automation — screenshots, scraping, form fills",
    icon: "monitor",
    color: "#FF7B72",
  },
  {
    name: "Everything (File Search)",
    cmd: "npx -y @modelcontextprotocol/server-everything",
    description: "Instant file search across the whole system (Windows)",
    icon: "search",
    color: "#F85149",
  },
  {
    name: "Sequential Thinking",
    cmd: "npx -y @modelcontextprotocol/server-sequential-thinking",
    description: "Break complex problems into step-by-step reasoning chains",
    icon: "cpu",
    color: "#BC8CFF",
  },
];

// ── MCP Server Modal ──────────────────────────────────────────────────────────
function MCPServerModal({ visible, onClose, existing }: {
  visible: boolean; onClose: () => void; existing?: MCPServer;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addMCPServer, updateMCPServer } = useApp();
  const [name, setName] = useState(existing?.name ?? "");
  const [url, setUrl] = useState(existing?.url ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");

  function handleSave() {
    if (!name.trim() || !url.trim()) return;
    if (existing) {
      updateMCPServer({ ...existing, name: name.trim(), url: url.trim(), description: description.trim() });
    } else {
      addMCPServer({ name: name.trim(), url: url.trim(), description: description.trim(), enabled: true });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[mcpStyles.container, { backgroundColor: colors.background }]}>
        <View style={[mcpStyles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
          <Text style={[mcpStyles.title, { color: colors.foreground }]}>
            {existing ? "Edit MCP Server" : "Add MCP Server"}
          </Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Feather name="x" size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <View style={[mcpStyles.infoBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
            <Feather name="info" size={13} color={colors.primary} />
            <Text style={[mcpStyles.infoText, { color: colors.mutedForeground }]}>
              MCP servers extend the AI with tools: file access, web search, databases, browser automation, and more.
              Tap a preset below to auto-fill.
            </Text>
          </View>

          {[
            { label: "Server Name", value: name, set: setName, placeholder: "e.g. Filesystem, GitHub, Brave Search" },
            { label: "Command or URL", value: url, set: setUrl, placeholder: "npx @modelcontextprotocol/server-..." },
            { label: "Description (optional)", value: description, set: setDescription, placeholder: "What this server provides" },
          ].map((f) => (
            <View key={f.label} style={mcpStyles.fieldGroup}>
              <Text style={[mcpStyles.fieldLabel, { color: colors.mutedForeground }]}>{f.label}</Text>
              <TextInput
                style={[mcpStyles.fieldInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                value={f.value}
                onChangeText={f.set}
                placeholder={f.placeholder}
                placeholderTextColor={colors.mutedForeground}
                autoCorrect={false}
                autoCapitalize="none"
              />
            </View>
          ))}

          <Pressable
            onPress={handleSave}
            disabled={!name.trim() || !url.trim()}
            style={[mcpStyles.saveBtn, { backgroundColor: name.trim() && url.trim() ? colors.primary : colors.secondary }]}
          >
            <Text style={[mcpStyles.saveBtnText, { color: name.trim() && url.trim() ? colors.primaryForeground : colors.mutedForeground }]}>
              {existing ? "Save Changes" : "Add Server"}
            </Text>
          </Pressable>

          <Text style={[mcpStyles.presetsTitle, { color: colors.foreground }]}>Presets — tap to auto-fill</Text>
          {MCP_PRESETS.map((ex) => (
            <Pressable
              key={ex.name}
              onPress={() => { setName(ex.name); setUrl(ex.cmd); setDescription(ex.description); }}
              style={[mcpStyles.presetItem, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={[mcpStyles.presetIcon, { backgroundColor: ex.color + "20" }]}>
                <Feather name={ex.icon as any} size={14} color={ex.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[mcpStyles.presetName, { color: colors.foreground }]}>{ex.name}</Text>
                <Text style={[mcpStyles.presetDesc, { color: colors.mutedForeground }]} numberOfLines={1}>{ex.description}</Text>
              </View>
              <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ── Main Settings Screen ──────────────────────────────────────────────────────
export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    llmConfig, updateLLMConfig,
    mcpServers, removeMCPServer, updateMCPServer,
    memories, removeMemory, clearMemories,
    activeSubagentId, setActiveSubagentId,
  } = useApp();
  const { loadedModel, downloadedModels, isExpoGo } = useModel();
  const [expanded, setExpanded] = useState<string | null>("mode");
  const [showApiKey, setShowApiKey] = useState(false);
  const [showMCPModal, setShowMCPModal] = useState(false);
  const [editingMCP, setEditingMCP] = useState<MCPServer | undefined>(undefined);
  const [showTemplates, setShowTemplates] = useState(false);

  function toggle(id: string) { setExpanded((p) => (p === id ? null : id)); }

  function Section({ id, title, icon, badge, children }: {
    id: string; title: string; icon: string; badge?: number; children: React.ReactNode;
  }) {
    const open = expanded === id;
    return (
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Pressable onPress={() => toggle(id)} style={[styles.sectionHeader, open && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
          <View style={styles.sectionLeft}>
            <Feather name={icon as any} size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
            {badge !== undefined && badge > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.badgeText, { color: colors.primaryForeground }]}>{badge}</Text>
              </View>
            )}
          </View>
          <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
        </Pressable>
        {open && <View style={styles.sectionBody}>{children}</View>}
      </View>
    );
  }

  function Field({ label, value, onChange, placeholder, secure, multiline }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder?: string; secure?: boolean; multiline?: boolean;
  }) {
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <View>
          <TextInput
            style={[styles.fieldInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }, multiline && { height: 100, textAlignVertical: "top" }, secure && { paddingRight: 42 }]}
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry={secure && !showApiKey}
            autoCorrect={false}
            autoCapitalize="none"
            multiline={multiline}
          />
          {secure && (
            <Pressable style={styles.eyeBtn} onPress={() => setShowApiKey((v) => !v)}>
              <Feather name={showApiKey ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const activeProvider = CLOUD_PROVIDERS.find((p) => p.id === llmConfig.cloudProvider);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <View style={styles.content}>
        {/* LLM Mode */}
        <View style={[styles.modeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.modeLabel, { color: colors.mutedForeground }]}>LLM Mode</Text>
          <View style={styles.modeRow}>
            {(["local", "cloud"] as const).map((m) => (
              <Pressable key={m} onPress={() => { updateLLMConfig({ mode: m }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                style={[styles.modeBtn, { flex: 1, backgroundColor: llmConfig.mode === m ? colors.primary : colors.secondary, borderColor: llmConfig.mode === m ? colors.primary : colors.border }]}>
                <Feather name={m === "local" ? "cpu" : "cloud"} size={14} color={llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground} />
                <Text style={[styles.modeBtnText, { color: llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground }]}>{m === "local" ? "On-Device" : "Cloud LLM"}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.statusBox, { backgroundColor: (llmConfig.mode === "local" ? loadedModel : llmConfig.cloudApiKey) ? colors.success + "15" : colors.warning + "15", borderColor: (llmConfig.mode === "local" ? loadedModel : llmConfig.cloudApiKey) ? colors.success + "40" : colors.warning + "40" }]}>
            <View style={[styles.statusDot, { backgroundColor: (llmConfig.mode === "local" ? loadedModel : llmConfig.cloudApiKey) ? colors.success : colors.warning }]} />
            <Text style={[styles.statusText, { color: (llmConfig.mode === "local" ? loadedModel : llmConfig.cloudApiKey) ? colors.success : colors.warning }]}>
              {llmConfig.mode === "local"
                ? (loadedModel ? `${loadedModel.name} loaded and ready` : downloadedModels.length > 0 ? "Go to Models tab to load a model" : "Go to Models tab to download a model")
                : (llmConfig.cloudApiKey ? `${llmConfig.cloudProvider} · ${llmConfig.cloudModel}` : "No API key — enter one below")}
            </Text>
          </View>
        </View>

        {/* LOCAL */}
        {llmConfig.mode === "local" && (
          <Section id="local" title="On-Device Models" icon="cpu">
            <View style={[styles.infoBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
              <Feather name="info" size={13} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                Manage models in the <Text style={{ color: colors.primary, fontWeight: "600" }}>Models tab</Text>. Loaded models are used automatically.
                {isExpoGo ? "\n\nOn-device inference requires a compiled APK (EAS build)." : ""}
              </Text>
            </View>
          </Section>
        )}

        {/* CLOUD */}
        {llmConfig.mode === "cloud" && (
          <Section id="cloud" title="Cloud LLM" icon="cloud">
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginBottom: 8 }]}>Provider</Text>
            <View style={styles.providerRow}>
              {CLOUD_PROVIDERS.map((p) => (
                <Pressable key={p.id} onPress={() => { updateLLMConfig({ cloudProvider: p.id }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                  style={[styles.providerBtn, { flex: 1, backgroundColor: llmConfig.cloudProvider === p.id ? colors.primary + "20" : colors.secondary, borderColor: llmConfig.cloudProvider === p.id ? colors.primary : colors.border }]}>
                  <Feather name={p.icon as any} size={14} color={llmConfig.cloudProvider === p.id ? colors.primary : colors.mutedForeground} />
                  <Text style={[styles.providerLabel, { color: llmConfig.cloudProvider === p.id ? colors.primary : colors.foreground }]}>{p.label}</Text>
                  <Text style={[styles.providerNote, { color: colors.mutedForeground }]}>{p.note}</Text>
                </Pressable>
              ))}
            </View>
            {activeProvider?.url && (
              <Pressable onPress={() => activeProvider.url && Linking.openURL(activeProvider.url)}
                style={[styles.linkBtn, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
                <Feather name="external-link" size={13} color={colors.primary} />
                <Text style={[styles.linkBtnText, { color: colors.primary }]}>Get a free {activeProvider.label} API key →</Text>
              </Pressable>
            )}
            <Field label="API Key" value={llmConfig.cloudApiKey} onChange={(v) => updateLLMConfig({ cloudApiKey: v })} placeholder="Paste your API key here" secure />
            <Field label="Model" value={llmConfig.cloudModel} onChange={(v) => updateLLMConfig({ cloudModel: v })} placeholder="llama-3.3-70b-versatile" />
            {llmConfig.cloudProvider === "custom" && (
              <Field label="Endpoint URL" value={llmConfig.cloudEndpoint} onChange={(v) => updateLLMConfig({ cloudEndpoint: v })} placeholder="https://api.example.com/v1/chat/completions" />
            )}
          </Section>
        )}

        {/* SUBAGENTS */}
        <Section id="agents" title="Subagents" icon="users">
          <View style={[styles.infoBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
            <Feather name="info" size={13} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              Subagents are specialist AI personas with dedicated system prompts and curated skill sets. Switch between them in the Chat tab or tap one below.
            </Text>
          </View>
          <View style={styles.agentGrid}>
            {BUILTIN_SUBAGENTS.map((agent) => {
              const isActive = agent.id === (activeSubagentId ?? "workshopai");
              return (
                <Pressable
                  key={agent.id}
                  onPress={() => {
                    setActiveSubagentId(agent.id === "workshopai" ? null : agent.id);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[styles.agentCard, {
                    backgroundColor: isActive ? agent.color + "12" : colors.secondary,
                    borderColor: isActive ? agent.color + "70" : colors.border,
                  }]}
                >
                  <View style={[styles.agentIcon, { backgroundColor: agent.color + "20" }]}>
                    <Feather name={agent.icon as any} size={16} color={agent.color} />
                  </View>
                  <Text style={[styles.agentName, { color: isActive ? agent.color : colors.foreground }]} numberOfLines={1}>
                    {agent.name}
                  </Text>
                  <Text style={[styles.agentDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {agent.description}
                  </Text>
                  {isActive && (
                    <View style={[styles.agentActiveDot, { backgroundColor: agent.color }]} />
                  )}
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.agentHint, { color: colors.mutedForeground }]}>
            Each agent has a specialized system prompt and a curated set of skill chips optimized for its role.
          </Text>
        </Section>

        {/* SYSTEM PROMPT */}
        <Section id="prompt" title="System Prompt" icon="terminal">
          <Pressable onPress={() => setShowTemplates(!showTemplates)}
            style={[styles.templateToggle, { borderColor: colors.border, backgroundColor: colors.secondary }]}>
            <Feather name="layout" size={14} color={colors.primary} />
            <Text style={[styles.templateToggleText, { color: colors.primary }]}>Choose a preset template</Text>
            <Feather name={showTemplates ? "chevron-up" : "chevron-down"} size={14} color={colors.mutedForeground} />
          </Pressable>

          {showTemplates && (
            <View style={styles.templateGrid}>
              {SYSTEM_PROMPT_TEMPLATES.map((t) => {
                const active = llmConfig.systemPrompt === t.prompt;
                return (
                  <Pressable key={t.id}
                    onPress={() => { updateLLMConfig({ systemPrompt: t.prompt }); setShowTemplates(false); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}
                    style={[styles.templateCard, { backgroundColor: active ? colors.primary + "15" : colors.secondary, borderColor: active ? colors.primary : colors.border }]}>
                    <Feather name={t.icon as any} size={14} color={active ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.templateLabel, { color: active ? colors.primary : colors.foreground }]}>{t.label}</Text>
                    {active && <Feather name="check" size={13} color={colors.primary} />}
                  </Pressable>
                );
              })}
            </View>
          )}

          <Field label="Custom System Prompt" value={llmConfig.systemPrompt} onChange={(v) => updateLLMConfig({ systemPrompt: v })} multiline />
          <Pressable
            onPress={() => { updateLLMConfig({ systemPrompt: SYSTEM_PROMPT_TEMPLATES[0].prompt }); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}
            style={[styles.resetBtn, { borderColor: colors.border }]}>
            <Feather name="rotate-ccw" size={13} color={colors.mutedForeground} />
            <Text style={[styles.resetText, { color: colors.mutedForeground }]}>Reset to default</Text>
          </Pressable>
        </Section>

        {/* MEMORY */}
        <Section id="memory" title="Memory" icon="bookmark" badge={memories.length}>
          <View style={[styles.infoBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
            <Feather name="info" size={13} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              Memories are injected into every conversation. Add them in the{" "}
              <Text style={{ color: colors.primary, fontWeight: "600" }}>Chat tab</Text>
              {" "}using the bookmark icon.
            </Text>
          </View>
          {memories.length > 0 ? (
            <View style={{ gap: 8 }}>
              {memories.map((m) => (
                <View key={m.id} style={[styles.memoryRow, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                  <Feather name="bookmark" size={12} color={colors.primary} style={{ marginTop: 1 }} />
                  <Text style={[styles.memoryText, { color: colors.foreground }]} numberOfLines={2}>{m.text}</Text>
                  <Pressable onPress={() => removeMemory(m.id)} hitSlop={8}>
                    <Feather name="x" size={14} color={colors.mutedForeground} />
                  </Pressable>
                </View>
              ))}
              <Pressable
                onPress={() => Alert.alert("Clear All", "Delete all memories?", [{ text: "Cancel", style: "cancel" }, { text: "Clear All", style: "destructive", onPress: clearMemories }])}
                style={[styles.resetBtn, { borderColor: colors.destructive + "60" }]}>
                <Feather name="trash-2" size={13} color={colors.destructive} />
                <Text style={[styles.resetText, { color: colors.destructive }]}>Clear all memories</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              No memories saved yet. Use the bookmark icon in the Chat tab.
            </Text>
          )}
        </Section>

        {/* MCP SERVERS */}
        <Section id="mcp" title="MCP Servers" icon="server" badge={mcpServers.filter(s => s.enabled).length}>
          <View style={[styles.infoBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
            <Feather name="info" size={13} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              MCP servers extend the AI with tools: file systems, web search, databases, browser automation, and more.
              {"\n"}10 prebuilt presets available when adding a server.
            </Text>
          </View>

          {mcpServers.map((server) => (
            <View key={server.id} style={[styles.mcpItem, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
              <View style={styles.mcpLeft}>
                <View style={[styles.mcpDot, { backgroundColor: server.enabled ? colors.success : colors.mutedForeground }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.mcpName, { color: colors.foreground }]}>{server.name}</Text>
                  <Text style={[styles.mcpUrl, { color: colors.mutedForeground }]} numberOfLines={1}>{server.url}</Text>
                  {server.description ? <Text style={[styles.mcpDesc, { color: colors.mutedForeground }]} numberOfLines={1}>{server.description}</Text> : null}
                </View>
              </View>
              <View style={styles.mcpActions}>
                <Switch value={server.enabled} onValueChange={(v) => updateMCPServer({ ...server, enabled: v })}
                  trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.primaryForeground}
                  style={{ transform: [{ scale: 0.8 }] }} />
                <Pressable onPress={() => { setEditingMCP(server); setShowMCPModal(true); }} hitSlop={8}>
                  <Feather name="edit-2" size={14} color={colors.mutedForeground} />
                </Pressable>
                <Pressable
                  onPress={() => Alert.alert("Remove", `Remove "${server.name}"?`, [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: () => removeMCPServer(server.id) }])}
                  hitSlop={8}>
                  <Feather name="trash-2" size={14} color={colors.destructive} />
                </Pressable>
              </View>
            </View>
          ))}

          <Pressable onPress={() => { setEditingMCP(undefined); setShowMCPModal(true); }}
            style={[styles.addMcpBtn, { borderColor: colors.primary + "50", backgroundColor: colors.primary + "10" }]}>
            <Feather name="plus" size={14} color={colors.primary} />
            <Text style={[styles.addMcpText, { color: colors.primary }]}>Add MCP Server</Text>
          </Pressable>
        </Section>

        {/* MODEL PARAMS */}
        <Section id="params" title="Model Parameters" icon="sliders">
          <View style={styles.paramRow}>
            <Text style={[styles.paramLabel, { color: colors.mutedForeground }]}>Temperature</Text>
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.temperature.toFixed(1)}</Text>
          </View>
          <View style={styles.chipRow}>
            {[0.1, 0.3, 0.5, 0.7, 1.0, 1.3, 1.5].map((t) => (
              <Pressable key={t} onPress={() => updateLLMConfig({ temperature: t })}
                style={[styles.chip, { backgroundColor: llmConfig.temperature === t ? colors.primary : colors.secondary, borderColor: llmConfig.temperature === t ? colors.primary : colors.border }]}>
                <Text style={[styles.chipText, { color: llmConfig.temperature === t ? colors.primaryForeground : colors.mutedForeground }]}>{t}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.paramRow}>
            <Text style={[styles.paramLabel, { color: colors.mutedForeground }]}>Max Tokens</Text>
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.maxTokens}</Text>
          </View>
          <View style={styles.chipRow}>
            {[512, 1024, 2048, 4096, 8192].map((n) => (
              <Pressable key={n} onPress={() => updateLLMConfig({ maxTokens: n })}
                style={[styles.chip, { backgroundColor: llmConfig.maxTokens === n ? colors.primary : colors.secondary, borderColor: llmConfig.maxTokens === n ? colors.primary : colors.border }]}>
                <Text style={[styles.chipText, { color: llmConfig.maxTokens === n ? colors.primaryForeground : colors.mutedForeground }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        {/* ABOUT */}
        <Section id="about" title="About" icon="info">
          {[
            ["App", "WorkshopAI Builder"],
            ["Version", "1.2.0"],
            ["Framework", "React Native + Expo"],
            ["Inference", "llama.rn (llama.cpp)"],
            ["Cloud LLMs", "Groq, OpenAI, Custom"],
            ["MCP Support", "10 presets ready"],
            ["Subagents", `${BUILTIN_SUBAGENTS.length} built-in`],
            ["Skills", `${SKILLS.length} skills`],
          ].map(([k, v]) => (
            <View key={k} style={[styles.aboutRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.aboutKey, { color: colors.mutedForeground }]}>{k}</Text>
              <Text style={[styles.aboutVal, { color: colors.foreground }]}>{v}</Text>
            </View>
          ))}
        </Section>
      </View>

      <MCPServerModal
        visible={showMCPModal}
        onClose={() => { setShowMCPModal(false); setEditingMCP(undefined); }}
        existing={editingMCP}
      />
    </ScrollView>
  );
}

const mcpStyles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: "700" },
  infoBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  infoText: { flex: 1, fontSize: 12, lineHeight: 18 },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 11, fontWeight: "500" },
  fieldInput: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13 },
  saveBtn: { padding: 14, borderRadius: 12, alignItems: "center" },
  saveBtnText: { fontSize: 15, fontWeight: "600" },
  presetsTitle: { fontSize: 14, fontWeight: "600", marginTop: 4 },
  presetItem: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 10, borderWidth: 1 },
  presetIcon: { width: 36, height: 36, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  presetName: { fontSize: 13, fontWeight: "600", marginBottom: 2 },
  presetDesc: { fontSize: 11 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  content: { padding: 16, gap: 12 },
  modeCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  modeLabel: { fontSize: 12, fontWeight: "500" },
  modeRow: { flexDirection: "row", gap: 8 },
  modeBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, justifyContent: "center" },
  modeBtnText: { fontSize: 13, fontWeight: "500" },
  statusBox: { flexDirection: "row", alignItems: "center", gap: 7, padding: 10, borderRadius: 8, borderWidth: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  statusText: { flex: 1, fontSize: 12, fontWeight: "500" },
  section: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14 },
  sectionLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "600" },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, minWidth: 18, alignItems: "center" },
  badgeText: { fontSize: 10, fontWeight: "700" },
  sectionBody: { padding: 14, gap: 12 },
  infoBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  infoText: { flex: 1, fontSize: 12, lineHeight: 18 },
  providerRow: { flexDirection: "row", gap: 6, marginBottom: 12 },
  providerBtn: { alignItems: "center", gap: 3, padding: 10, borderRadius: 10, borderWidth: 1 },
  providerLabel: { fontSize: 12, fontWeight: "600" },
  providerNote: { fontSize: 10, textAlign: "center" },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: 10, borderWidth: 1, marginBottom: 4 },
  linkBtnText: { fontSize: 13, fontWeight: "500" },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 11, fontWeight: "500" },
  fieldInput: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13 },
  eyeBtn: { position: "absolute", right: 11, top: 0, bottom: 0, justifyContent: "center" },
  agentGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  agentCard: { width: "47%", padding: 12, borderRadius: 12, borderWidth: 1, gap: 6, position: "relative" },
  agentIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  agentName: { fontSize: 13, fontWeight: "700" },
  agentDesc: { fontSize: 11, lineHeight: 15 },
  agentActiveDot: { position: "absolute", top: 10, right: 10, width: 8, height: 8, borderRadius: 4 },
  agentHint: { fontSize: 11, lineHeight: 16, textAlign: "center" },
  templateToggle: { flexDirection: "row", alignItems: "center", gap: 8, padding: 11, borderRadius: 10, borderWidth: 1 },
  templateToggleText: { flex: 1, fontSize: 13, fontWeight: "500" },
  templateGrid: { gap: 6, marginBottom: 4 },
  templateCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 11, borderRadius: 10, borderWidth: 1 },
  templateLabel: { flex: 1, fontSize: 13, fontWeight: "500" },
  resetBtn: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: 8, borderWidth: 1, alignSelf: "flex-start" },
  resetText: { fontSize: 12 },
  memoryRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 10, borderRadius: 8, borderWidth: 1 },
  memoryText: { flex: 1, fontSize: 13, lineHeight: 18 },
  mcpItem: { borderRadius: 10, borderWidth: 1, padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  mcpLeft: { flexDirection: "row", alignItems: "flex-start", gap: 10, flex: 1 },
  mcpDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  mcpName: { fontSize: 14, fontWeight: "600" },
  mcpUrl: { fontSize: 11, fontFamily: "monospace", marginTop: 2 },
  mcpDesc: { fontSize: 11, marginTop: 2 },
  mcpActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  addMcpBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  addMcpText: { fontSize: 14, fontWeight: "500" },
  paramRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  paramLabel: { fontSize: 13 },
  paramValue: { fontSize: 14, fontWeight: "600" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: "500" },
  aboutRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  aboutKey: { fontSize: 13 },
  aboutVal: { fontSize: 13, fontWeight: "500" },
});
