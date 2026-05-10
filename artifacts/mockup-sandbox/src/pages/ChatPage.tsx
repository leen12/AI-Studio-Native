import React, { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { useApp, type Message, type Chat } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import {
  MessageCircle,
  Send,
  Trash2,
  Bot,
  User,
  Loader2,
  Search,
  X,
  FileCode,
  Play,
  Download,
  Mic,
  MicOff,
  Paperclip,
  Image,
  FileText,
  XCircle,
  Plus,
  ChevronDown,
  Edit3,
  Check,
  MessageSquare,
  PanelRightClose,
} from "lucide-react";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "Build a simple todo app in HTML/CSS/JS",
  "Create a REST API with Express.js",
  "Generate a React Native screen",
  "Explain async/await with examples",
  "Write a Python web scraper",
];

function MessageContent({ content }: { content: string }) {
  // Parse code blocks and render them with copy buttons
  const parts = content.split(/(```[\s\S]*?```)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("```")) {
          const match = part.match(/```(\w*)\n([\s\S]*?)```/);
          if (match) {
            const [, lang, code] = match;
            return (
              <div key={i} className="code-block my-2">
                <div className="code-block-header">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500/60" />
                    <span>{lang || "code"}</span>
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(code)}
                    className="hover:text-foreground transition-colors text-[10px] uppercase tracking-wider font-medium"
                  >
                    Copy
                  </button>
                </div>
                <pre className="p-4 text-sm overflow-x-auto leading-relaxed">
                  <code className="font-mono">{code}</code>
                </pre>
              </div>
            );
          }
        }
        return (
          <div key={i} className="whitespace-pre-wrap leading-relaxed">
            {part}
          </div>
        );
      })}
    </>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  return (
    <div
      className={cn(
        "flex gap-3 w-full group",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
          <Bot className="h-3.5 w-3.5 text-primary" />
        </div>
      )}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-sm shadow-lg shadow-primary/20"
            : "bg-card text-foreground rounded-bl-sm border border-border/50 shadow-sm"
        )}
      >
        <MessageContent content={message.content} />
        <div className="flex items-center gap-2 mt-2">
          <div className="text-[10px] text-muted-foreground/50">
            {new Date(message.timestamp).toLocaleTimeString()}
          </div>
          {isUser && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-1.5 h-1.5 rounded-full bg-primary/30" />
            </div>
          )}
        </div>
      </div>
      {isUser && (
        <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-primary flex items-center justify-center shadow-sm shadow-primary/30">
          <User className="h-3.5 w-3.5 text-primary-foreground" />
        </div>
      )}
    </div>
  );
}

// Voice input hook using Web Speech API
function useVoiceInput() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef<any>(null);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          setTranscript(result[0].transcript);
        }
      }
      if (finalTranscript) {
        setTranscript(finalTranscript);
        setIsListening(false);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  return { isListening, transcript, startListening, stopListening };
}

interface FileAttachment {
  id: string;
  name: string;
  type: "image" | "code" | "document";
  data: string; // base64 or text content
  size: number;
}

