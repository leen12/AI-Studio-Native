import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  sizeGB: number;
  sizeMB: number;
  url: string;
  filename: string;
  parameters: string;
  quantization: string;
  family: string;
  recommended?: boolean;
}

export interface DownloadedModel extends ModelInfo {
  localPath: string;
  downloadedAt: number;
}

export interface DownloadState {
  modelId: string;
  progress: number;
  bytesDownloaded: number;
  totalBytes: number;
  status: "downloading" | "paused" | "error";
  error?: string;
}

interface ModelContextType {
  availableModels: ModelInfo[];
  downloadedModels: DownloadedModel[];
  loadedModel: DownloadedModel | null;
  downloadState: DownloadState | null;
  isLoading: boolean;
  isExpoGo: boolean;
  downloadModel: (model: ModelInfo) => Promise<void>;
  cancelDownload: () => void;
  deleteModel: (modelId: string) => Promise<void>;
  loadModel: (model: DownloadedModel) => Promise<void>;
  unloadModel: () => Promise<void>;
  runInference: (
    prompt: string,
    onToken: (token: string) => void,
    options?: { temperature?: number; maxTokens?: number; stop?: string[] }
  ) => Promise<string>;
}

const MODELS_DIR = FileSystem.documentDirectory + "workshopai_models/";
const DOWNLOADED_MODELS_KEY = "downloaded_models_v2";

export const AVAILABLE_MODELS: ModelInfo[] = [
  {
    id: "qwen2.5-0.5b-q4",
    name: "Qwen2.5 0.5B",
    description: "Ultralight model, instant responses. Good for simple tasks.",
    sizeGB: 0.39,
    sizeMB: 398,
    url: "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf",
    filename: "qwen2.5-0.5b-instruct-q4_k_m.gguf",
    parameters: "0.5B",
    quantization: "Q4_K_M",
    family: "Qwen",
  },
  {
    id: "qwen2.5-1.5b-q4",
    name: "Qwen2.5 1.5B",
    description: "Fast and capable. Great balance of speed and quality.",
    sizeGB: 1.0,
    sizeMB: 1024,
    url: "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf",
    filename: "qwen2.5-1.5b-instruct-q4_k_m.gguf",
    parameters: "1.5B",
    quantization: "Q4_K_M",
    family: "Qwen",
    recommended: true,
  },
  {
    id: "llama3.2-1b-q4",
    name: "Llama 3.2 1B",
    description: "Meta's efficient tiny model. Fast on mid-range devices.",
    sizeGB: 0.77,
    sizeMB: 788,
    url: "https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf",
    filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
    parameters: "1B",
    quantization: "Q4_K_M",
    family: "Llama",
  },
  {
    id: "llama3.2-3b-q4",
    name: "Llama 3.2 3B",
    description: "Meta's best small model. Strong at coding and reasoning.",
    sizeGB: 1.8,
    sizeMB: 1843,
    url: "https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf",
    filename: "llama-3.2-3b-instruct-q4_k_m.gguf",
    parameters: "3B",
    quantization: "Q4_K_M",
    family: "Llama",
    recommended: true,
  },
  {
    id: "phi3.5-mini-q4",
    name: "Phi-3.5 Mini",
    description: "Microsoft's best-in-class small model. Excellent at coding.",
    sizeGB: 2.4,
    sizeMB: 2457,
    url: "https://huggingface.co/microsoft/Phi-3.5-mini-instruct-gguf/resolve/main/Phi-3.5-mini-instruct-Q4_K_M.gguf",
    filename: "phi-3.5-mini-instruct-q4_k_m.gguf",
    parameters: "3.8B",
    quantization: "Q4_K_M",
    family: "Phi",
  },
];

const ModelContext = createContext<ModelContextType | null>(null);

let llamaModule: any = null;
let llamaContext: any = null;
let isExpoGoEnv = false;

async function getLlamaModule(): Promise<any> {
  if (llamaModule) return llamaModule;
  try {
    const mod = await import("llama.rn");
    llamaModule = mod;
    isExpoGoEnv = false;
    return mod;
  } catch {
    isExpoGoEnv = true;
    return null;
  }
}

function buildPrompt(
  systemPrompt: string,
  messages: Array<{ role: string; content: string }>
): string {
  let prompt = `<|im_start|>system\n${systemPrompt}<|im_end|>\n`;
  for (const msg of messages) {
    const role = msg.role === "assistant" ? "assistant" : "user";
    prompt += `<|im_start|>${role}\n${msg.content}<|im_end|>\n`;
  }
  prompt += "<|im_start|>assistant\n";
  return prompt;
}

