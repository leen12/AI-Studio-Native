import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useModel, AVAILABLE_MODELS, type ModelInfo, type DownloadedModel } from "@/context/ModelContext";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function ProgressBar({ progress, color }: { progress: number; color: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export default function ModelsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    availableModels,
    downloadedModels,
    loadedModel,
    downloadState,
    isLoading,
    isExpoGo,
    downloadModel,
    cancelDownload,
    deleteModel,
    loadModel,
    unloadModel,
  } = useModel();
  const [tab, setTab] = useState<"available" | "downloaded">("available");

  function isDownloaded(model: ModelInfo): DownloadedModel | undefined {
    return downloadedModels.find((d) => d.id === model.id);
  }

  function isDownloading(model: ModelInfo): boolean {
    return downloadState?.modelId === model.id && downloadState.status === "downloading";
  }

  async function handleDownload(model: ModelInfo) {
    if (isExpoGo) {
      Alert.alert(
        "Custom Build Required",
        "Model loading uses llama.cpp which requires a compiled APK — it cannot run in Expo Go.\n\nBuild your APK with:\n  eas build --platform android --profile preview\n\nOr use Cloud LLM in the meantime (Settings tab).",
        [{ text: "OK" }]
      );
      return;
    }
    if (downloadState) {
      Alert.alert("Download in progress", "Please wait for the current download to finish.");
      return;
    }
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    downloadModel(model);
  }

  async function handleLoad(model: DownloadedModel) {
    if (isExpoGo) return;
    if (loadedModel?.id === model.id) {
      Alert.alert("Unload Model", `Unload ${model.name} from memory?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unload",
          style: "destructive",
          onPress: async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await unloadModel();
          },
        },
      ]);
      return;
    }
    Alert.alert(
      `Load ${model.name}`,
      `This will load the model into memory (~${model.sizeGB.toFixed(1)} GB). Your device needs enough free RAM.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Load",
          onPress: async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            try {
              await loadModel(model);
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (e: any) {
              Alert.alert("Load Failed", e?.message ?? "Could not load model. Try a smaller model.");
            }
          },
        },
      ]
    );
  }

  async function handleDelete(model: DownloadedModel) {
    Alert.alert("Delete Model", `Delete ${model.name}? This will free ${model.sizeGB.toFixed(1)} GB of storage.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          await deleteModel(model.id);
        },
      },
    ]);
  }

  function ModelCard({ model }: { model: ModelInfo }) {
    const downloaded = isDownloaded(model);
    const downloading = isDownloading(model);
    const loaded = loadedModel?.id === model.id;
    const hasError = downloadState?.modelId === model.id && downloadState.status === "error";

    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: loaded ? colors.primary : colors.border }]}>
        {model.recommended && (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Feather name="star" size={9} color={colors.primaryForeground} />
            <Text style={[styles.badgeText, { color: colors.primaryForeground }]}>Recommended</Text>
          </View>
        )}

        <View style={styles.cardHeader}>
          <View style={styles.cardInfo}>
            <View style={styles.cardTitleRow}>
              <Text style={[styles.cardName, { color: colors.foreground }]}>{model.name}</Text>
              <View style={[styles.pill, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.pillText, { color: colors.mutedForeground }]}>{model.quantization}</Text>
              </View>
            </View>
            <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>{model.description}</Text>
            <View style={styles.metaRow}>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{model.parameters} params</Text>
              <Text style={[styles.metaDot, { color: colors.border }]}>•</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{model.sizeGB.toFixed(1)} GB</Text>
              <Text style={[styles.metaDot, { color: colors.border }]}>•</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{model.family}</Text>
            </View>
          </View>
        </View>

        {downloading && downloadState && (
          <View style={styles.downloadProgress}>
            <ProgressBar progress={downloadState.progress} color={colors.primary} />
            <View style={styles.downloadInfo}>
              <Text style={[styles.downloadPct, { color: colors.primary }]}>
                {(downloadState.progress * 100).toFixed(1)}%
              </Text>
              <Text style={[styles.downloadBytes, { color: colors.mutedForeground }]}>
                {formatBytes(downloadState.bytesDownloaded)} / {formatBytes(downloadState.totalBytes)}
              </Text>
            </View>
            <Pressable onPress={cancelDownload} style={[styles.cancelBtn, { borderColor: colors.destructive }]}>
              <Feather name="x" size={12} color={colors.destructive} />
              <Text style={[styles.cancelText, { color: colors.destructive }]}>Cancel</Text>
            </Pressable>
          </View>
        )}

        {hasError && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "40" }]}>
            <Feather name="alert-circle" size={12} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{downloadState?.error}</Text>
          </View>
        )}

        <View style={styles.cardActions}>
          {loaded && (
            <View style={[styles.loadedBadge, { backgroundColor: colors.success + "20", borderColor: colors.success + "40" }]}>
              <View style={[styles.loadedDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.loadedText, { color: colors.success }]}>Loaded in memory</Text>
            </View>
          )}

          {downloaded && !downloading ? (
            <View style={styles.actionRow}>
              <Pressable
                onPress={() => handleLoad(downloaded)}
                disabled={isLoading}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: loaded ? colors.secondary : colors.primary,
                    borderColor: loaded ? colors.border : colors.primary,
                    flex: 1,
                  },
                ]}
              >
                {isLoading && loadedModel === null ? (
                  <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>Loading...</Text>
                ) : (
                  <>
                    <Feather
                      name={loaded ? "power" : "play"}
                      size={13}
                      color={loaded ? colors.mutedForeground : colors.primaryForeground}
                    />
                    <Text
                      style={[styles.actionBtnText, { color: loaded ? colors.mutedForeground : colors.primaryForeground }]}
                    >
                      {loaded ? "Unload" : "Load Model"}
                    </Text>
                  </>
                )}
              </Pressable>
              <Pressable
                onPress={() => handleDelete(downloaded)}
                style={[styles.deleteBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              >
                <Feather name="trash-2" size={14} color={colors.destructive} />
              </Pressable>
            </View>
          ) : !downloading ? (
            <Pressable
              onPress={() => handleDownload(model)}
              style={[styles.downloadBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
            >
              <Feather name="download" size={13} color={colors.primary} />
              <Text style={[styles.downloadBtnText, { color: colors.primary }]}>
                Download ({model.sizeGB.toFixed(1)} GB)
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>AI Models</Text>
        {loadedModel && (
          <View style={[styles.activeChip, { backgroundColor: colors.success + "20", borderColor: colors.success + "40" }]}>
            <View style={[styles.activeDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.activeText, { color: colors.success }]}>{loadedModel.name} active</Text>
          </View>
        )}
      </View>

      {isExpoGo && (
        <View style={[styles.expoBanner, { backgroundColor: colors.warning + "15", borderColor: colors.warning + "30" }]}>
          <Feather name="alert-triangle" size={14} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.expoBannerTitle, { color: colors.warning }]}>Expo Go limitation</Text>
            <Text style={[styles.expoBannerText, { color: colors.mutedForeground }]}>
              Model inference requires a compiled APK. Use{" "}
              <Text style={{ fontWeight: "600" }}>eas build --platform android --profile preview</Text>
              {" "}to build your APK, or use Cloud LLM in Settings.
            </Text>
          </View>
        </View>
      )}

      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {(["available", "downloaded"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === "available" ? "Available" : `Downloaded (${downloadedModels.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={tab === "available" ? availableModels : downloadedModels}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: insets.bottom + 30 }}
        renderItem={({ item }) => <ModelCard model={item} />}
        ListEmptyComponent={
          tab === "downloaded" ? (
            <View style={styles.emptyState}>
              <Feather name="inbox" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No models downloaded</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Switch to the Available tab to download a model to your device.
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  activeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  activeText: { fontSize: 11, fontWeight: "500" },
  expoBanner: {
    flexDirection: "row",
    gap: 10,
    margin: 14,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  expoBannerTitle: { fontSize: 13, fontWeight: "600", marginBottom: 3 },
  expoBannerText: { fontSize: 12, lineHeight: 18 },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    paddingHorizontal: 14,
  },
  tabBtn: {
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginRight: 20,
  },
  tabText: { fontSize: 14, fontWeight: "500" },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    padding: 14,
    gap: 12,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 10, fontWeight: "600" },
  cardHeader: { flexDirection: "row", gap: 12 },
  cardInfo: { flex: 1, gap: 5 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardName: { fontSize: 16, fontWeight: "600" },
  pill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  pillText: { fontSize: 10, fontWeight: "500" },
  cardDesc: { fontSize: 13, lineHeight: 18 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  meta: { fontSize: 11 },
  metaDot: { fontSize: 11 },
  downloadProgress: { gap: 6 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: "#21262D", overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 3 },
  downloadInfo: { flexDirection: "row", justifyContent: "space-between" },
  downloadPct: { fontSize: 12, fontWeight: "600" },
  downloadBytes: { fontSize: 12 },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  cancelText: { fontSize: 12 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 12 },
  cardActions: { gap: 8 },
  loadedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  loadedDot: { width: 6, height: 6, borderRadius: 3 },
  loadedText: { fontSize: 12, fontWeight: "500" },
  actionRow: { flexDirection: "row", gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionBtnText: { fontSize: 13, fontWeight: "500" },
  deleteBtn: {
    alignItems: "center",
    justifyContent: "center",
    width: 42,
    borderRadius: 10,
    borderWidth: 1,
  },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  downloadBtnText: { fontSize: 13, fontWeight: "500" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: { fontSize: 17, fontWeight: "600" },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 20, maxWidth: 260 },
});
