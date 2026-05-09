import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  status: "online" | "offline" | "checking";
  label?: string;
}

export function StatusBadge({ status, label }: Props) {
  const colors = useColors();

  const dotColor =
    status === "online"
      ? colors.success
      : status === "checking"
      ? colors.warning
      : colors.destructive;

  const text = label ?? (status === "online" ? "Online" : status === "checking" ? "Checking" : "Offline");

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
