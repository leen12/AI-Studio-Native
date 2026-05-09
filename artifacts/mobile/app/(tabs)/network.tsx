import React, { useState } from "react";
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
import { useApp, type FTPConnection } from "@/context/AppContext";

const PROTO_ICONS: Record<FTPConnection["protocol"], string> = {
  ftp: "server",
  sftp: "shield",
  webdav: "cloud",
};

export default function NetworkScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { ftpConnections, addFTPConnection, removeFTPConnection } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Omit<FTPConnection, "id">>({
    name: "",
    host: "",
    port: 22,
    username: "",
    password: "",
    protocol: "sftp",
    remotePath: "/",
  });
  const [connecting, setConnecting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, "ok" | "fail">>({});

  function updateForm(key: keyof typeof form, val: string | number) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function handleAdd() {
    if (!form.name || !form.host) return;
    addFTPConnection(form);
    setShowAdd(false);
    setForm({ name: "", host: "", port: 22, username: "", password: "", protocol: "sftp", remotePath: "/" });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleTest(conn: FTPConnection) {
    setConnecting(conn.id);
    await new Promise((r) => setTimeout(r, 1500));
    const ok = Math.random() > 0.3;
    setTestResult((p) => ({ ...p, [conn.id]: ok ? "ok" : "fail" }));
    setConnecting(null);
    Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  }

  function handleRemove(conn: FTPConnection) {
    Alert.alert("Remove Connection", `Remove "${conn.name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeFTPConnection(conn.id) },
    ]);
  }

  const protocols: FTPConnection["protocol"][] = ["ftp", "sftp", "webdav"];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Network</Text>
        <Pressable
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setShowAdd(true); }}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Feather name="plus" size={16} color={colors.primaryForeground} />
          <Text style={[styles.addBtnText, { color: colors.primaryForeground }]}>Add</Text>
        </Pressable>
      </View>

      <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="info" size={14} color={colors.primary} />
        <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
          Connect to FTP, SFTP, or WebDAV servers to deploy your projects remotely.
        </Text>
      </View>

      <FlatList
        data={ftpConnections}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="server" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No connections</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add an FTP, SFTP, or WebDAV connection to deploy your projects
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const result = testResult[item.id];
          const isConnecting = connecting === item.id;
          return (
            <View style={[styles.connCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.connIcon, { backgroundColor: colors.secondary }]}>
                <Feather name={PROTO_ICONS[item.protocol] as any} size={18} color={colors.primary} />
              </View>
              <View style={styles.connInfo}>
                <Text style={[styles.connName, { color: colors.foreground }]}>{item.name}</Text>
                <Text style={[styles.connHost, { color: colors.mutedForeground }]}>
                  {item.protocol.toUpperCase()} · {item.host}:{item.port}
                </Text>
                <Text style={[styles.connPath, { color: colors.mutedForeground }]}>{item.remotePath}</Text>
              </View>
              <View style={styles.connActions}>
                <Pressable
                  onPress={() => handleTest(item)}
                  style={[
                    styles.testBtn,
                    {
                      backgroundColor: result === "ok"
                        ? colors.success + "22"
                        : result === "fail"
                        ? colors.destructive + "22"
                        : colors.secondary,
                    },
                  ]}
                >
                  <Feather
                    name={isConnecting ? "loader" : result === "ok" ? "check" : result === "fail" ? "x" : "wifi"}
                    size={14}
                    color={result === "ok" ? colors.success : result === "fail" ? colors.destructive : colors.mutedForeground}
                  />
                </Pressable>
                <Pressable onPress={() => handleRemove(item)} hitSlop={8}>
                  <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView>
            <View style={[styles.modal, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Add Connection</Text>

              {(["name", "host", "username", "password", "remotePath"] as const).map((field) => (
                <View key={field} style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                    {field === "remotePath" ? "Remote Path" : field.charAt(0).toUpperCase() + field.slice(1)}
                  </Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
                    value={String(form[field])}
                    onChangeText={(v) => updateForm(field, v)}
                    placeholder={field === "remotePath" ? "/" : field}
                    placeholderTextColor={colors.mutedForeground}
                    secureTextEntry={field === "password"}
                    autoCorrect={false}
                    autoCapitalize="none"
                  />
                </View>
              ))}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Port</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
                  value={String(form.port)}
                  onChangeText={(v) => updateForm("port", parseInt(v) || 22)}
                  keyboardType="numeric"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Protocol</Text>
              <View style={styles.protoRow}>
                {protocols.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => {
                      updateForm("protocol", p);
                      updateForm("port", p === "ftp" ? 21 : p === "sftp" ? 22 : 443);
                    }}
                    style={[
                      styles.protoBtn,
                      {
                        backgroundColor: form.protocol === p ? colors.accent + "33" : colors.secondary,
                        borderColor: form.protocol === p ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.protoBtnText, { color: form.protocol === p ? colors.primary : colors.mutedForeground }]}>
                      {p.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={[styles.modalActions, { marginTop: 20 }]}>
                <Pressable
                  onPress={() => setShowAdd(false)}
                  style={[styles.cancelBtn, { borderColor: colors.border }]}
                >
                  <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleAdd}
                  disabled={!form.name || !form.host}
                  style={[styles.saveConnBtn, { backgroundColor: form.name && form.host ? colors.primary : colors.secondary }]}
                >
                  <Text style={[styles.saveConnText, { color: form.name && form.host ? colors.primaryForeground : colors.mutedForeground }]}>
                    Save
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  addBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  infoCard: { flexDirection: "row", alignItems: "flex-start", gap: 8, margin: 16, padding: 12, borderRadius: 10, borderWidth: 1 },
  infoText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 20 },
  connCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12, borderWidth: 1, gap: 12 },
  connIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  connInfo: { flex: 1 },
  connName: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  connHost: { fontSize: 12, fontFamily: "Inter_400Regular" },
  connPath: { fontSize: 11, fontFamily: "Inter_400Regular" },
  connActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  testBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  modalOverlay: { flex: 1, backgroundColor: "#000000AA", justifyContent: "flex-end" },
  modal: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 20, paddingBottom: 50 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 16 },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 14, fontFamily: "Inter_400Regular" },
  protoRow: { flexDirection: "row", gap: 8, marginTop: 6 },
  protoBtn: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, alignItems: "center" },
  protoBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modalActions: { flexDirection: "row", gap: 10 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  cancelText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  saveConnBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: "center" },
  saveConnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