// Chat list modal (like mobile's ChatListModal)
function ChatListModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    chats,
    activeChatId,
    switchChat,
    createChat,
    renameChat,
    deleteChat,
  } = useApp();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);

  function startRename(chat: Chat) {
    setRenaming(chat.id);
    setRenameValue(chat.name);
    setTimeout(() => renameInputRef.current?.focus(), 50);
  }

  function confirmRename(id: string) {
    const trimmed = renameValue.trim();
    if (trimmed) {
      renameChat(id, trimmed);
    }
    setRenaming(null);
  }

  function handleDelete(e: React.MouseEvent, chat: Chat) {
    e.stopPropagation();
    if (chats.length <= 1) {
      // Don't delete the last chat
      return;
    }
    deleteChat(chat.id);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Modal panel */}
      <div className="relative w-full max-w-sm ml-0 h-full bg-background border-r border-border shadow-2xl animate-in slide-in-from-left duration-200">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="text-sm font-semibold">Chats</h2>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  createChat();
                  onClose();
                }}
                title="New chat"
              >
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={onClose}
                title="Close"
              >
                <PanelRightClose className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Chat list */}
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-0.5">
              {chats.map((chat) => {
                const isActive = chat.id === activeChatId;
                return (
                  <div
                    key={chat.id}
                    className={cn(
                      "group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all",
                      isActive
                        ? "bg-primary/10 text-foreground ring-1 ring-primary/20"
                        : "hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => {
                      if (!isActive) {
                        switchChat(chat.id);
                      }
                      onClose();
                    }}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 opacity-60" />
                    {renaming === chat.id ? (
                      <div className="flex-1 flex items-center gap-1">
                        <Input
                          ref={renameInputRef}
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") confirmRename(chat.id);
                            if (e.key === "Escape") setRenaming(null);
                          }}
                          className="h-7 text-xs flex-1"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            confirmRename(chat.id);
                          }}
                          className="p-1 rounded hover:bg-primary/20 text-primary"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium truncate">
                          {chat.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground/50 mt-0.5">
                          {chat.messages.length > 0
                            ? `${chat.messages.length} message${
                                chat.messages.length !== 1 ? "s" : ""
                              }`
                            : "Empty"}
                        </div>
                      </div>
                    )}
                    {renaming !== chat.id && (
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startRename(chat);
                          }}
                          className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                          title="Rename"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, chat)}
                          className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                          title={
                            chats.length <= 1
                              ? "Cannot delete last chat"
                              : "Delete"
                          }
                          disabled={chats.length <= 1}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Bottom new chat button */}
          <div className="p-3 border-t border-border">
            <Button
              variant="outline"
              className="w-full h-9 text-xs gap-2"
              onClick={() => {
                createChat();
                onClose();
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              New Chat
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChatPage() {
  const {
    messages,
    sendMessage,
    clearMessages,
    isLoading,
    llmConfig,
    streamingText,
    searchMessages,
    chats,
    activeChat,
    activeChatId,
    createChat,
    switchChat,
  } = useApp();
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [showChatList, setShowChatList] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { isListening, transcript, startListening, stopListening } = useVoiceInput();

  const statusLabel = (() => {
    if (llmConfig.mode === "cloud") {
      return llmConfig.cloudApiKey
        ? `Cloud · ${llmConfig.cloudModel}`
        : "Cloud — add API key in Settings";
    }
    return llmConfig.ollamaModel
      ? `Ollama · ${llmConfig.ollamaModel}`
      : "Local — select a model in Models";
  })();

  // Search results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchMessages(searchQuery);
  }, [searchQuery, messages, searchMessages]);

  // Apply voice transcript to input
  useEffect(() => {
    if (transcript) {
      setInput((prev) => prev + transcript);
    }
  }, [transcript]);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = ev.target?.result as string;
        const type: FileAttachment["type"] = file.type.startsWith("image/")
          ? "image"
          : file.name.match(/\.(js|ts|jsx|tsx|html|css|py|json|md)$/i)
          ? "code"
          : "document";
        setAttachments((prev) => [
          ...prev,
          { id: crypto.randomUUID(), name: file.name, type, data, size: file.size },
        ]);
      };
      if (file.type.startsWith("image/")) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    }
    e.target.value = "";
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  async function handleSend() {
    const text = input.trim();
    if ((!text && attachments.length === 0) || isLoading) return;

    // Build message with attachments
    let fullText = text;
    for (const att of attachments) {
      if (att.type === "image") {
        fullText += `\n\n[Image: ${att.name}]\n![${att.name}](${att.data})`;
      } else if (att.type === "code") {
        const ext = att.name.split(".").pop() || "txt";
        fullText += `\n\n[File: ${att.name}]\n\`\`\`${ext}:${att.name}\n${att.data}\n\`\`\``;
      } else {
        fullText += `\n\n[Attachment: ${att.name}]\n${att.data}`;
      }
    }

    setInput("");
    setAttachments([]);
    await sendMessage(fullText);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // Auto-scroll to bottom when new messages arrive
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText]);

  return (
    <div className="flex flex-col h-full">
      {/* Chat List Modal */}
      <ChatListModal open={showChatList} onClose={() => setShowChatList(false)} />

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/50">
        <div className="flex items-center gap-3 min-w-0">
          {/* Chat switcher button */}
          <button
            onClick={() => setShowChatList(true)}
            className="flex items-center gap-2 min-w-0 hover:bg-muted/50 rounded-lg px-2 py-1 -ml-2 transition-colors"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-semibold tracking-tight truncate max-w-[200px]">
                  {activeChat?.name ?? "AI Chat"}
                </h2>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </div>
              <p className="text-[11px] text-muted-foreground/70 mt-0.5 truncate">{statusLabel}</p>
            </div>
          </button>
          {/* Message count badge */}
          {messages.length > 0 && (
            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted/50 text-[10px] text-muted-foreground/60">
              <MessageSquare className="h-3 w-3" />
              {messages.length}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => {
              createChat();
            }}
            title="New chat"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => {
              setShowSearch(!showSearch);
              if (showSearch) setSearchQuery("");
            }}
            title="Search messages"
          >
            <Search className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={clearMessages}
            title="Clear messages"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="px-6 py-2 border-b border-border bg-muted/20">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="pl-9 pr-8 h-8 text-xs"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>
          {searchQuery && searchResults.length > 0 && (
            <p className="text-[11px] text-muted-foreground mt-1">
              Found {searchResults.length} result{searchResults.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 px-6 py-4" ref={scrollRef}>
        {searchQuery ? (
          // Search results view
          searchResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                <Search className="h-6 w-6 text-muted-foreground/40" />
              </div>
              <p className="text-sm text-muted-foreground">No messages match "<span className="text-foreground/60">{searchQuery}</span>"</p>
            </div>
          ) : (
            <div className="space-y-4 max-w-3xl mx-auto">
              {searchResults.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
            </div>
          )
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-5 ring-1 ring-primary/10">
              <MessageCircle className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-base font-semibold mb-1.5">Start a conversation</h3>
            <p className="text-sm text-muted-foreground/70 max-w-sm mb-8 leading-relaxed">
              Ask me to build apps, write code, or explain technical concepts.
            </p>
            <div className="grid grid-cols-1 gap-2 w-full max-w-md">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    setInput(prompt);
                  }}
                  className="text-left text-sm px-4 py-2.5 rounded-xl border border-border/60 bg-card/50 hover:bg-accent/50 hover:border-border transition-all text-muted-foreground hover:text-foreground"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 max-w-3xl mx-auto pb-4">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isLoading && streamingText && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="max-w-[80%] rounded-2xl px-4 py-2.5 bg-card text-foreground rounded-bl-sm border border-border/50 shadow-sm">
                  <MessageContent content={streamingText} />
                  <span className="inline-block w-2 h-4 bg-primary rounded-sm animate-pulse ml-0.5" />
                </div>
              </div>
            )}
            {isLoading && !streamingText && (
              <div className="flex items-center gap-2.5 text-muted-foreground pl-10">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
                <span className="text-sm text-muted-foreground/60">Thinking...</span>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="px-4 py-3 border-t border-border bg-card/30">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* Attachments preview */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border/60 bg-card text-[11px]"
                >
                  {att.type === "image" ? (
                    <Image className="h-3 w-3 text-blue-500" />
                  ) : att.type === "code" ? (
                    <FileCode className="h-3 w-3 text-yellow-500" />
                  ) : (
                    <FileText className="h-3 w-3 text-muted-foreground" />
                  )}
                  <span className="max-w-[100px] truncate">{att.name}</span>
                  <span className="text-muted-foreground/60">({formatFileSize(att.size)})</span>
                  <button onClick={() => removeAttachment(att.id)} className="hover:text-destructive ml-0.5">
                    <XCircle className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything..."
                className="min-h-[44px] max-h-32 resize-none pr-10 rounded-xl bg-card border-border/60 focus:border-primary/50 text-sm"
                rows={1}
              />
              <div className="absolute right-2 bottom-2 flex gap-0.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  accept=".js,.ts,.jsx,.tsx,.html,.css,.py,.json,.md,.txt,.pdf,.csv,.xml,.yaml,.yml,.env"
                />
                <input
                  ref={imageInputRef}
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  accept="image/*"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 rounded-md hover:bg-muted text-muted-foreground/60 hover:text-muted-foreground transition-colors"
                  title="Attach file"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => imageInputRef.current?.click()}
                  className="p-1.5 rounded-md hover:bg-muted text-muted-foreground/60 hover:text-muted-foreground transition-colors"
                  title="Attach image"
                >
                  <Image className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={isListening ? stopListening : startListening}
                  className={`p-1.5 rounded-md transition-colors ${
                    isListening
                      ? "text-red-500 bg-red-500/10 animate-pulse"
                      : "text-muted-foreground/60 hover:text-muted-foreground hover:bg-muted"
                  }`}
                  title={isListening ? "Stop listening" : "Voice input"}
                >
                  {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <Button
              onClick={handleSend}
              disabled={(!input.trim() && attachments.length === 0) || isLoading}
              size="icon"
              className="h-[44px] w-[44px] rounded-xl shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
