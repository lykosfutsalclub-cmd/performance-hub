(() => {
  "use strict";
  const API = "https://lykos-estaff-service.lykosfutsalclub.workers.dev/api/estaff";
  const ASSET_ROOT = new URL(".", document.currentScript?.src || location.href);
  const BRAND_LOGO = new URL("logo-lykos-intro-integral-2026.png", ASSET_ROOT).href;
  const ON_DEMAND = document.currentScript?.dataset.mode === "on-demand";
  const STORAGE_KEY = "lykos_performance_hub_tab_session_v2";
  const LEGACY_STORAGE_KEY = "lykos_performance_hub_session_v1";
  let session = null;
  let code = "";
  let busy = false;
  let gate = null;
  let accessWaiters = [];

  function readStoredSession() {
    try {
      const value = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
      if (typeof value?.token === "string" && Number.isFinite(value?.expiresAt) && value.expiresAt * 1000 > Date.now()) return value;
    } catch {}
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }

  function emitSession(value) {
    window.dispatchEvent(new CustomEvent("lykos:hub-session", {detail:value || {token:"", expiresAt:0}}));
  }

  function unlock(value) {
    session = value;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    document.documentElement.classList.remove("lykos-access-locked");
    document.documentElement.classList.add("lykos-access-granted");
    gate?.remove();
    gate = null;
    emitSession(value);
    accessWaiters.splice(0).forEach(({resolve}) => resolve(value));
  }

  function closeGate() {
    document.documentElement.classList.remove("lykos-access-locked");
    gate?.remove();
    gate = null;
    code = "";
    accessWaiters.splice(0).forEach(({reject}) => reject(new Error("access_cancelled")));
  }

  function logout() {
    session = null;
    sessionStorage.removeItem(STORAGE_KEY);
    location.reload();
  }

  window.LYKOS_HUB_ACCESS = {
    getSession: () => session,
    logout,
    requestAccess: () => {
      if (session?.token) return Promise.resolve(session);
      if (!gate) mount(false);
      return new Promise((resolve, reject) => accessWaiters.push({resolve, reject}));
    },
  };

  async function validate(value) {
    const response = await fetch(`${API}/state`, {
      cache:"no-store",
      credentials:"omit",
      headers:{Authorization:`Bearer ${value.token}`},
      signal:AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("session_invalid");
    return value;
  }

  function renderDots() {
    gate?.querySelectorAll(".lykos-access-dots span").forEach((dot, index) => dot.classList.toggle("is-filled", index < code.length));
    const submit = gate?.querySelector(".lykos-access-submit");
    if (submit) submit.disabled = busy || code.length !== 4;
  }

  function showMessage(message) {
    const target = gate?.querySelector(".lykos-access-message");
    if (target) target.textContent = message;
  }

  function addDigit(digit) {
    if (busy || code.length >= 4) return;
    code += digit;
    renderDots();
    if (code.length === 4) void submit();
  }

  function erase(all = false) {
    if (busy) return;
    code = all ? "" : code.slice(0, -1);
    showMessage("");
    renderDots();
  }

  async function submit() {
    if (busy || code.length !== 4) return;
    busy = true;
    gate?.querySelectorAll("button").forEach(button => {button.disabled = true;});
    showMessage("Vérification en cours…");
    try {
      const response = await fetch(`${API}/session`, {
        method:"POST",
        cache:"no-store",
        credentials:"omit",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({code}),
        signal:AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        showMessage(response.status === 401 ? "Code incorrect." : response.status === 429 ? "Trop de tentatives. Réessayez dans quelques minutes." : "Accès momentanément indisponible.");
        code = "";
        return;
      }
      const value = await response.json();
      if (typeof value.token !== "string" || !Number.isFinite(value.expiresAt)) throw new Error("session_invalid");
      await validate(value);
      unlock(value);
    } catch {
      showMessage("Connexion impossible pour le moment. Réessayez.");
      code = "";
    } finally {
      busy = false;
      gate?.querySelectorAll("button").forEach(button => {button.disabled = false;});
      renderDots();
    }
  }

  function mount(waiting = false) {
    document.documentElement.classList.add("lykos-access-locked");
    gate = document.createElement("section");
    gate.className = `lykos-access-gate${waiting ? " lykos-access-waiting" : ""}`;
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "lykos-access-title");
    gate.innerHTML = `<div class="lykos-access-card">
      <h1 id="lykos-access-title" class="lykos-access-sr-only">Accès au Performance Hub</h1>
      <div class="lykos-access-brand"><img src="${BRAND_LOGO}" alt="Logo Lykos Futsal Club"><strong>PERFORMANCE HUB</strong></div>
      <p class="lykos-access-intro">${ON_DEMAND ? "Cette action est réservée à la direction. Composez le code du club pour continuer." : "Composez le code du club pour ouvrir le Performance Hub et l’ensemble de ses espaces."}</p>
      <div class="lykos-access-dots" aria-label="Code à quatre chiffres"><span></span><span></span><span></span><span></span></div>
      <div class="lykos-access-keypad" aria-label="Clavier numérique"></div>
      <button class="lykos-access-submit" type="button" disabled>${ON_DEMAND ? "Continuer" : "Ouvrir le Performance Hub"}</button>
      ${ON_DEMAND ? '<button class="lykos-access-cancel" type="button">Annuler</button>' : ""}
      <p class="lykos-access-message" role="status">${waiting ? "Vérification de votre accès…" : ""}</p>
    </div>`;
    const keypad = gate.querySelector(".lykos-access-keypad");
    ["1","2","3","4","5","6","7","8","9","C","0","⌫"].forEach(value => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = value;
      button.setAttribute("aria-label", value === "C" ? "Effacer le code" : value === "⌫" ? "Effacer le dernier chiffre" : `Chiffre ${value}`);
      button.addEventListener("click", () => value === "C" ? erase(true) : value === "⌫" ? erase() : addDigit(value));
      keypad.append(button);
    });
    gate.querySelector(".lykos-access-submit").addEventListener("click", () => void submit());
    gate.querySelector(".lykos-access-cancel")?.addEventListener("click", closeGate);
    document.body.append(gate);
    if (!waiting) keypad.querySelector("button")?.focus();
    document.addEventListener("keydown", event => {
      if (!gate || busy || event.altKey || event.ctrlKey || event.metaKey) return;
      if (/^[0-9]$/.test(event.key)) {event.preventDefault(); addDigit(event.key);}
      else if (event.key === "Backspace") {event.preventDefault(); erase();}
      else if (event.key === "Escape") {event.preventDefault(); erase(true);}
      else if (event.key === "Enter") {event.preventDefault(); void submit();}
    });
  }

  async function start() {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    if (ON_DEMAND) document.documentElement.classList.add("lykos-access-granted");
    const stored = readStoredSession();
    if (!stored) {
      if (!ON_DEMAND) mount(false);
      return;
    }
    if (!ON_DEMAND) mount(true);
    try {
      await validate(stored);
      unlock(stored);
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
      if (ON_DEMAND) return;
      gate?.classList.remove("lykos-access-waiting");
      showMessage("Votre accès a expiré. Composez à nouveau le code.");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => void start(), {once:true});
  else void start();
})();
