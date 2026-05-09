import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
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
import { useApp, type ProjectFile } from "@/context/AppContext";

const LANG_COLORS: Record<string, string> = {
  html: "#E34C26",
  css: "#264DE4",
  javascript: "#F7DF1E",
  typescript: "#3178C6",
  python: "#3572A5",
  json: "#292929",
  markdown: "#083FA1",
  default: "#58A6FF",
};

export default function EditorScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeProject, activeFile, setActiveFile, createFile, updateFile, deleteFile, updateProject } = useApp();
  const [content, setContent] = useState("");
  const [dirty, setDirty] = useState(false);
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (activeFile) setContent(activeFile.content);
    setDirty(false);
  }, [activeFile?.id]);

  function handleChange(text: string) {
    setContent(text);
    setDirty(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (activeProject && activeFile) {
        updateFile(activeProject.id, { ...activeFile, content: text });
        setDirty(false);
      }
    }, 800);
  }

  function handleSaveNow() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (activeProject && activeFile) {
      updateFile(activeProject.id, { ...activeFile, content });
      setDirty(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  function handleSelectFile(f: ProjectFile) {
    if (dirty && activeProject && activeFile) {
      updateFile(activeProject.id, { ...activeFile, content });
    }
    setActiveFile(f);
    setContent(f.content);
    setDirty(false);
  }

  function handleCreateFile() {
    if (!newFileName.trim() || !activeProject) return;
    const ext = newFileName.split(".").pop() ?? "txt";
    const f = createFile(activeProject.id, newFileName.trim(), ext);
    setShowNewFile(false);
    setNewFileName("");
    setActiveFile(f);
    setContent("");
    setDirty(false);
  }

  function handleDeleteFile(f: ProjectFile) {
    if (!activeProject) return;
    Alert.alert("Delete File", `Delete "${f.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteFile(activeProject.id, f.id),
      },
    ]);
  }

  if (!activeProject) {
    return (
      <View style={[styles.noProject, { backgroundColor: colors.background }]}>
        <View style={[styles.noProjectInner, { paddingTop: insets.top + 20 }]}>
          <Feather name="folder" size={48} color={colors.mutedForeground} />
          <Text style={[styles.noProjectTitle, { color: colors.foreground }]}>No Project Open</Text>
          <Text style={[styles.noProjectText, { color: colors.mutedForeground }]}>
            Go to Projects tab to create or open a project
          </Text>
        </View>
      </View>
    );
  }

  const langColor = LANG_COLORS[activeFile?.language ?? "default"] ?? LANG_COLORS.default;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.projectName, { color: colors.primary }]} numberOfLines={1}>
            {activeProject.name}
          </Text>
          {activeFile && (
            <View style={styles.fileTag}>
              <View style={[styles.langDot, { backgroundColor: langColor }]} />
              <Text style={[styles.fileName, { color: colors.foreground }]}>{activeFile.name}</Text>
              {dirty && <View style={[styles.dirtyDot, { backgroundColor: colors.warning }]} />}
            </View>
          )}
        </View>
        <View style={styles.headerActions}>
          {dirty && (
            <Pressable onPress={handleSaveNow} style={[styles.saveBtn, { backgroundColor: colors.success + "22" }]}>
              <Feather name="save" size={14} color={colors.success} />
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.body}>
        <View style={[styles.sidebar, { backgroundColor: colors.card, borderRightColor: colors.border }]}>
          <View style={[styles.sidebarHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sidebarTitle, { color: colors.mutedForeground }]}>FILES</Text>
            <Pressable onPress={() => setShowNewFile(true)} hitSlop={8}>
              <Feather name="plus" size={14} color={colors.mutedForeground} />
            </Pressable>
          </View>
          <FlatList
            data={activeProject.files}
            keyExtractor={(f) => f.id}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelectFile(item)}
                onLongPress={() => handleDeleteFile(item)}
                style={[
                  styles.fileItem,
                  activeFile?.id === item.id && { backgroundColor: colors.secondary },
                ]}
              >
                <View
                  style={[
                    styles.fileLangDot,
                    { backgroundColor: LANG_COLORS[item.language] ?? LANG_COLORS.default },
                  ]}
                />
                <Text
                  style={[
                    styles.fileItemName,
                    { color: activeFile?.id === item.id ? colors.foreground : colors.mutedForeground },
                  ]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
        </View>

        <View style={{ flex: 1 }}>
          {activeFile ? (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              <TextInput
                style={[styles.editor, { color: colors.foreground, backgroundColor: colors.background }]}
                value={content}
                onChangeText={handleChange}
                multiline
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
                textAlignVertical="top"
                scrollEnabled={false}
              />
            </ScrollView>
          ) : (
            <View style={[styles.noFile, { backgroundColor: colors.background }]}>
              <Feather name="file-text" size={36} color={colors.mutedForeground} />
              <Text style={[styles.noFileText, { color: colors.mutedForeground }]}>Select a file</Text>
            </View>
          )}
        </View>
      </View>

      <Modal visible={showNewFile} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New File</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
              placeholder="filename.ext (e.g. index.html)"
              placeholderTextColor={colors.mutedForeground}
              value={newFileName}
              onChangeText={setNewFileName}
              autoFocus
              autoCorrect={false}
              autoCapitalize="none"
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => { setShowNewFile(false); setNewFileName(""); }}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateFile}
                style={[styles.createBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.createText, { color: colors.primaryForeground }]}>Create</Text>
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
  noProject: { flex: 1 },
  noProjectInner: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  noProjectTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  noProjectText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 32 },
  header: { paddingHorizontal: 14, paddingBottom: 10, borderBottomWidth: 1 },
  headerLeft: { flex: 1 },
  headerActions: { flexDirection: "row", gap: 8 },
  fileTag: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  projectName: { fontSize: 12, fontFamily: "Inter_500Medium" },
  fileName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  langDot: { width: 8, height: 8, borderRadius: 4 },
  dirtyDot: { width: 6, height: 6, borderRadius: 3 },
  saveBtn: { padding: 6, borderRadius: 8 },
  body: { flex: 1, flexDirection: "row" },
  sidebar: { width: 140, borderRightWidth: 1 },
  sidebarHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 10, borderBottomWidth: 1 },
  sidebarTitle: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  fileItem: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 10 },
  fileLangDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  fileItemName: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  editor: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20, padding: 12, minHeight: 400 },
  noFile: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  noFileText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  modalOverlay: { flex: 1, backgroundColor: "#000000AA", alignItems: "center", justifyContent: "center", padding: 24 },
  modal: { width: "100%", borderRadius: 16, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 14 },
  modalInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 16 },
  modalActions: { flexDirection: "row", gap: 10 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  cancelText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  createBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: "center" },
  createText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
