import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useApp, type Message } from "@/context/AppContext";
import { useModel } from "@/context/ModelContext";
import { MessageBubble } from "@/components/MessageBubble";

const QUICK_PROMPTS = [
  "Build a simple todo app in HTML/CSS/JS",
  "Create a REST API with Express.js",
  "Generate a React Native screen",
  "Explain async/await with examples",
  "Write a Python web scraper",
];

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { messages, sendMessage, clearMessages, isLoading, llmConfig } = useApp();
  const { loadedModel, runInference, isExpoGo } = useModel();
  const [input, setInput] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const listRef = useRef<FlatList<Message>>(null);

  const bottomPad = insets.bottom + 12;

  // Status line in header
  const statusLabel = (() => {
    if (llmConfig.mode === "cloud") {
      return llmConfig.cloudApiKey
        ? `Cloud · ${llmConfig.cloudModel}`
        : "Cloud — add API key in Settings";
    }
    if (loadedModel) return `On-device · ${loadedModel.name}`;
    return "No model loaded — go to Models tab";
  })();

  const statusColor = (() => {
    if (llmConfig.mode === "cloud") return llmConfig.cloudApiKey ? colors.success : colors.warning;
    return loadedModel ? colors.success : colors.warning;
  })();

  async function handleSend() {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    setStreamingText("");
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const needsLocalInference = llmConfig.mode === "local" && loadedModel;
    await sendMessage(text, {
      onToken: needsLocalInference
        ? (token) => setStreamingText((s) => s + token)
        : undefined,
      runInference: needsLocalInference ? runInference : undefined,
      loadedModelName: loadedModel?.name,
    });
    setStreamingText("");
  }

  const reversed = [...messages].reverse();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>WorkshopAI</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: colors.mutedForeground }]} numberOfLines={1}>
              {statusLabel}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            clearMessages();
          }}
          hitSlop={12}
        >
          <Feather name="trash-2" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={listRef}
          data={reversed}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          inverted
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 12 }}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            isLoading ? (
              <View style={styles.typingRow}>
                <View style={[styles.typingBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {streamingText ? (
                    <Text style={[styles.streamingText, { color: colors.foreground }]} numberOfLines={3}>
                      {streamingText}
                    </Text>
                  ) : (
                    <>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={[styles.typingText, { color: colors.mutedForeground }]}>
                        {loadedModel && llmConfig.mode === "local" ? `${loadedModel.name} thinking...` : "Thinking..."}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            ) : null
          }
          ListFooterComponent={
            messages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={[styles.logoBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.logoText, { color: colors.primary }]}>W</Text>
                </View>
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>WorkshopAI Builder</Text>
                <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                  {loadedModel
                    ? `${loadedModel.name} is loaded and ready. Start coding!`
                    : isExpoGo
                    ? "Running in Expo Go — use Cloud LLM or build an APK for on-device models."
                    : "Download a model from the Models tab for 100% offline AI."}
                </Text>
                <View style={styles.quickGrid}>
                  {QUICK_PROMPTS.map((p) => (
                    <Pressable
                      key={p}
                      onPress={() => setInput(p)}
                      style={({ pressed }) => [
                        styles.quickBtn,
                        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
                      ]}
                    >
                      <Text style={[styles.quickText, { color: colors.foreground }]}>{p}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null
          }
        />

        <View
          style={[
            styles.inputContainer,
            { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: bottomPad },
          ]}
        >
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="Ask WorkshopAI anything..."
              placeholderTextColor={colors.mutedForeground}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={4000}
              blurOnSubmit={false}
            />
            <Pressable
              onPress={handleSend}
              disabled={!input.trim() || isLoading}
              style={({ pressed }) => [
                styles.sendBtn,
                {
                  backgroundColor: input.trim() && !isLoading ? colors.primary : colors.secondary,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Feather
                name="arrow-up"
                size={16}
                color={input.trim() && !isLoading ? colors.primaryForeground : colors.mutedForeground}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: "600", marginBottom: 2 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12 },
  typingRow: { alignItems: "flex-start", paddingHorizontal: 12, marginBottom: 8 },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: "80%",
  },
  typingText: { fontSize: 13 },
  streamingText: { fontSize: 13, lineHeight: 18, maxWidth: 260 },
  emptyContainer: { alignItems: "center", paddingHorizontal: 24, paddingTop: 60 },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 16,
  },
  logoText: { fontSize: 32, fontWeight: "700" },
  emptyTitle: { fontSize: 20, fontWeight: "700", marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 24 },
  quickGrid: { width: "100%", gap: 8 },
  quickBtn: { padding: 12, borderRadius: 10, borderWidth: 1 },
  quickText: { fontSize: 13 },
  inputContainer: { borderTopWidth: 1, paddingHorizontal: 12, paddingTop: 10 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  input: { flex: 1, fontSize: 15, maxHeight: 120, lineHeight: 20 },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
