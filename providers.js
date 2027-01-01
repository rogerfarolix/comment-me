// Liste des fournisseurs d'IA. Partagé entre background.js et options.js.
// type "openai" = API compatible OpenAI (/chat/completions).
const CM_PROVIDERS = {
  gemini: {
    label: "Google Gemini (gratuit)",
    type: "gemini",
    model: "gemini-flash-latest",
    fallbacks: ["gemini-flash-lite-latest", "gemini-3.5-flash-lite"],
    free: true,
    keyUrl: "https://aistudio.google.com/apikey",
    hint: "Gratuit avec un compte Google : crée une clé sur Google AI Studio. Quotas journaliers généreux. Sur l'offre gratuite, Google peut utiliser les données pour améliorer ses modèles."
  },
  groq: {
    label: "Groq (gratuit, très rapide)",
    type: "openai",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-120b",
    fallbacks: ["openai/gpt-oss-20b"],
    visionModel: "qwen/qwen3.8-27b",
    free: true,
    keyUrl: "https://console.groq.com/keys",
    hint: "Gratuit avec limites par minute/jour. Modèles open source, réponses quasi instantanées."
  },
  openrouter: {
    label: "OpenRouter (modèles :free)",
    type: "openai",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openrouter/free",
    fallbacks: ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free"],
    free: true,
    keyUrl: "https://openrouter.ai/keys",
    hint: "Une seule clé pour des centaines de modèles. « openrouter/free » choisit tout seul un modèle gratuit disponible ; ceux qui finissent par « :free » sont aussi gratuits."
  },
  mistral: {
    label: "Mistral AI (offre Experiment gratuite)",
    type: "openai",
    baseUrl: "https://api.mistral.ai/v1",
    model: "mistral-small-latest",
    free: true,
    keyUrl: "https://console.mistral.ai/api-keys",
    hint: "IA française. L'offre « Experiment » est gratuite (vérification par téléphone)."
  },
  ollama: {
    label: "Ollama (local, sur ton PC)",
    type: "openai",
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.2",
    free: true,
    noKey: true,
    keyUrl: "https://ollama.com/download",
    hint: "100 % gratuit et privé, tourne sur ton ordinateur. Lance Ollama avec OLLAMA_ORIGINS=chrome-extension://* (Firefox : moz-extension://*) pour autoriser l'extension."
  },
  openai: {
    label: "OpenAI (payant)",
    type: "openai",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-6-luna",
    keyUrl: "https://platform.openai.com/api-keys",
    hint: "Payant à l'usage."
  },
  anthropic: {
    label: "Anthropic Claude (payant)",
    type: "anthropic",
    model: "claude-haiku-5-5",
    keyUrl: "https://console.anthropic.com/settings/keys",
    hint: "Payant à l'usage. Très bon pour imiter un style d'écriture."
  },
  custom: {
    label: "Autre API compatible OpenAI",
    type: "openai",
    baseUrl: "",
    model: "",
    keyUrl: "",
    hint: "N'importe quel service compatible OpenAI (LM Studio, DeepSeek, Together…). Renseigne l'URL de base."
  }
};

const CM_DEFAULTS = {
  provider: "gemini",
  keys: {},        // { provider: apiKey }
  models: {},      // { provider: model } — vide = modèle par défaut
  baseUrls: {},    // { provider: url } — pour custom / ollama
  language: "auto",
  count: 2,
  myName: "",
  v: 3,
  styleNotes: "",
  styleExamples: "",
  showButtons: true,
  prefetch: false,
  readImages: true,
  learnStyle: true
};

// Liste les modèles réellement disponibles pour la clé saisie (bouton des réglages).
async function cmListModels(id, key, baseUrl) {
  const p = CM_PROVIDERS[id];
  let url, headers = {};
  if (p.type === "gemini") {
    url = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200";
    headers = { "x-goog-api-key": key };
  } else if (p.type === "anthropic") {
    url = "https://api.anthropic.com/v1/models?limit=100";
    headers = { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" };
  } else {
    const base = (baseUrl || p.baseUrl || "").replace(/\/+$/, "");
    if (!base) throw new Error("URL de l'API manquante.");
    url = base + "/models";
    if (key) headers = { Authorization: `Bearer ${key}` };
  }
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Liste indisponible (erreur ${r.status}). Vérifie la clé.`);
  const j = await r.json();
  let list = p.type === "gemini"
    ? (j.models || []).filter((m) => m.supportedGenerationMethods?.includes("generateContent")).map((m) => m.name.replace(/^models\//, ""))
    : (j.data || []).map((m) => m.id);
  if (id === "openrouter") list = list.filter((m) => m.endsWith(":free") || m === "openrouter/free");
  return list.sort();
}

async function cmGetSettings() {
  const { cm_settings } = await chrome.storage.local.get("cm_settings");
  const saved = cm_settings || {};
  // v2 : 2 propositions par défaut au lieu de 3.
  if (saved.count && !saved.v) saved.count = 2;
  // v3 : préparation à l'avance désactivée par défaut (elle envoie le texte dès le clic).
  if ((saved.v || 0) < 3) saved.prefetch = false;
  return { ...CM_DEFAULTS, ...saved, v: 3 };
}