export function ModelProvider({ children }: { children: React.ReactNode }) {
  const [downloadedModels, setDownloadedModels] = useState<DownloadedModel[]>([]);
  const [loadedModel, setLoadedModel] = useState<DownloadedModel | null>(null);
  const [downloadState, setDownloadState] = useState<DownloadState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpoGo, setIsExpoGo] = useState(false);
  const downloadRef = useRef<FileSystem.DownloadResumable | null>(null);

  useEffect(() => {
    getLlamaModule().then((mod) => {
      setIsExpoGo(!mod);
    });
    ensureDir();
    loadSavedModels();
  }, []);

  async function ensureDir() {
    try {
      const info = await FileSystem.getInfoAsync(MODELS_DIR);
      if (!info.exists) {
        await FileSystem.makeDirectoryAsync(MODELS_DIR, { intermediates: true });
      }
    } catch {}
  }

  async function loadSavedModels() {
    try {
      const raw = await AsyncStorage.getItem(DOWNLOADED_MODELS_KEY);
      if (!raw) return;
      const saved: DownloadedModel[] = JSON.parse(raw);
      const verified: DownloadedModel[] = [];
      for (const m of saved) {
        const info = await FileSystem.getInfoAsync(m.localPath);
        if (info.exists) verified.push(m);
      }
      setDownloadedModels(verified);
      if (verified.length !== saved.length) {
        await AsyncStorage.setItem(DOWNLOADED_MODELS_KEY, JSON.stringify(verified));
      }
    } catch {}
  }

  const downloadModel = useCallback(async (model: ModelInfo) => {
    await ensureDir();
    const localPath = MODELS_DIR + model.filename;

    const existing = await FileSystem.getInfoAsync(localPath);
    if (existing.exists) {
      const dm: DownloadedModel = { ...model, localPath, downloadedAt: Date.now() };
      const next = [dm, ...downloadedModels.filter((m) => m.id !== model.id)];
      setDownloadedModels(next);
      await AsyncStorage.setItem(DOWNLOADED_MODELS_KEY, JSON.stringify(next));
      return;
    }

    setDownloadState({
      modelId: model.id,
      progress: 0,
      bytesDownloaded: 0,
      totalBytes: model.sizeMB * 1024 * 1024,
      status: "downloading",
    });

    try {
      const dl = FileSystem.createDownloadResumable(
        model.url,
        localPath,
        {},
        (progress) => {
          const total = progress.totalBytesExpectedToWrite;
          const written = progress.totalBytesWritten;
          setDownloadState({
            modelId: model.id,
            progress: total > 0 ? written / total : 0,
            bytesDownloaded: written,
            totalBytes: total,
            status: "downloading",
          });
        }
      );
      downloadRef.current = dl;
      const result = await dl.downloadAsync();
      downloadRef.current = null;

      if (!result || result.status !== 200) {
        throw new Error(`Download failed with status ${result?.status}`);
      }

      const dm: DownloadedModel = { ...model, localPath, downloadedAt: Date.now() };
      const next = [dm, ...downloadedModels.filter((m) => m.id !== model.id)];
      setDownloadedModels(next);
      await AsyncStorage.setItem(DOWNLOADED_MODELS_KEY, JSON.stringify(next));
      setDownloadState(null);
    } catch (err: any) {
      if (err?.message?.includes("cancelled") || err?.message?.includes("aborted")) {
        await FileSystem.deleteAsync(localPath, { idempotent: true });
        setDownloadState(null);
      } else {
        setDownloadState((s) =>
          s ? { ...s, status: "error", error: err?.message ?? "Download failed" } : null
        );
      }
      downloadRef.current = null;
    }
  }, [downloadedModels]);

  const cancelDownload = useCallback(() => {
    downloadRef.current?.cancelAsync().catch(() => {});
    downloadRef.current = null;
    setDownloadState(null);
  }, []);

  const deleteModel = useCallback(async (modelId: string) => {
    const model = downloadedModels.find((m) => m.id === modelId);
    if (!model) return;
    if (loadedModel?.id === modelId) {
      await unloadModel();
    }
    await FileSystem.deleteAsync(model.localPath, { idempotent: true });
    const next = downloadedModels.filter((m) => m.id !== modelId);
    setDownloadedModels(next);
    await AsyncStorage.setItem(DOWNLOADED_MODELS_KEY, JSON.stringify(next));
  }, [downloadedModels, loadedModel]);

  const loadModel = useCallback(async (model: DownloadedModel) => {
    const llama = await getLlamaModule();
    if (!llama) throw new Error("EXPO_GO");

    setIsLoading(true);
    try {
      if (llamaContext) {
        await llamaContext.release();
        llamaContext = null;
      }
      llamaContext = await llama.initLlama({
        model: model.localPath,
        n_ctx: 2048,
        n_batch: 512,
        n_threads: 4,
        use_mlock: false,
      });
      setLoadedModel(model);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const unloadModel = useCallback(async () => {
    if (llamaContext) {
      try { await llamaContext.release(); } catch {}
      llamaContext = null;
    }
    setLoadedModel(null);
  }, []);

  const runInference = useCallback(
    async (
      prompt: string,
      onToken: (token: string) => void,
      options?: { temperature?: number; maxTokens?: number; stop?: string[] }
    ): Promise<string> => {
      if (!llamaContext) throw new Error("No model loaded");

      const fullPrompt = buildPrompt(
        "You are WorkshopAI, an elite mobile development assistant. Help users build apps, websites, and APIs. Always format code with markdown code blocks.",
        [{ role: "user", content: prompt }]
      );

      let result = "";
      await llamaContext.completion(
        {
          prompt: fullPrompt,
          n_predict: options?.maxTokens ?? 2048,
          temperature: options?.temperature ?? 0.7,
          stop: options?.stop ?? ["<|im_end|>", "<|endoftext|>", "</s>"],
          repeat_penalty: 1.1,
        },
        (data: { token: string }) => {
          result += data.token;
          onToken(data.token);
        }
      );

      return result;
    },
    []
  );

  return (
    <ModelContext.Provider
      value={{
        availableModels: AVAILABLE_MODELS,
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
        runInference,
      }}
    >
      {children}
    </ModelContext.Provider>
  );
}

export function useModel() {
  const ctx = useContext(ModelContext);
  if (!ctx) throw new Error("useModel must be used within ModelProvider");
  return ctx;
}
