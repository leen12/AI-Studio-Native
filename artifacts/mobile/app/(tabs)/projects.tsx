import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useApp, type Project } from "@/context/AppContext";

const TYPE_ICONS: Record<Project["type"], string> = {
  web: "globe",
  mobile: "smartphone",
  api: "zap",
  static: "layout",
};

const TYPE_COLORS: Record<Project["type"], string> = {
  web: "#58A6FF",
  mobile: "#3FB950",
  api: "#D29922",
  static: "#BC8CFF",
};

const PROJECT_TYPES: { label: string; value: Project["type"]; desc: string }[] = [
  { label: "Web App", value: "web", desc: "HTML, CSS & JavaScript" },
  { label: "Mobile App", value: "mobile", desc: "React Native template" },
  { label: "API Server", value: "api", desc: "Express.js REST API" },
  { label: "Static Site", value: "static", desc: "Simple HTML page" },
];

export default function ProjectsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { projects, createProject, deleteProject, setActiveProject, setActiveFile } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<Project["type"]>("web");

  function handleCreate() {
    if (!newName.trim()) return;
    const p = createProject(newName.trim(), newType);
    setNewName("");
    setShowCreate(false);
    setActiveProject(p);
    setActiveFile(p.files[0] ?? null);
    router.push("/(tabs)/editor");
  }

  function handleOpen(p: Project) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveProject(p);
    setActiveFile(p.files[0] ?? null);
    router.push("/(tabs)/editor");
  }

  function handleDelete(p: Project) {
    Alert.alert("Delete Project", `Delete "${p.name}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          deleteProject(p.id);
        },
      },
    ]);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Projects</Text>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setShowCreate(true);
          }}
          style={[styles.newBtn, { backgroundColor: colors.primary }]}
        >
          <Feather name="plus" size={16} color={colors.primaryForeground} />
          <Text style={[styles.newBtnText, { color: colors.primaryForeground }]}>New</Text>
        </Pressable>
      </View>

      <FlatList
        data={projects}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="folder" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No projects yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Create your first project to start building
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => handleOpen(item)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: TYPE_COLORS[item.type] + "22" }]}>
              <Feather name={TYPE_ICONS[item.type] as any} size={20} color={TYPE_COLORS[item.type]} />
            </View>
            <View style={styles.cardInfo}>
              <Text style={[styles.cardName, { color: colors.foreground }]} numberOfLines={1}>{item.name}</Text>
              <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
                {item.files.length} file{item.files.length !== 1 ? "s" : ""} · {item.type} ·{" "}
                {new Date(item.updatedAt).toLocaleDateString()}
              </Text>
            </View>
            <Pressable onPress={() => handleDelete(item)} hitSlop={12}>
              <Feather name="trash-2" size={16} color={colors.mutedForeground} />
            </Pressable>
          </Pressable>
        )}
      />

      <Modal visible={showCreate} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Project</Text>

            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
              placeholder="Project name"
              placeholderTextColor={colors.mutedForeground}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              returnKeyType="done"
            />

            <Text style={[styles.typeLabel, { color: colors.mutedForeground }]}>Template</Text>
            <View style={styles.typeGrid}>
              {PROJECT_TYPES.map((t) => (
                <Pressable
                  key={t.value}
                  onPress={() => setNewType(t.value)}
                  style={[
                    styles.typeCard,
                    {
                      backgroundColor: newType === t.value ? colors.accent + "33" : colors.secondary,
                      borderColor: newType === t.value ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Feather name={TYPE_ICONS[t.value] as any} size={18} color={TYPE_COLORS[t.value]} />
                  <Text style={[styles.typeCardLabel, { color: colors.foreground }]}>{t.label}</Text>
                  <Text style={[styles.typeCardDesc, { color: colors.mutedForeground }]}>{t.desc}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => { setShowCreate(false); setNewName(""); }}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleCreate}
                disabled={!newName.trim()}
                style={[styles.createBtn, { backgroundColor: newName.trim() ? colors.primary : colors.secondary }]}
              >
                <Text style={[styles.createText, { color: newName.trim() ? colors.primaryForeground : colors.mutedForeground }]}>
                  Create
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  newBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  card: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12, borderWidth: 1, gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  cardMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "#000000AA", justifyContent: "flex-end" },
  modal: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 16 },
  modalInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 16 },
  typeLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 10 },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  typeCard: { width: "47%", padding: 12, borderRadius: 10, borderWidth: 1, gap: 4 },
  typeCardLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  typeCardDesc: { fontSize: 11, fontFamily: "Inter_400Regular" },
  modalActions: { flexDirection: "row", gap: 10 },
  cancelBtn: { flex: 1, padding: 13, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  cancelText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  createBtn: { flex: 1, padding: 13, borderRadius: 10, alignItems: "center" },
  createText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
