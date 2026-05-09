import React, { useState } from "react";
import { Clipboard, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";

interface Props {
  code: string;
  language?: string;
}

export function CodeBlock({ code, language }: Props) {
  const colors = useColors();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    Clipboard.setString(code);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.lang, { color: colors.mutedForeground }]}>{language ?? "code"}</Text>
        <Pressable onPress={handleCopy} style={styles.copyBtn} hitSlop={8}>
          <Feather name={copied ? "check" : "copy"} size={13} color={copied ? colors.success : colors.mutedForeground} />
          <Text style={[styles.copyText, { color: copied ? colors.success : colors.mutedForeground }]}>
            {copied ? "Copied" : "Copy"}
          </Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
        <Text style={[styles.code, { color: colors.cyan }]} selectable>{code}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: 8, borderWidth: 1, overflow: "hidden", marginVertical: 4 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 1 },
  lang: { fontSize: 11, fontFamily: "Inter_500Medium" },
  copyBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  copyText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  scroll: { padding: 12 },
  code: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
});
