import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useApp, type Message, type Chat, BUILTIN_SUBAGENTS } from "@/context/AppContext";
import { useModel } from "@/context/ModelContext";
import { MessageBubble } from "@/components/MessageBubble";
import { SKILLS } from "@/constants/skills";

const QUICK_PROMPTS = [
  "Build a todo app in HTML/CSS/JS",
  "Create a REST API with Express.js",
  "Generate a React Native screen",
  "Write a Python web scraper",
  "Design a PostgreSQL schema",
];

// ── Chat List Modal ──────────────────────────────────────────────────────────
function ChatListModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { chats, activeChat, createChat, switchChat, renameChat, deleteChat } = useApp();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  function startRename(chat: Chat) {
    setRenaming(chat.id);
    setRenameText(chat.name);
  }
  function confirmRename(id: string) {
    if (renameText.trim()) renameChat(id, renameText.trim());
    setRenaming(null);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[chatListStyles.container, { backgroundColor: colors.background }]}>
        <View style={[chatListStyles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
          <Text style={[chatListStyles.title, { color: colors.foreground }]}>Chats</Text>
          <View style={chatListStyles.headerBtns}>
            <Pressable
              onPress={() => { createChat(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onClose(); }}
              style={[chatListStyles.newBtn, { backgroundColor: colors.primary }]}
            >
              <Feather name="plus" size={14} color={colors.primaryForeground} />
              <Text style={[chatListStyles.newBtnText, { color: colors.primaryForeground }]}>New Chat</Text>
            </Pressable>
            <Pressable onPress={onClose} hitSlop={10}>
              <Feather name="x" size={20} color={colors.mutedForeground} />
            </Pressable>
          </View>
        </View>
        <FlatList
          data={chats}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: 14, gap: 8 }}
          renderItem={({ item }) => (
            <View style={[chatListStyles.chatItem, {
              backgroundColor: item.id === activeChat?.id ? colors.primary + "15" : colors.card,
              borderColor: item.id === activeChat?.id ? colors.primary + "40" : colors.border,
            }]}>
              {renaming === item.id ? (
                <View style={chatListStyles.renameRow}>
                  <TextInput
                    style={[chatListStyles.renameInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                    value={renameText}
                    onChangeText={setRenameText}
                    autoFocus
                    onSubmitEditing={() => confirmRename(item.id)}
                  />
                  <Pressable onPress={() => confirmRename(item.id)} hitSlop={8}>
                    <Feather name="check" size={16} color={colors.success} />
                  </Pressable>
                  <Pressable onPress={() => setRenaming(null)} hitSlop={8}>
                    <Feather name="x" size={16} color={colors.mutedForeground} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  style={chatListStyles.chatMain}
                  onPress={() => { switchChat(item.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onClose(); }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[chatListStyles.chatName, { color: colors.foreground }]} numberOfLines={1}>{item.name}</Text>
                    <Text style={[chatListStyles.chatMeta, { color: colors.mutedForeground }]}>{item.messages.length} messages</Text>
                  </View>
                  <View style={chatListStyles.chatActions}>
                    <Pressable onPress={() => startRename(item)} hitSlop={8}>
                      <Feather name="edit-2" size={14} color={colors.mutedForeground} />
                    </Pressable>
                    <Pressable
                      onPress={() => Alert.alert("Delete Chat", `Delete "${item.name}"?`, [
                        { text: "Cancel", style: "cancel" },
                        { text: "Delete", style: "destructive", onPress: () => { deleteChat(item.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); if (item.id === activeChat?.id) onClose(); } },
                      ])}
                      hitSlop={8}
                    >
                      <Feather name="trash-2" size={14} color={colors.destructive} />
                    </Pressable>
                  </View>
                </Pressable>
              )}
            </View>
          )}
        />
      </View>
    </Modal>
  );
}

// ── Memory Modal ─────────────────────────────────────────────────────────────
function MemoryModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { memories, addMemory, removeMemory, clearMemories } = useApp();
  const [newMemory, setNewMemory] = useState("");

  function handleAdd() {
    if (!newMemory.trim()) return;
    addMemory(newMemory.trim());
    setNewMemory("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[memoryStyles.container, { backgroundColor: colors.background }]}>
        <View style={[memoryStyles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
          <View>
            <Text style={[memoryStyles.title, { color: colors.foreground }]}>Memory</Text>
            <Text style={[memoryStyles.subtitle, { color: colors.mutedForeground }]}>Facts injected into every conversation</Text>
          </View>
          <View style={memoryStyles.headerBtns}>
            {memories.length > 0 && (
              <Pressable
                onPress={() => Alert.alert("Clear All", "Delete all memories?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Clear All", style: "destructive", onPress: clearMemories },
                ])}
                hitSlop={8}
              >
                <Feather name="trash-2" size={16} color={colors.destructive} />
              </Pressable>
            )}
            <Pressable onPress={onClose} hitSlop={10}>
              <Feather name="x" size={20} color={colors.mutedForeground} />
            </Pressable>
          </View>
        </View>
        <View style={[memoryStyles.addRow, { borderBottomColor: colors.border }]}>
          <TextInput
            style={[memoryStyles.addInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            value={newMemory}
            onChangeText={setNewMemory}
            placeholder="e.g. I prefer TypeScript over JavaScript"
            placeholderTextColor={colors.mutedForeground}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
          <Pressable
            onPress={handleAdd}
            disabled={!newMemory.trim()}
            style={[memoryStyles.addBtn, { backgroundColor: newMemory.trim() ? colors.primary : colors.secondary }]}
          >
            <Feather name="plus" size={16} color={newMemory.trim() ? colors.primaryForeground : colors.mutedForeground} />
          </Pressable>
        </View>
        <FlatList
          data={memories}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 14, gap: 8 }}
          renderItem={({ item }) => (
            <View style={[memoryStyles.memoryItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="bookmark" size={13} color={colors.primary} style={{ marginTop: 1 }} />
              <Text style={[memoryStyles.memoryText, { color: colors.foreground }]} numberOfLines={3}>{item.text}</Text>
              <Pressable onPress={() => removeMemory(item.id)} hitSlop={8}>
                <Feather name="x" size={15} color={colors.mutedForeground} />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={memoryStyles.empty}>
              <Feather name="bookmark" size={32} color={colors.mutedForeground} />
              <Text style={[memoryStyles.emptyTitle, { color: colors.foreground }]}>No memories yet</Text>
              <Text style={[memoryStyles.emptyText, { color: colors.mutedForeground }]}>
                Add facts the AI should always know.{"\n\n"}
                Examples:{"\n"}• "I prefer React Native over Flutter"{"\n"}• "My backend is Node.js + PostgreSQL"{"\n"}• "I'm building an e-commerce app"
              </Text>
            </View>
          }
        />
      </View>
    </Modal>
  );
}

// ── Subagent Picker Modal ─────────────────────────────────────────────────────
function SubagentModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeSubagentId, setActiveSubagentId } = useApp();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[agentStyles.container, { backgroundColor: colors.background }]}>
        <View style={[agentStyles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
          <View>
            <Text style={[agentStyles.title, { color: colors.foreground }]}>Subagents</Text>
            <Text style={[agentStyles.subtitle, { color: colors.mutedForeground }]}>
              Specialist AI personas with different skills
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10}>
            <Feather name="x" size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
          {BUILTIN_SUBAGENTS.map((agent) => {
            const isActive = activeSubagentId === agent.id || (!activeSubagentId && agent.id === "workshopai");
            return (
              <Pressable
                key={agent.id}
                onPress={() => {
                  setActiveSubagentId(agent.id === "workshopai" ? null : agent.id);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onClose();
                }}
                style={[agentStyles.agentCard, {
                  backgroundColor: isActive ? agent.color + "12" : colors.card,
                  borderColor: isActive ? agent.color + "60" : colors.border,
                }]}
              >
                <View style={[agentStyles.agentIcon, { backgroundColor: agent.color + "20" }]}>
                  <Feather name={agent.icon as any} size={18} color={agent.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={agentStyles.agentNameRow}>
                    <Text style={[agentStyles.agentName, { color: isActive ? agent.color : colors.foreground }]}>
                      {agent.name}
                    </Text>
                    {isActive && (
                      <View style={[agentStyles.activeBadge, { backgroundColor: agent.color + "20" }]}>
                        <Text style={[agentStyles.activeBadgeText, { color: agent.color }]}>Active</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[agentStyles.agentDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {agent.description}
                  </Text>
                  <View style={agentStyles.agentSkillRow}>
                    {agent.skills.slice(0, 4).map((sid) => {
                      const skill = SKILLS.find((s) => s.id === sid);
                      if (!skill) return null;
                      return (
                        <View key={sid} style={[agentStyles.skillTag, { backgroundColor: skill.color + "18", borderColor: skill.color + "40" }]}>
                          <Text style={[agentStyles.skillTagText, { color: skill.color }]}>{skill.label}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ── Main Chat Screen ─────────────────────────────────────────────────────────
export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    messages, sendMessage, clearMessages, isLoading,
    llmConfig, activeChat, createChat, memories,
    activeSubagentId, setActiveSubagentId,
  } = useApp();
  const { loadedModel, runInference, isExpoGo } = useModel();

  const [input, setInput] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [showChatList, setShowChatList] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [showAgents, setShowAgents] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  const bottomPad = insets.bottom + 12;

  const activeAgent = BUILTIN_SUBAGENTS.find(
    (a) => a.id === (activeSubagentId ?? "workshopai")
  ) ?? BUILTIN_SUBAGENTS[0];

  const visibleSkills = activeAgent.skills.length > 0
    ? SKILLS.filter((s) => activeAgent.skills.includes(s.id))
    : SKILLS;

  const activeSkill = visibleSkills.find((s) => s.id === selectedSkillId) ?? null;

  const statusLabel = (() => {
    if (llmConfig.mode === "cloud") return llmConfig.cloudApiKey ? `Cloud · ${llmConfig.cloudModel}` : "Cloud — add API key in Settings";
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

    const skill = visibleSkills.find((s) => s.id === selectedSkillId);
    const needsLocalInference = llmConfig.mode === "local" && loadedModel;

    await sendMessage(text, {
      onToken: needsLocalInference ? (token) => setStreamingText((s) => s + token) : undefined,
      runInference: needsLocalInference ? runInference : undefined,
      loadedModelName: loadedModel?.name,
      skillInstruction: skill?.instruction,
    });
    setStreamingText("");
    setSelectedSkillId(null);
  }

  const reversed = [...messages].reverse();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 12 }]}>
        <Pressable style={styles.chatTitleBtn} onPress={() => setShowChatList(true)}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {activeChat?.name ?? "WorkshopAI"}
          </Text>
          <Feather name="chevron-down" size={14} color={colors.mutedForeground} />
        </Pressable>

        <View style={styles.headerActions}>
          {/* Memory */}
          <Pressable
            onPress={() => setShowMemory(true)}
            style={[styles.headerBtn, memories.length > 0 && { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}
            hitSlop={8}
          >
            <Feather name="bookmark" size={16} color={memories.length > 0 ? colors.primary : colors.mutedForeground} />
            {memories.length > 0 && (
              <View style={[styles.memoryBadge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.memoryBadgeText, { color: colors.primaryForeground }]}>{memories.length}</Text>
              </View>
            )}
          </Pressable>
          {/* New chat */}
          <Pressable onPress={() => { createChat(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} hitSlop={8}>
            <Feather name="plus-square" size={18} color={colors.mutedForeground} />
          </Pressable>
          {/* Clear */}
          <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); clearMessages(); }} hitSlop={12}>
            <Feather name="trash-2" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </View>

      {/* Status bar */}
      <View style={[styles.statusBar, { borderBottomColor: colors.border }]}>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { color: colors.mutedForeground }]} numberOfLines={1}>{statusLabel}</Text>
      </View>

      {/* Agent switcher bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.agentBar, { borderBottomColor: colors.border }]}
        contentContainerStyle={{ paddingHorizontal: 12, gap: 6, alignItems: "center" }}
      >
        {BUILTIN_SUBAGENTS.map((agent) => {
          const isActive = agent.id === (activeSubagentId ?? "workshopai");
          return (
            <Pressable
              key={agent.id}
              onPress={() => {
                setActiveSubagentId(agent.id === "workshopai" ? null : agent.id);
                setSelectedSkillId(null);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[styles.agentChip, {
                backgroundColor: isActive ? agent.color + "20" : colors.secondary,
                borderColor: isActive ? agent.color + "70" : colors.border,
              }]}
            >
              <Feather name={agent.icon as any} size={11} color={isActive ? agent.color : colors.mutedForeground} />
              <Text style={[styles.agentChipText, { color: isActive ? agent.color : colors.mutedForeground, fontWeight: isActive ? "600" : "400" }]}>
                {agent.name}
              </Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => setShowAgents(true)} style={[styles.agentChip, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <Feather name="info" size={11} color={colors.mutedForeground} />
          <Text style={[styles.agentChipText, { color: colors.mutedForeground }]}>All Agents</Text>
        </Pressable>
      </ScrollView>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
        {/* Message list */}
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
                    <Text style={[styles.streamingText, { color: colors.foreground }]} numberOfLines={4}>{streamingText}</Text>
                  ) : (
                    <>
                      <ActivityIndicator size="small" color={activeAgent.color} />
                      <Text style={[styles.typingText, { color: colors.mutedForeground }]}>
                        {activeAgent.name} thinking…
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
                <View style={[styles.logoBox, { backgroundColor: activeAgent.color + "15", borderColor: activeAgent.color + "40" }]}>
                  <Feather name={activeAgent.icon as any} size={28} color={activeAgent.color} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{activeAgent.name}</Text>
                <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>{activeAgent.description}</Text>
                <View style={styles.quickGrid}>
                  {QUICK_PROMPTS.map((p) => (
                    <Pressable
                      key={p}
                      onPress={() => setInput(p)}
                      style={({ pressed }) => [styles.quickBtn, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                    >
                      <Text style={[styles.quickText, { color: colors.foreground }]}>{p}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null
          }
        />

        {/* Skill chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.skillBar, { borderTopColor: colors.border }]}
          contentContainerStyle={{ paddingHorizontal: 12, gap: 6 }}
        >
          {visibleSkills.map((skill) => {
            const active = selectedSkillId === skill.id;
            return (
              <Pressable
                key={skill.id}
                onPress={() => { setSelectedSkillId(active ? null : skill.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                style={[styles.skillChip, { backgroundColor: active ? skill.color + "25" : colors.secondary, borderColor: active ? skill.color : colors.border }]}
              >
                <Feather name={skill.icon as any} size={12} color={active ? skill.color : colors.mutedForeground} />
                <Text style={[styles.skillChipText, { color: active ? skill.color : colors.mutedForeground }]}>{skill.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Active skill banner */}
        {activeSkill && (
          <View style={[styles.skillBanner, { backgroundColor: activeSkill.color + "15", borderColor: activeSkill.color + "30" }]}>
            <Feather name={activeSkill.icon as any} size={12} color={activeSkill.color} />
            <Text style={[styles.skillBannerText, { color: activeSkill.color }]} numberOfLines={1}>
              {activeSkill.label} mode active
            </Text>
            <Pressable onPress={() => setSelectedSkillId(null)} hitSlop={8}>
              <Feather name="x" size={13} color={activeSkill.color} />
            </Pressable>
          </View>
        )}

        {/* Input */}
        <View style={[styles.inputContainer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: bottomPad }]}>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: activeSkill ? activeSkill.color + "60" : colors.border }]}>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder={`Ask ${activeAgent.name} anything…`}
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
              style={({ pressed }) => [styles.sendBtn, {
                backgroundColor: input.trim() && !isLoading ? activeAgent.color : colors.secondary,
                opacity: pressed ? 0.8 : 1,
              }]}
            >
              <Feather name="arrow-up" size={16} color={input.trim() && !isLoading ? "#fff" : colors.mutedForeground} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ChatListModal visible={showChatList} onClose={() => setShowChatList(false)} />
      <MemoryModal visible={showMemory} onClose={() => setShowMemory(false)} />
      <SubagentModal visible={showAgents} onClose={() => setShowAgents(false)} />
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const chatListStyles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: "700" },
  headerBtns: { flexDirection: "row", alignItems: "center", gap: 12 },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  newBtnText: { fontSize: 13, fontWeight: "600" },
  chatItem: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  chatMain: { flexDirection: "row", alignItems: "center", padding: 14, gap: 10 },
  chatName: { fontSize: 15, fontWeight: "500", marginBottom: 2 },
  chatMeta: { fontSize: 12 },
  chatActions: { flexDirection: "row", gap: 12 },
  renameRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10 },
  renameInput: { flex: 1, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, fontSize: 14 },
});

const memoryStyles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 12, marginTop: 2 },
  headerBtns: { flexDirection: "row", alignItems: "center", gap: 16 },
  addRow: { flexDirection: "row", gap: 8, padding: 14, borderBottomWidth: 1 },
  addInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  addBtn: { width: 42, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  memoryItem: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1 },
  memoryText: { flex: 1, fontSize: 14, lineHeight: 20 },
  empty: { paddingTop: 40, paddingHorizontal: 24, alignItems: "center", gap: 12 },
  emptyTitle: { fontSize: 17, fontWeight: "600" },
  emptyText: { fontSize: 13, lineHeight: 20, textAlign: "center" },
});

const agentStyles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 12, marginTop: 2 },
  agentCard: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  agentIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  agentNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 },
  agentName: { fontSize: 15, fontWeight: "700" },
  activeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  activeBadgeText: { fontSize: 10, fontWeight: "700" },
  agentDesc: { fontSize: 12, lineHeight: 17, marginBottom: 8 },
  agentSkillRow: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  skillTag: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  skillTagText: { fontSize: 10, fontWeight: "600" },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1 },
  chatTitleBtn: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1, marginRight: 10 },
  headerTitle: { fontSize: 16, fontWeight: "600" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 14 },
  headerBtn: { borderRadius: 8, borderWidth: 1, borderColor: "transparent", padding: 4, position: "relative" },
  memoryBadge: { position: "absolute", top: -3, right: -3, width: 15, height: 15, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  memoryBadgeText: { fontSize: 9, fontWeight: "700" },
  statusBar: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 5, borderBottomWidth: StyleSheet.hairlineWidth },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, flex: 1 },
  agentBar: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 7, flexShrink: 0, maxHeight: 42 },
  agentChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  agentChipText: { fontSize: 12 },
  typingRow: { alignItems: "flex-start", paddingHorizontal: 12, marginBottom: 8 },
  typingBubble: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, maxWidth: "80%" },
  typingText: { fontSize: 13 },
  streamingText: { fontSize: 13, lineHeight: 18, maxWidth: 260 },
  emptyContainer: { alignItems: "center", paddingHorizontal: 24, paddingTop: 40 },
  logoBox: { width: 64, height: 64, borderRadius: 16, alignItems: "center", justifyContent: "center", borderWidth: 1, marginBottom: 14 },
  emptyTitle: { fontSize: 20, fontWeight: "700", marginBottom: 6 },
  emptySubtitle: { fontSize: 13, textAlign: "center", lineHeight: 19, marginBottom: 22 },
  quickGrid: { width: "100%", gap: 8 },
  quickBtn: { padding: 12, borderRadius: 10, borderWidth: 1 },
  quickText: { fontSize: 13 },
  skillBar: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 8, flexShrink: 0 },
  skillChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  skillChipText: { fontSize: 12, fontWeight: "500" },
  skillBanner: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderTopWidth: 1 },
  skillBannerText: { flex: 1, fontSize: 12, fontWeight: "500" },
  inputContainer: { borderTopWidth: 1, paddingHorizontal: 12, paddingTop: 10 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  input: { flex: 1, fontSize: 15, maxHeight: 120, lineHeight: 20 },
  sendBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", flexShrink: 0 },
});
