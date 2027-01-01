const $ = (id) => document.getElementById(id);
let s;

function fillProvider() {
  const p = CM_PROVIDERS[s.provider];
  $("hint").textContent = p.hint;
  $("keyRow").hidden = !!p.noKey;
  $("key").value = s.keys[s.provider] || "";
  $("keyLink").href = p.keyUrl || "#";
  $("keyLink").hidden = !p.keyUrl;
  $("urlRow").hidden = !(s.provider === "custom" || s.provider === "ollama");
  $("baseUrl").value = s.baseUrls[s.provider] || p.baseUrl || "";
  $("model").value = s.models[s.provider] || "";
  $("model").placeholder = p.model || "nom-du-modèle";
}

// Garde en mémoire ce qui est saisi pour le fournisseur courant.
function readProvider() {
  s.keys[s.provider] = $("key").value.trim();
  s.models[s.provider] = $("model").value.trim();
  if (!$("urlRow").hidden) s.baseUrls[s.provider] = $("baseUrl").value.trim();
}

function readForm() {
  readProvider();
  s.language = $("language").value;
  s.count = parseInt($("count").value);
  s.styleExamples = $("examples").value;
  s.styleNotes = $("notes").value;
  s.myName = $("myName").value.trim();
  s.showButtons = $("showButtons").checked;
  s.prefetch = $("prefetch").checked;
  s.readImages = $("readImages").checked;
  s.learnStyle = $("learnStyle").checked;
}

function status(id, text, ok) {
  $(id).textContent = text;
  $(id).className = "status " + (ok ? "ok" : "ko");
}

async function save() {
  readForm();
  // URL personnalisée : demande l'autorisation d'y accéder.
  const url = s.baseUrls[s.provider];
  if (url && !$("urlRow").hidden) {
    try {
      const u = new URL(url);
      // En http, la clé et les publications circuleraient en clair sur le réseau.
      if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) {
        status("saved", "Utilise une adresse en https (http n'est accepté que sur ton ordinateur).", false);
        return false;
      }
      const origin = u.origin + "/*";
      const granted = await chrome.permissions.request({ origins: [origin] });
      if (!granted && !/localhost|127\.0\.0\.1/.test(origin)) {
        status("saved", "Autorisation refusée pour cette URL.", false);
        return false;
      }
    } catch {
      status("saved", "URL de l'API invalide.", false);
      return false;
    }
  }
  await chrome.storage.local.set({ cm_settings: s });
  status("saved", "Enregistré ✓", true);
  setTimeout(() => ($("saved").textContent = ""), 2000);
  return true;
}

async function init() {
  s = await cmGetSettings();
  s.keys = { ...s.keys };
  s.models = { ...s.models };
  s.baseUrls = { ...s.baseUrls };

  $("provider").innerHTML = Object.entries(CM_PROVIDERS)
    .map(([id, p]) => `<option value="${id}">${p.label}</option>`)
    .join("");
  $("provider").value = s.provider;
  $("language").value = s.language;
  $("count").value = String(s.count);
  $("examples").value = s.styleExamples;
  $("notes").value = s.styleNotes;
  $("myName").value = s.myName;
  $("showButtons").checked = s.showButtons;
  $("prefetch").checked = s.prefetch;
  $("readImages").checked = s.readImages;
  $("learnStyle").checked = s.learnStyle;
  showLearned();
  $("clearLearned").addEventListener("click", async () => {
    await chrome.storage.local.remove("cm_learned");
    showLearned();
  });
  fillProvider();

  $("provider").addEventListener("change", () => {
    readProvider();
    s.provider = $("provider").value;
    $("models").replaceChildren();
    $("modelsResult").textContent = "";
    fillProvider();
  });

  $("listModels").addEventListener("click", async () => {
    if (!(await save())) return;
    status("modelsResult", "Chargement…", true);
    try {
      const list = await cmListModels(s.provider, s.keys[s.provider], s.baseUrls[s.provider]);
      $("models").replaceChildren(...list.map((m) => new Option(m, m)));
      status("modelsResult", list.length + " modèle(s) : vide le champ « Modèle » puis clique dedans pour les voir.", true);
    } catch (e) {
      status("modelsResult", e.message, false);
    }
  });

  $("clearAll").addEventListener("click", async () => {
    if (!confirm("Effacer tes clés API, tes réglages, tes exemples et les commentaires appris ? C'est définitif.")) return;
    await chrome.storage.local.remove(["cm_settings", "cm_learned"]);
    location.reload();
  });

  $("toggleKey").addEventListener("click", () => {
    const show = $("key").type === "password";
    $("key").type = show ? "text" : "password";
    $("toggleKey").textContent = show ? "Masquer" : "Afficher";
  });

  $("save").addEventListener("click", save);

  $("test").addEventListener("click", async () => {
    if (!(await save())) return;
    $("test").disabled = true;
    status("testResult", "Test en cours…", true);
    const r = await chrome.runtime.sendMessage({
      type: "cm-generate", platform: "linkedin", author: "Test",
      post: "Je suis ravi d'annoncer que je rejoins une nouvelle équipe à partir de lundi !"
    });
    $("test").disabled = false;
    if (r?.error) status("testResult", r.error, false);
    else status("testResult", "Ça marche ✓ Exemple : « " + r.suggestions[0] + " »", true);
  });

  $("analyze").addEventListener("click", async () => {
    if (!(await save())) return;
    $("analyze").disabled = true;
    status("analyzeResult", "Analyse en cours…", true);
    const r = await chrome.runtime.sendMessage({ type: "cm-analyze-style", examples: $("examples").value });
    $("analyze").disabled = false;
    if (r?.error) return status("analyzeResult", r.error, false);
    $("notes").value = r.notes;
    status("analyzeResult", "Style analysé ✓ Relis et ajuste, puis enregistre.", true);
  });
}

async function showLearned() {
  const { cm_learned = [] } = await chrome.storage.local.get("cm_learned");
  $("learnedInfo").textContent = cm_learned.length
    ? `${cm_learned.length} commentaire(s) appris. Derniers : « ${cm_learned.slice(0, 3).map((x) => x.text.slice(0, 60)).join(" » · « ")} »`
    : "Aucun commentaire appris pour l'instant.";
  $("clearLearned").hidden = !cm_learned.length;
}

init();
