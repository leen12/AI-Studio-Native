import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { CodeBlock } from "./CodeBlock";
import type { Message } from "@/context/AppContext";

interface Props {
  message: Message;
}

function parseContent(text: string, colors: ReturnType<typeof useColors>) {
  const parts: React.ReactNode[] = [];
  const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    const before = text.slice(lastIndex, match.index);
    if (before) {
      parts.push(
        <Text key={key++} style={[styles.text, { color: colors.foreground }]}>
          {before}
        </Text>
      );
    }
    parts.push(<CodeBlock key={key++} language={match[1]} code={match[2].trim()} />);
    lastIndex = match.index + match[0].length;
  }
  const remaining = text.slice(lastIndex);
  if (remaining) {
    parts.push(
      <Text key={key++} style={[styles.text, { color: colors.foreground }]}>
        {remaining}
      </Text>
    );
  }
  return parts;
}

export function MessageBubble({ message }: Props) {
  const colors = useColors();
  const isUser = message.role === "user";

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.assistantContainer]}>
      {!isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
          <Text style={[styles.avatarText, { color: colors.accentForeground }]}>W</Text>
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? [styles.userBubble, { backgroundColor: colors.accent }]
            : [styles.assistantBubble, { backgroundColor: colors.card, borderColor: colors.border }],
          { maxWidth: "85%" },
        ]}
      >
        {parseContent(message.content, colors)}
        <Text style={[styles.time, { color: colors.mutedForeground }]}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 4, paddingHorizontal: 12 },
  userContainer: { alignItems: "flex-end" },
  assistantContainer: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  avatarText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  bubble: { borderRadius: 12, padding: 10 },
  userBubble: {},
  assistantBubble: { borderWidth: 1 },
  text: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  time: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 4, textAlign: "right" },
});
