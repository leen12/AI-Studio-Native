import React, { useState } from "react";
import {
  Alert,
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
import { useApp } from "@/context/AppContext";
import { StatusBadge } from "@/components/StatusBadge";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { llmConfig, updateLLMConfig, pocketpalStatus, checkPocketpalStatus } = useApp();
  const [expanded, setExpanded] = useState<string | null>("model");

  function toggle(section: string) {
    setExpanded((p) => (p === section ? null : section));
  }

  function Section({ id, title, icon, children }: { id: string; title: string; icon: string; children: React.ReactNode }) {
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

  function Field({ label, value, onChange, placeholder, secure, multiline }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder?: string; secure?: boolean; multiline?: boolean;
  }) {
    return (
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <TextInput
          style={[
            styles.fieldInput,
            { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
            multiline && { height: 90, textAlignVertical: "top" },
          ]}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          secureTextEntry={secure}
          autoCorrect={false}
          autoCapitalize="none"
          multiline={multiline}
        />
      </View>
    );
  }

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
        <Section id="model" title="LLM Configuration" icon="cpu">
          <Row label="Mode">
            <View style={styles.modeRow}>
              {(["local", "cloud"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => updateLLMConfig({ mode: m })}
                  style={[
                    styles.modeBtn,
                    { backgroundColor: llmConfig.mode === m ? colors.primary : colors.secondary, borderColor: llmConfig.mode === m ? colors.primary : colors.border },
                  ]}
                >
                  <Feather name={m === "local" ? "cpu" : "cloud"} size={12} color={llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground} />
                  <Text style={[styles.modeBtnText, { color: llmConfig.mode === m ? colors.primaryForeground : colors.mutedForeground }]}>
                    {m.charAt(0).toUpperCase() + m.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Row>

          {llmConfig.mode === "local" ? (
            <>
              <Row label="PocketPal Status">
                <View style={styles.statusRow}>
                  <StatusBadge status={pocketpalStatus} />
                  <Pressable
                    onPress={() => { checkPocketpalStatus(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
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
                placeholder="http://localhost:3000/api/v1/chat"
              />
              <Field
                label="Model Name"
                value={llmConfig.pocketpalModel}
                onChange={(v) => updateLLMConfig({ pocketpalModel: v })}
                placeholder="qwen3.5-9B-Genesis.Q4_K_M"
              />
              <View style={[styles.infoBox, { backgroundColor: colors.warning + "11", borderColor: colors.warning + "44" }]}>
                <Feather name="alert-triangle" size={13} color={colors.warning} />
                <Text style={[styles.infoBoxText, { color: colors.warning }]}>
                  Open PocketPal on your device and enable the API server on port 3000 before connecting.
                </Text>
              </View>
            </>
          ) : (
            <>
              <Field
                label="API Key"
                value={llmConfig.cloudApiKey}
                onChange={(v) => updateLLMConfig({ cloudApiKey: v })}
                placeholder="Enter your API key"
                secure
              />
              <Field
                label="Model"
                value={llmConfig.cloudModel}
                onChange={(v) => updateLLMConfig({ cloudModel: v })}
                placeholder="gemini-pro"
              />
              <View style={[styles.infoBox, { backgroundColor: colors.primary + "11", borderColor: colors.primary + "44" }]}>
                <Feather name="info" size={13} color={colors.primary} />
                <Text style={[styles.infoBoxText, { color: colors.primary }]}>
                  Cloud LLM integration coming soon. Use local PocketPal for now.
                </Text>
              </View>
            </>
          )}
        </Section>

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

        <Section id="params" title="Model Parameters" icon="sliders">
          <Row label="Temperature">
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.temperature.toFixed(1)}</Text>
          </Row>
          <View style={styles.sliderRow}>
            {[0.1, 0.3, 0.5, 0.7, 1.0, 1.3, 1.5].map((t) => (
              <Pressable
                key={t}
                onPress={() => updateLLMConfig({ temperature: t })}
                style={[
                  styles.tempBtn,
                  { backgroundColor: llmConfig.temperature === t ? colors.primary : colors.secondary, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.tempBtnText, { color: llmConfig.temperature === t ? colors.primaryForeground : colors.mutedForeground }]}>
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
          <Row label="Max Tokens">
            <Text style={[styles.paramValue, { color: colors.foreground }]}>{llmConfig.maxTokens}</Text>
          </Row>
          <View style={styles.sliderRow}>
            {[512, 1024, 2048, 4096].map((n) => (
              <Pressable
                key={n}
                onPress={() => updateLLMConfig({ maxTokens: n })}
                style={[
                  styles.tempBtn,
                  { backgroundColor: llmConfig.maxTokens === n ? colors.primary : colors.secondary, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.tempBtnText, { color: llmConfig.maxTokens === n ? colors.primaryForeground : colors.mutedForeground }]}>
                  {n}
                </Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section id="about" title="About" icon="info">
          <View style={styles.aboutList}>
            {[
              ["App", "WorkshopAI Builder"],
              ["Version", "1.0.0"],
              ["Target", "Local PocketPal + Cloud LLMs"],
              ["Storage", "Device AsyncStorage"],
              ["Framework", "React Native + Expo"],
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
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  content: { padding: 16, gap: 12 },
  section: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14 },
  sectionLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sectionBody: { padding: 14, gap: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  rowLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  rowValue: { flexDirection: "row", alignItems: "center", gap: 8 },
  modeRow: { flexDirection: "row", gap: 8 },
  modeBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  modeBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  refreshBtn: { padding: 6, borderRadius: 6 },
  fieldGroup: { marginBottom: 8 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 6 },
  fieldInput: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13, fontFamily: "Inter_400Regular" },
  infoBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 10, borderRadius: 8, borderWidth: 1 },
  infoBoxText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  resetBtn: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: 8, borderWidth: 1, alignSelf: "flex-start" },
  resetText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sliderRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
  tempBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  tempBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  paramValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  aboutList: {},
  aboutRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  aboutKey: { fontSize: 13, fontFamily: "Inter_400Regular" },
  aboutVal: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
