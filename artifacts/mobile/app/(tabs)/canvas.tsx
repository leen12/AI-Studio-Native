import React, { useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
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
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";

let WebView: any = null;
try {
  WebView = require("react-native-webview").WebView;
} catch {}

const EXAMPLE_PAGES = [
  {
    label: "Dark Dashboard",
    icon: "monitor",
    html: `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, -apple-system, sans-serif; background: #0d1117; color: #e6edf3; padding: 20px; }
h1 { font-size: 24px; margin-bottom: 20px; color: #58a6ff; }
.card { background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 16px; margin-bottom: 12px; }
.card h2 { font-size: 14px; color: #8b949e; margin-bottom: 8px; }
.stat { font-size: 32px; font-weight: 700; color: #e6edf3; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.tag { display: inline-block; background: #58a6ff22; color: #58a6ff; padding: 4px 10px; border-radius: 20px; font-size: 12px; margin: 2px; }
</style>
</head>
<body>
<h1>WorkshopAI Dashboard</h1>
<div class="grid">
  <div class="card"><h2>Projects</h2><div class="stat">12</div></div>
  <div class="card"><h2>Files</h2><div class="stat">48</div></div>
  <div class="card"><h2>Chats</h2><div class="stat">7</div></div>
  <div class="card"><h2>Models</h2><div class="stat">3</div></div>
</div>
<div class="card" style="margin-top:0">
  <h2>Skills</h2>
  <div>
    <span class="tag">React Native</span>
    <span class="tag">Node.js</span>
    <span class="tag">Python</span>
    <span class="tag">HTML/CSS</span>
    <span class="tag">REST API</span>
  </div>
</div>
</body>
</html>`,
  },
  {
    label: "Todo App",
    icon: "check-square",
    html: `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: #0d1117; color: #e6edf3; max-width: 420px; margin: 0 auto; padding: 20px; }
h1 { font-size: 22px; margin-bottom: 20px; }
.input-row { display: flex; gap: 8px; margin-bottom: 16px; }
input { flex: 1; background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 10px 12px; color: #e6edf3; font-size: 14px; outline: none; }
button { background: #58a6ff; border: none; border-radius: 8px; padding: 10px 16px; color: #0d1117; font-weight: 600; cursor: pointer; }
.todo { display: flex; align-items: center; gap: 10px; padding: 12px; background: #161b22; border: 1px solid #30363d; border-radius: 8px; margin-bottom: 8px; }
.todo input[type=checkbox] { width: 18px; height: 18px; accent-color: #3fb950; }
.todo.done span { text-decoration: line-through; color: #8b949e; }
.del { margin-left: auto; background: none; border: none; color: #f85149; cursor: pointer; font-size: 16px; }
</style>
</head>
<body>
<h1>✅ Todo List</h1>
<div class="input-row">
  <input id="inp" placeholder="Add a task..." onkeydown="if(event.key==='Enter')add()">
  <button onclick="add()">Add</button>
</div>
<div id="list"></div>
<script>
let todos = [{text:'Build the app',done:true},{text:'Add AI chat',done:true},{text:'Deploy to Android',done:false}];
function render(){
  document.getElementById('list').innerHTML = todos.map((t,i)=>
    '<div class="todo'+(t.done?' done':'')+'"><input type="checkbox" '+(t.done?'checked':'')+' onchange="toggle('+i+')"><span>'+t.text+'</span><button class="del" onclick="del('+i+')">×</button></div>'
  ).join('');
}
function add(){const v=document.getElementById('inp').value.trim();if(v){todos.push({text:v,done:false});document.getElementById('inp').value='';render();}}
function toggle(i){todos[i].done=!todos[i].done;render();}
function del(i){todos.splice(i,1);render();}
render();
</script>
</body>
</html>`,
  },
];

export default function CanvasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeProject } = useApp();

  const [mode, setMode] = useState<"project" | "url" | "html">("project");
  const [url, setUrl] = useState("https://example.com");
  const [inputUrl, setInputUrl] = useState("");
  const [customHtml, setCustomHtml] = useState("");
  const [showHtmlInput, setShowHtmlInput] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [selectedExample, setSelectedExample] = useState(0);
  const webViewRef = useRef<any>(null);

  const htmlFiles = activeProject?.files.filter((f) => f.language === "html" || f.name.endsWith(".html")) ?? [];
  const allFiles = activeProject?.files ?? [];

  function getProjectHtml(): string {
    if (selectedFile) {
      const f = allFiles.find((x) => x.id === selectedFile);
      if (f) return f.content;
    }
    if (htmlFiles.length > 0) return htmlFiles[0].content;
    return `<html><body style="background:#0d1117;color:#8b949e;font-family:system-ui;padding:20px;text-align:center;padding-top:60px">
<p style="font-size:48px">📂</p>
<p style="font-size:18px;margin-top:16px">No HTML files in this project</p>
<p style="font-size:13px;margin-top:8px">Create an HTML file in the Editor tab</p>
</body></html>`;
  }

  function navigateUrl() {
    const raw = inputUrl.trim();
    if (!raw) return;
    const finalUrl = raw.startsWith("http") ? raw : `https://${raw}`;
    setUrl(finalUrl);
    setInputUrl("");
  }

  const noWebView = !WebView;

  function renderWebView(source: { uri?: string; html?: string }) {
    if (noWebView) {
      return (
        <View style={[styles.noWebView, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="alert-triangle" size={32} color={colors.warning} />
          <Text style={[styles.noWebViewTitle, { color: colors.foreground }]}>WebView needs APK</Text>
          <Text style={[styles.noWebViewText, { color: colors.mutedForeground }]}>
            The preview window requires a compiled APK.{"\n\n"}
            Build with:{"\n"}
            <Text style={{ color: colors.primary, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" }}>
              eas build --platform android{"\n"}  --profile preview
            </Text>
          </Text>
        </View>
      );
    }
    return (
      <WebView
        ref={webViewRef}
        source={source}
        style={{ flex: 1 }}
        originWhitelist={["*"]}
        allowFileAccess
        javaScriptEnabled
        domStorageEnabled
        onError={(e: any) => console.log("WebView error", e)}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Preview</Text>
        <View style={styles.headerTabs}>
          {(["project", "url", "html"] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[
                styles.headerTab,
                { backgroundColor: mode === m ? colors.primary : colors.secondary, borderColor: mode === m ? colors.primary : colors.border },
              ]}
            >
              <Text style={[styles.headerTabText, { color: mode === m ? colors.primaryForeground : colors.mutedForeground }]}>
                {m === "project" ? "Project" : m === "url" ? "Browser" : "HTML"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* PROJECT mode */}
      {mode === "project" && (
        <View style={{ flex: 1 }}>
          {activeProject ? (
            <>
              {allFiles.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={[styles.fileTabBar, { borderBottomColor: colors.border }]}
                  contentContainerStyle={{ paddingHorizontal: 12, gap: 6 }}
                >
                  {htmlFiles.map((f) => (
                    <Pressable
                      key={f.id}
                      onPress={() => setSelectedFile(f.id)}
                      style={[
                        styles.fileTab,
                        {
                          backgroundColor: selectedFile === f.id ? colors.primary + "20" : colors.secondary,
                          borderColor: selectedFile === f.id ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.fileTabText, { color: selectedFile === f.id ? colors.primary : colors.mutedForeground }]}>
                        {f.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              <View style={styles.projectLabel}>
                <Feather name="globe" size={12} color={colors.mutedForeground} />
                <Text style={[styles.projectLabelText, { color: colors.mutedForeground }]}>
                  {activeProject.name} — {htmlFiles.length > 0 ? `${htmlFiles.length} HTML file(s)` : "No HTML files"}
                </Text>
              </View>
              {renderWebView({ html: getProjectHtml() })}
            </>
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colors.background }]}>
              <Feather name="folder" size={42} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No project selected</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Open a project from the Projects tab, then come back here to preview its HTML output.
              </Text>
              <Text style={[styles.emptyDivider, { color: colors.border }]}>— or try an example —</Text>
              <View style={{ gap: 8, width: "100%" }}>
                {EXAMPLE_PAGES.map((ex, i) => (
                  <Pressable
                    key={i}
                    onPress={() => setSelectedExample(i)}
                    style={[
                      styles.exampleBtn,
                      { backgroundColor: selectedExample === i ? colors.primary + "20" : colors.card, borderColor: selectedExample === i ? colors.primary : colors.border },
                    ]}
                  >
                    <Feather name={ex.icon as any} size={15} color={selectedExample === i ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.exampleBtnText, { color: selectedExample === i ? colors.primary : colors.foreground }]}>{ex.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={[styles.examplePreview, { borderColor: colors.border, borderRadius: 12, overflow: "hidden" }]}>
                {renderWebView({ html: EXAMPLE_PAGES[selectedExample].html })}
              </View>
            </View>
          )}
        </View>
      )}

      {/* URL / BROWSER mode */}
      {mode === "url" && (
        <View style={{ flex: 1 }}>
          <View style={[styles.urlBar, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <View style={[styles.urlInput, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
              <Feather name="globe" size={14} color={colors.mutedForeground} />
              <TextInput
                style={[styles.urlText, { color: colors.foreground }]}
                value={inputUrl}
                onChangeText={setInputUrl}
                placeholder={url}
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="go"
                onSubmitEditing={navigateUrl}
              />
              {inputUrl.length > 0 && (
                <Pressable onPress={() => setInputUrl("")}>
                  <Feather name="x" size={14} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={navigateUrl}
              style={[styles.goBtn, { backgroundColor: colors.primary }]}
            >
              <Feather name="arrow-right" size={16} color={colors.primaryForeground} />
            </Pressable>
          </View>
          {renderWebView({ uri: url })}
        </View>
      )}

      {/* HTML PASTE mode */}
      {mode === "html" && (
        <View style={{ flex: 1 }}>
          {showHtmlInput ? (
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
              <View style={[styles.htmlToolbar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <Text style={[styles.htmlToolbarTitle, { color: colors.foreground }]}>Paste HTML</Text>
                <View style={styles.htmlToolbarBtns}>
                  <Pressable
                    onPress={() => setCustomHtml("")}
                    style={[styles.toolbarBtn, { borderColor: colors.border }]}
                  >
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </Pressable>
                  <Pressable
                    onPress={() => setShowHtmlInput(false)}
                    style={[styles.toolbarBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  >
                    <Feather name="eye" size={14} color={colors.primaryForeground} />
                    <Text style={[styles.toolbarBtnText, { color: colors.primaryForeground }]}>Preview</Text>
                  </Pressable>
                </View>
              </View>
              <TextInput
                style={[styles.htmlEditor, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border, fontFamily: Platform.OS === "android" ? "monospace" : "Menlo" }]}
                value={customHtml}
                onChangeText={setCustomHtml}
                placeholder={'<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello World</h1>\n</body>\n</html>'}
                placeholderTextColor={colors.mutedForeground}
                multiline
                autoCorrect={false}
                autoCapitalize="none"
                textAlignVertical="top"
              />
            </KeyboardAvoidingView>
          ) : (
            <View style={{ flex: 1 }}>
              <View style={[styles.htmlToolbar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <Text style={[styles.htmlToolbarTitle, { color: colors.foreground }]}>
                  {customHtml ? "HTML Preview" : "Paste HTML to preview"}
                </Text>
                <Pressable
                  onPress={() => setShowHtmlInput(true)}
                  style={[styles.toolbarBtn, { borderColor: colors.primary, backgroundColor: colors.primary + "15" }]}
                >
                  <Feather name="edit-2" size={14} color={colors.primary} />
                  <Text style={[styles.toolbarBtnText, { color: colors.primary }]}>Edit HTML</Text>
                </Pressable>
              </View>
              {customHtml
                ? renderWebView({ html: customHtml })
                : (
                  <View style={styles.emptyState}>
                    <Feather name="code" size={42} color={colors.mutedForeground} />
                    <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Paste HTML to preview</Text>
                    <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                      Copy HTML from the AI chat or editor and paste it here to see it rendered live.
                    </Text>
                    <Pressable
                      onPress={() => setShowHtmlInput(true)}
                      style={[styles.pasteBtn, { backgroundColor: colors.primary }]}
                    >
                      <Feather name="edit-2" size={14} color={colors.primaryForeground} />
                      <Text style={[styles.pasteBtnText, { color: colors.primaryForeground }]}>Open HTML Editor</Text>
                    </Pressable>
                  </View>
                )}
            </View>
          )}
        </View>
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
  headerTitle: { fontSize: 18, fontWeight: "700" },
  headerTabs: { flexDirection: "row", gap: 6 },
  headerTab: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  headerTabText: { fontSize: 12, fontWeight: "500" },
  fileTabBar: { borderBottomWidth: 1, paddingVertical: 8, flexShrink: 0 },
  fileTab: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  fileTabText: { fontSize: 12, fontWeight: "500" },
  projectLabel: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6 },
  projectLabelText: { fontSize: 11 },
  urlBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  urlInput: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  urlText: { flex: 1, fontSize: 13 },
  goBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  htmlToolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
    borderBottomWidth: 1,
  },
  htmlToolbarTitle: { fontSize: 14, fontWeight: "600" },
  htmlToolbarBtns: { flexDirection: "row", gap: 8 },
  toolbarBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  toolbarBtnText: { fontSize: 12, fontWeight: "500" },
  htmlEditor: { flex: 1, padding: 14, fontSize: 12, lineHeight: 20, borderTopWidth: 0 },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: "600" },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 21 },
  emptyDivider: { fontSize: 12, marginVertical: 4 },
  exampleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  exampleBtnText: { fontSize: 14, fontWeight: "500" },
  examplePreview: { width: "100%", height: 240, marginTop: 4 },
  pasteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  pasteBtnText: { fontSize: 14, fontWeight: "600" },
  noWebView: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    margin: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 28,
    gap: 12,
  },
  noWebViewTitle: { fontSize: 17, fontWeight: "600" },
  noWebViewText: { fontSize: 13, textAlign: "center", lineHeight: 22 },
});
