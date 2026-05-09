import React, { useState } from "react";
import {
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
import { useModel } from "@/context/ModelContext";

const CLOUD_PROVIDERS = [
  { id: "groq", label: "Groq", icon: "zap", note: "Free tier · fast LLaMA", url: "https://console.groq.com" },
  { id: "openai", label: "OpenAI", icon: "cpu", note: "GPT-4o-mini", url: "https://platform.openai.com/api-keys" },
  { id: "custom", label: "Custom", icon: "settings", note: "Any OpenAI-compatible API", url: null },
] as const;

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { llmConfig, updateLLMConfig } = useApp();
  const { loadedModel, downloadedModels, isExpoGo } = useModel();
  const [expanded, setExpanded] = useState<string | null>("mode");
  const [showApiKey, setShowApiKey] = useState(false);

  function toggle(id: string) {
    setExpanded((p) => (p === id ? null : id));
  }

  function Section({ id, title, icon, children }: {
    id: string; title: string; icon: string; children: React.ReactNode;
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

  function Field({ label, value, onChange, placeholder, secure, multiline }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder?: string; secure?: boolean; multiline?: boolean;
  }) {
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <View>
          <TextInput
            style={[
              styles.fieldInput,
              { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
              multiline && { height: 90, textAlignVertical: "top" },
              secure && { paddingRight: 42 },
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
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <View style={styles.content}>
        {/* Mode toggle card */}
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
                    flex: 1,
                    backgroundColor: llmConfig.mode === m ? colors.primary : colors.secondary,
                    borderColor: llmConfig.mode === m ? colors.primary : colors.border,
                  },
                ]}
              >
                <Feather
                  name={m === "local" ? "cpu" : "cloud"}
                  size={14}
                  color={llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground}
                />
                <Text style={[styles.modeBtnText, { color: llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground }]}>
                  {m === "local" ? "On-Device" : "Cloud LLM"}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Status summary */}
          {llmConfig.mode === "local" && (
            <View style={[styles.statusBox, { backgroundColor: loadedModel ? colors.success + "15" : colors.warning + "15", borderColor: loadedModel ? colors.success + "40" : colors.warning + "40" }]}>
              <View style={[styles.statusDot, { backgroundColor: loadedModel ? colors.success : colors.warning }]} />
              <Text style={[styles.statusText, { color: loadedModel ? colors.success : colors.warning }]}>
                {loadedModel ? `${loadedModel.name} loaded and ready` : `No model loaded — ${downloadedModels.length > 0 ? "go to Models tab to load one" : "go to Models tab to download a model"}`}
              </Text>
            </View>
          )}
          {llmConfig.mode === "cloud" && (
            <View style={[styles.statusBox, { backgroundColor: llmConfig.cloudApiKey ? colors.success + "15" : colors.warning + "15", borderColor: llmConfig.cloudApiKey ? colors.success + "40" : colors.warning + "40" }]}>
              <View style={[styles.statusDot, { backgroundColor: llmConfig.cloudApiKey ? colors.success : colors.warning }]} />
              <Text style={[styles.statusText, { color: llmConfig.cloudApiKey ? colors.success : colors.warning }]}>
                {llmConfig.cloudApiKey ? `${llmConfig.cloudProvider} · ${llmConfig.cloudModel}` : "No API key — enter one below"}
              </Text>
            </View>
          )}
        </View>

        {/* LOCAL section - just points to Models tab */}
        {llmConfig.mode === "local" && (
          <Section id="local" title="On-Device Models" icon="cpu">
            <View style={[styles.infoBox, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
              <Feather name="info" size={13} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                Download and load models from the{" "}
                <Text style={{ color: colors.primary, fontWeight: "600" }}>Models tab</Text>
                . Once a model is loaded it will be used automatically for all chat.
                {isExpoGo ? "\n\nNote: On-device inference requires a compiled APK (eas build --platform android --profile preview)." : ""}
              </Text>
            </View>
          </Section>
        )}

        {/* CLOUD section */}
        {llmConfig.mode === "cloud" && (
          <Section id="cloud" title="Cloud LLM" icon="cloud">
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginBottom: 8 }]}>Provider</Text>
            <View style={styles.providerRow}>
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
                      flex: 1,
                      backgroundColor: llmConfig.cloudProvider === p.id ? colors.primary + "20" : colors.secondary,
                      borderColor: llmConfig.cloudProvider === p.id ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Feather name={p.icon as any} size={14} color={llmConfig.cloudProvider === p.id ? colors.primary : colors.mutedForeground} />
                  <Text style={[styles.providerLabel, { color: llmConfig.cloudProvider === p.id ? colors.primary : colors.foreground }]}>
                    {p.label}
                  </Text>
                  <Text style={[styles.providerNote, { color: colors.mutedForeground }]}>{p.note}</Text>
                </Pressable>
              ))}
            </View>

            {activeProvider?.url && (
              <Pressable
                onPress={() => activeProvider.url && Linking.openURL(activeProvider.url)}
                style={[styles.linkBtn, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}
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
              placeholder="Paste your API key here"
              secure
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
                systemPrompt: `You are WorkshopAI, an elite mobile development assistant. Help users build apps, websites, and APIs on their Android device.\n\nGenerate production-grade code (React Native, HTML/CSS/JS, Node.js, Python). Always use markdown code blocks with language identifiers. Be concise and actionable.`,
              });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
            style={[styles.resetBtn, { borderColor: colors.border }]}
          >
            <Feather name="rotate-ccw" size={13} color={colors.mutedForeground} />
            <Text style={[styles.resetText, { color: colors.mutedForeground }]}>Reset to default</Text>
          </Pressable>
        </Section>

        {/* PARAMS */}
        <Section id="params" title="Model Parameters" icon="sliders">
          <View style={styles.paramRow}>
            <Text style={[styles.paramLabel, { color: colors.mutedForeground }]}>Temperature</Text>
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.temperature.toFixed(1)}</Text>
          </View>
          <View style={styles.chipRow}>
            {[0.1, 0.3, 0.5, 0.7, 1.0, 1.3, 1.5].map((t) => (
              <Pressable
                key={t}
                onPress={() => updateLLMConfig({ temperature: t })}
                style={[styles.chip, { backgroundColor: llmConfig.temperature === t ? colors.primary : colors.secondary, borderColor: llmConfig.temperature === t ? colors.primary : colors.border }]}
              >
                <Text style={[styles.chipText, { color: llmConfig.temperature === t ? colors.primaryForeground : colors.mutedForeground }]}>{t}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.paramRow}>
            <Text style={[styles.paramLabel, { color: colors.mutedForeground }]}>Max Tokens</Text>
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.maxTokens}</Text>
          </View>
          <View style={styles.chipRow}>
            {[512, 1024, 2048, 4096].map((n) => (
              <Pressable
                key={n}
                onPress={() => updateLLMConfig({ maxTokens: n })}
                style={[styles.chip, { backgroundColor: llmConfig.maxTokens === n ? colors.primary : colors.secondary, borderColor: llmConfig.maxTokens === n ? colors.primary : colors.border }]}
              >
                <Text style={[styles.chipText, { color: llmConfig.maxTokens === n ? colors.primaryForeground : colors.mutedForeground }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        {/* ABOUT */}
        <Section id="about" title="About" icon="info">
          {[
            ["App", "WorkshopAI Builder"],
            ["Version", "1.0.0"],
            ["Framework", "React Native + Expo"],
            ["Inference", "llama.rn (llama.cpp)"],
            ["Cloud LLMs", "Groq, OpenAI, Custom"],
            ["Storage", "Device AsyncStorage"],
          ].map(([k, v]) => (
            <View key={k} style={[styles.aboutRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.aboutKey, { color: colors.mutedForeground }]}>{k}</Text>
              <Text style={[styles.aboutVal, { color: colors.foreground }]}>{v}</Text>
            </View>
          ))}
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
  modeBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, justifyContent: "center" },
  modeBtnText: { fontSize: 13, fontWeight: "500" },
  statusBox: { flexDirection: "row", alignItems: "center", gap: 7, padding: 10, borderRadius: 8, borderWidth: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  statusText: { flex: 1, fontSize: 12, fontWeight: "500" },
  section: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14 },
  sectionLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "600" },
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
  resetBtn: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: 8, borderWidth: 1, alignSelf: "flex-start" },
  resetText: { fontSize: 12 },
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
