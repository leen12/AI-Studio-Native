import React, { useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { StatusBadge } from "@/components/StatusBadge";

const CLOUD_PROVIDERS = [
  { id: "groq", label: "Groq", icon: "zap", note: "Free tier — fast inference", url: "https://console.groq.com" },
  { id: "openai", label: "OpenAI", icon: "cpu", note: "GPT-4o, GPT-4o-mini", url: "https://platform.openai.com/api-keys" },
  { id: "custom", label: "Custom", icon: "settings", note: "Any OpenAI-compatible endpoint", url: null },
] as const;

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { llmConfig, updateLLMConfig, pocketpalStatus, checkPocketpalStatus } = useApp();
  const [expanded, setExpanded] = useState<string | null>("model");
  const [showApiKey, setShowApiKey] = useState(false);

  function toggle(section: string) {
    setExpanded((p) => (p === section ? null : section));
  }

  function Section({
    id,
    title,
    icon,
    children,
  }: {
    id: string;
    title: string;
    icon: string;
    children: React.ReactNode;
  }) {
    const open = expanded === id;
    return (
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Pressable
          onPress={() => toggle(id)}
          style={[styles.sectionHeader, open && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}
        >
          <View style={styles.sectionLeft}>
            <Feather name={icon as any} size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
          </View>
          <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
        </Pressable>
        {open && <View style={styles.sectionBody}>{children}</View>}
      </View>
    );
  }

  function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
      <View style={styles.row}>
        <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <View style={styles.rowValue}>{children}</View>
      </View>
    );
  }

  function Field({
    label,
    value,
    onChange,
    placeholder,
    secure,
    multiline,
    rightEl,
  }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    secure?: boolean;
    multiline?: boolean;
    rightEl?: React.ReactNode;
  }) {
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <View>
          <TextInput
            style={[
              styles.fieldInput,
              {
                backgroundColor: colors.input,
                borderColor: colors.border,
                color: colors.foreground,
                paddingRight: rightEl ? 42 : 11,
              },
              multiline && { height: 90, textAlignVertical: "top" },
            ]}
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry={secure && !showApiKey}
            autoCorrect={false}
            autoCapitalize="none"
            multiline={multiline}
          />
          {rightEl && <View style={styles.fieldRight}>{rightEl}</View>}
        </View>
      </View>
    );
  }

  const activeProvider = CLOUD_PROVIDERS.find((p) => p.id === llmConfig.cloudProvider);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <View style={styles.content}>
        {/* Mode toggle */}
        <View style={[styles.modeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.modeLabel, { color: colors.mutedForeground }]}>LLM Mode</Text>
          <View style={styles.modeRow}>
            {(["local", "cloud"] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  updateLLMConfig({ mode: m });
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[
                  styles.modeBtn,
                  {
                    backgroundColor: llmConfig.mode === m ? colors.primary : colors.secondary,
                    borderColor: llmConfig.mode === m ? colors.primary : colors.border,
                    flex: 1,
                  },
                ]}
              >
                <Feather
                  name={m === "local" ? "cpu" : "cloud"}
                  size={14}
                  color={llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground },
                  ]}
                >
                  {m === "local" ? "Local (PocketPal)" : "Cloud LLM"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* LOCAL CONFIG */}
        {llmConfig.mode === "local" && (
          <Section id="local" title="PocketPal Settings" icon="cpu">
            <Row label="Status">
              <View style={styles.statusRow}>
                <StatusBadge status={pocketpalStatus} />
                <Pressable
                  onPress={() => {
                    checkPocketpalStatus();
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[styles.refreshBtn, { backgroundColor: colors.secondary }]}
                >
                  <Feather name="refresh-cw" size={12} color={colors.mutedForeground} />
                </Pressable>
              </View>
            </Row>

            <Field
              label="Endpoint URL"
              value={llmConfig.pocketpalEndpoint}
              onChange={(v) => updateLLMConfig({ pocketpalEndpoint: v })}
              placeholder="http://localhost:3000/v1/chat/completions"
            />
            <Field
              label="Model Name"
              value={llmConfig.pocketpalModel}
              onChange={(v) => updateLLMConfig({ pocketpalModel: v })}
              placeholder="model-name"
            />

            <View style={[styles.infoBox, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" }]}>
              <Feather name="info" size={13} color={colors.primary} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.infoBoxText, { color: colors.primary, fontWeight: "600" }]}>
                  How to enable PocketPal API
                </Text>
                <Text style={[styles.infoBoxText, { color: colors.mutedForeground }]}>
                  1. Open PocketPal on your device{"\n"}
                  2. Load your model{"\n"}
                  3. Tap the menu (⋮) → Server → Start Server{"\n"}
                  4. Make sure port is 3000{"\n"}
                  5. Come back and tap the refresh button above
                </Text>
              </View>
            </View>
          </Section>
        )}

        {/* CLOUD CONFIG */}
        {llmConfig.mode === "cloud" && (
          <Section id="cloud" title="Cloud LLM Settings" icon="cloud">
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginBottom: 8 }]}>Provider</Text>
            <View style={styles.providerGrid}>
              {CLOUD_PROVIDERS.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    updateLLMConfig({ cloudProvider: p.id });
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[
                    styles.providerBtn,
                    {
                      backgroundColor:
                        llmConfig.cloudProvider === p.id ? colors.primary + "20" : colors.secondary,
                      borderColor:
                        llmConfig.cloudProvider === p.id ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Feather
                    name={p.icon as any}
                    size={14}
                    color={llmConfig.cloudProvider === p.id ? colors.primary : colors.mutedForeground}
                  />
                  <Text
                    style={[
                      styles.providerLabel,
                      { color: llmConfig.cloudProvider === p.id ? colors.primary : colors.foreground },
                    ]}
                  >
                    {p.label}
                  </Text>
                  <Text style={[styles.providerNote, { color: colors.mutedForeground }]}>{p.note}</Text>
                </Pressable>
              ))}
            </View>

            {/* Get free API key link */}
            {activeProvider?.url && (
              <Pressable
                onPress={() => activeProvider.url && Linking.openURL(activeProvider.url)}
                style={[styles.linkBtn, { borderColor: colors.primary + "40", backgroundColor: colors.primary + "10" }]}
              >
                <Feather name="external-link" size={13} color={colors.primary} />
                <Text style={[styles.linkBtnText, { color: colors.primary }]}>
                  Get a free {activeProvider.label} API key →
                </Text>
              </Pressable>
            )}

            <Field
              label="API Key"
              value={llmConfig.cloudApiKey}
              onChange={(v) => updateLLMConfig({ cloudApiKey: v })}
              placeholder="Enter your API key"
              secure
              rightEl={
                <Pressable onPress={() => setShowApiKey((v) => !v)}>
                  <Feather name={showApiKey ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
                </Pressable>
              }
            />
            <Field
              label="Model"
              value={llmConfig.cloudModel}
              onChange={(v) => updateLLMConfig({ cloudModel: v })}
              placeholder="llama-3.3-70b-versatile"
            />
            {llmConfig.cloudProvider === "custom" && (
              <Field
                label="Endpoint URL"
                value={llmConfig.cloudEndpoint}
                onChange={(v) => updateLLMConfig({ cloudEndpoint: v })}
                placeholder="https://api.example.com/v1/chat/completions"
              />
            )}

            {llmConfig.cloudProvider === "groq" && (
              <View style={[styles.infoBox, { backgroundColor: colors.success + "15", borderColor: colors.success + "40" }]}>
                <Feather name="check-circle" size={13} color={colors.success} />
                <Text style={[styles.infoBoxText, { color: colors.mutedForeground }]}>
                  Groq offers a <Text style={{ color: colors.success, fontWeight: "600" }}>free tier</Text> with fast
                  LLaMA 3.3 70B — no credit card needed. Sign up at console.groq.com.
                </Text>
              </View>
            )}
          </Section>
        )}

        {/* SYSTEM PROMPT */}
        <Section id="prompt" title="System Prompt" icon="terminal">
          <Field
            label="System Prompt"
            value={llmConfig.systemPrompt}
            onChange={(v) => updateLLMConfig({ systemPrompt: v })}
            multiline
          />
          <Pressable
            onPress={() => {
              updateLLMConfig({
                systemPrompt: `You are WorkshopAI, an elite mobile development assistant. You help users build apps, websites, and APIs on their Android device.\n\nYour capabilities:\n- Generate production-grade code (React Native, HTML/CSS/JS, Node.js, Python)\n- Debug and fix code issues\n- Explain technical concepts clearly\n- Suggest architecture improvements\n- Help with FTP/SFTP deployments\n\nAlways format code responses with proper markdown code blocks and language identifiers.\nKeep responses concise and actionable. When generating files, clearly label each file.`,
              });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
            style={[styles.resetBtn, { borderColor: colors.border }]}
          >
            <Feather name="rotate-ccw" size={13} color={colors.mutedForeground} />
            <Text style={[styles.resetText, { color: colors.mutedForeground }]}>Reset to default</Text>
          </Pressable>
        </Section>

        {/* MODEL PARAMETERS */}
        <Section id="params" title="Model Parameters" icon="sliders">
          <Row label="Temperature">
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.temperature.toFixed(1)}</Text>
          </Row>
          <View style={styles.chipRow}>
            {[0.1, 0.3, 0.5, 0.7, 1.0, 1.3, 1.5].map((t) => (
              <Pressable
                key={t}
                onPress={() => updateLLMConfig({ temperature: t })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: llmConfig.temperature === t ? colors.primary : colors.secondary,
                    borderColor: llmConfig.temperature === t ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: llmConfig.temperature === t ? colors.primaryForeground : colors.mutedForeground },
                  ]}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>

          <Row label="Max Tokens">
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.maxTokens}</Text>
          </Row>
          <View style={styles.chipRow}>
            {[512, 1024, 2048, 4096].map((n) => (
              <Pressable
                key={n}
                onPress={() => updateLLMConfig({ maxTokens: n })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: llmConfig.maxTokens === n ? colors.primary : colors.secondary,
                    borderColor: llmConfig.maxTokens === n ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: llmConfig.maxTokens === n ? colors.primaryForeground : colors.mutedForeground },
                  ]}
                >
                  {n}
                </Text>
              </Pressable>
            ))}
          </View>
        </Section>

        {/* ABOUT */}
        <Section id="about" title="About" icon="info">
          <View style={styles.aboutList}>
            {[
              ["App", "WorkshopAI Builder"],
              ["Version", "1.0.0"],
              ["Framework", "React Native + Expo"],
              ["Storage", "Device AsyncStorage"],
              ["Local LLM", "PocketPal (OpenAI-compatible)"],
              ["Cloud LLMs", "Groq, OpenAI, Custom"],
            ].map(([k, v]) => (
              <View key={k} style={[styles.aboutRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.aboutKey, { color: colors.mutedForeground }]}>{k}</Text>
                <Text style={[styles.aboutVal, { color: colors.foreground }]}>{v}</Text>
              </View>
            ))}
          </View>
        </Section>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  content: { padding: 16, gap: 12 },
  modeCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  modeLabel: { fontSize: 12, fontWeight: "500" },
  modeRow: { flexDirection: "row", gap: 8 },
  modeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
  },
  modeBtnText: { fontSize: 13, fontWeight: "500" },
  section: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
  },
  sectionLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "600" },
  sectionBody: { padding: 14, gap: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  rowLabel: { fontSize: 13 },
  rowValue: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  refreshBtn: { padding: 6, borderRadius: 6 },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 11, fontWeight: "500" },
  fieldInput: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13 },
  fieldRight: {
    position: "absolute",
    right: 11,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoBoxText: { flex: 1, fontSize: 12, lineHeight: 18 },
  providerGrid: { flexDirection: "row", gap: 8, marginBottom: 12 },
  providerBtn: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  providerLabel: { fontSize: 13, fontWeight: "600" },
  providerNote: { fontSize: 10, textAlign: "center" },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 4,
  },
  linkBtnText: { fontSize: 13, fontWeight: "500" },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  resetText: { fontSize: 12 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: "500" },
  paramValue: { fontSize: 14, fontWeight: "600" },
  aboutList: {},
  aboutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  aboutKey: { fontSize: 13 },
  aboutVal: { fontSize: 13, fontWeight: "500" },
});
