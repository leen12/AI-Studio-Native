import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import {
  useModel,
  AVAILABLE_MODELS,
  type ModelInfo,
  type DownloadedModel,
} from "@/context/ModelContext";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function ProgressBar({ progress, color }: { progress: number; color: string }) {
  return (
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: color },
        ]}
      />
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
    importState,
    isLoading,
    isExpoGo,
    downloadModel,
    cancelDownload,
    importFromDevice,
    deleteModel,
    loadModel,
    unloadModel,
  } = useModel();
  const [tab, setTab] = useState<"available" | "downloaded">("downloaded");

  function isDownloaded(model: ModelInfo): DownloadedModel | undefined {
    return downloadedModels.find((d) => d.id === model.id);
  }

  function isDownloading(model: ModelInfo): boolean {
    return downloadState?.modelId === model.id && downloadState.status === "downloading";
  }

  async function handleImport() {
    if (isExpoGo) {
      Alert.alert(
        "Custom Build Required",
        "Model loading uses llama.cpp which requires a compiled APK.\n\nBuild with:\n  eas build --platform android --profile preview",
        [{ text: "OK" }]
      );
      return;
    }
    await importFromDevice();
  }

  async function handleDownload(model: ModelInfo) {
    if (isExpoGo) {
      Alert.alert(
        "Custom Build Required",
        "Model inference requires a compiled APK — it cannot run in Expo Go.\n\nBuild your APK with:\n  eas build --platform android --profile preview",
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
      `Load this model into memory (~${model.sizeGB.toFixed(1)} GB RAM needed)?`,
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
    const label = model.source === "device" ? "Remove from WorkshopAI" : "Delete model file";
    const detail =
      model.source === "device"
        ? `Remove "${model.name}" from WorkshopAI? The original file on your device won't be deleted.`
        : `Delete ${model.name}? This frees ${model.sizeGB.toFixed(1)} GB of storage.`;
    Alert.alert(label, detail, [
      { text: "Cancel", style: "cancel" },
      {
        text: model.source === "device" ? "Remove" : "Delete",
        style: "destructive",
        onPress: async () => {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          await deleteModel(model.id);
        },
      },
    ]);
  }

  function ImportBanner() {
    if (!importState) return null;

    if (importState.status === "error") {
      return (
        <View style={[styles.importBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "40" }]}>
          <Feather name="alert-circle" size={15} color={colors.destructive} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.importBannerTitle, { color: colors.destructive }]}>Import failed</Text>
            <Text style={[styles.importBannerText, { color: colors.mutedForeground }]}>{importState.error}</Text>
          </View>
          <Pressable onPress={() => {}} hitSlop={10}>
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      );
    }

    return (
      <View style={[styles.importBanner, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}>
        <Feather name="loader" size={15} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.importBannerTitle, { color: colors.primary }]}>
            {importState.status === "picking" ? "Opening file picker…" : `Copying ${importState.filename ?? "model"}…`}
          </Text>
          <Text style={[styles.importBannerText, { color: colors.mutedForeground }]}>
            {importState.status === "copying"
              ? "Copying to app storage so it can be loaded. This may take a moment for large files."
              : "Navigate to your GGUF file — try Downloads or the PocketPal folder."}
          </Text>
        </View>
      </View>
    );
  }

  function ModelCard({ model }: { model: ModelInfo }) {
    const downloaded = isDownloaded(model);
    const downloading = isDownloading(model);
    const loaded = loadedModel?.id === model.id;
    const hasError = downloadState?.modelId === model.id && downloadState.status === "error";

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: loaded ? colors.primary : colors.border },
        ]}
      >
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
            <Pressable
              onPress={cancelDownload}
              style={[styles.cancelBtn, { borderColor: colors.destructive }]}
            >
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
                <Feather
                  name={loaded ? "power" : "play"}
                  size={13}
                  color={loaded ? colors.mutedForeground : colors.primaryForeground}
                />
                <Text
                  style={[
                    styles.actionBtnText,
                    { color: loaded ? colors.mutedForeground : colors.primaryForeground },
                  ]}
                >
                  {isLoading && !loaded ? "Loading…" : loaded ? "Unload" : "Load Model"}
                </Text>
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

  function DeviceModelCard({ model }: { model: DownloadedModel }) {
    const loaded = loadedModel?.id === model.id;

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: loaded ? colors.primary : colors.border },
        ]}
      >
        <View style={[styles.sourceBadge, { backgroundColor: colors.cyan + "20", borderColor: colors.cyan + "40" }]}>
          <Feather name="smartphone" size={9} color={colors.cyan} />
          <Text style={[styles.badgeText, { color: colors.cyan }]}>Imported from device</Text>
        </View>

        <View style={styles.cardHeader}>
          <View style={styles.cardInfo}>
            <View style={styles.cardTitleRow}>
              <Text style={[styles.cardName, { color: colors.foreground }]} numberOfLines={1}>
                {model.name}
              </Text>
              <View style={[styles.pill, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.pillText, { color: colors.mutedForeground }]}>{model.quantization}</Text>
              </View>
            </View>
            <Text style={[styles.cardFilename, { color: colors.mutedForeground }]} numberOfLines={1}>
              {model.filename}
            </Text>
            <View style={styles.metaRow}>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                {model.sizeGB > 0 ? `${model.sizeGB.toFixed(1)} GB` : "Size unknown"}
              </Text>
              <Text style={[styles.metaDot, { color: colors.border }]}>•</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{model.family}</Text>
            </View>
          </View>
        </View>

        {loaded && (
          <View style={[styles.loadedBadge, { backgroundColor: colors.success + "20", borderColor: colors.success + "40" }]}>
            <View style={[styles.loadedDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.loadedText, { color: colors.success }]}>Loaded in memory</Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => handleLoad(model)}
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
            <Feather
              name={loaded ? "power" : "play"}
              size={13}
              color={loaded ? colors.mutedForeground : colors.primaryForeground}
            />
            <Text
              style={[
                styles.actionBtnText,
                { color: loaded ? colors.mutedForeground : colors.primaryForeground },
              ]}
            >
              {isLoading && !loaded ? "Loading…" : loaded ? "Unload" : "Load Model"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleDelete(model)}
            style={[styles.deleteBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
          >
            <Feather name="trash-2" size={14} color={colors.destructive} />
          </Pressable>
        </View>
      </View>
    );
  }

  const deviceModels = downloadedModels.filter((m) => m.source === "device");
  const downloadedFromHub = downloadedModels.filter((m) => m.source !== "device");

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>AI Models</Text>
          {loadedModel && (
            <View style={styles.activeRow}>
              <View style={[styles.activeDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.activeText, { color: colors.success }]}>{loadedModel.name} active</Text>
            </View>
          )}
        </View>
        {/* Import from device button */}
        <Pressable
          onPress={handleImport}
          disabled={importState?.status === "copying"}
          style={[
            styles.importBtn,
            {
              backgroundColor: colors.primary + "15",
              borderColor: colors.primary + "50",
              opacity: importState?.status === "copying" ? 0.5 : 1,
            },
          ]}
        >
          <Feather name="smartphone" size={14} color={colors.primary} />
          <Text style={[styles.importBtnText, { color: colors.primary }]}>Import from Device</Text>
        </Pressable>
      </View>

      {/* Import state banner */}
      {importState && (
        <View style={{ paddingHorizontal: 14, paddingTop: 12 }}>
          <ImportBanner />
        </View>
      )}

      {isExpoGo && (
        <View style={[styles.expoBanner, { backgroundColor: colors.warning + "15", borderColor: colors.warning + "30" }]}>
          <Feather name="alert-triangle" size={14} color={colors.warning} />
          <Text style={[styles.expoBannerText, { color: colors.mutedForeground }]}>
            <Text style={{ color: colors.warning, fontWeight: "600" }}>Expo Go: </Text>
            Model inference requires a compiled APK.{" "}
            <Text style={{ fontWeight: "600" }}>eas build --platform android --profile preview</Text>
          </Text>
        </View>
      )}

      {/* Tabs */}
      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {(["downloaded", "available"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === "available" ? "Download New" : `My Models (${downloadedModels.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === "downloaded" ? (
        <FlatList
          data={downloadedModels}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: insets.bottom + 30 }}
          renderItem={({ item }) =>
            item.source === "device" ? (
              <DeviceModelCard model={item} />
            ) : (
              <ModelCard model={item} />
            )
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="cpu" size={42} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No models yet</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Tap{" "}
                <Text style={{ color: colors.primary, fontWeight: "600" }}>Import from Device</Text>
                {" "}above to load your existing PocketPal models, or switch to{" "}
                <Text style={{ color: colors.primary, fontWeight: "600" }}>Download New</Text>
                {" "}to get a model from HuggingFace.
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={availableModels}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: insets.bottom + 30 }}
          renderItem={({ item }) => <ModelCard model={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  activeRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  activeText: { fontSize: 11, fontWeight: "500" },
  importBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  importBtnText: { fontSize: 12, fontWeight: "600" },
  importBanner: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  importBannerTitle: { fontSize: 13, fontWeight: "600", marginBottom: 3 },
  importBannerText: { fontSize: 12, lineHeight: 17 },
  expoBanner: {
    flexDirection: "row",
    gap: 8,
    margin: 14,
    marginBottom: 0,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  expoBannerText: { flex: 1, fontSize: 12, lineHeight: 17 },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  tabBtn: { paddingVertical: 12, paddingHorizontal: 4, marginRight: 20 },
  tabText: { fontSize: 14, fontWeight: "500" },
  card: { borderRadius: 14, borderWidth: 1, overflow: "hidden", padding: 14, gap: 10 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  sourceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 10, fontWeight: "600" },
  cardHeader: { flexDirection: "row", gap: 12 },
  cardInfo: { flex: 1, gap: 4 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  cardName: { fontSize: 16, fontWeight: "600", flexShrink: 1 },
  cardFilename: { fontSize: 11, fontFamily: "monospace" },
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
    paddingVertical: 50,
    paddingHorizontal: 24,
    gap: 12,
  },
  emptyTitle: { fontSize: 17, fontWeight: "600" },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 21 },
});
