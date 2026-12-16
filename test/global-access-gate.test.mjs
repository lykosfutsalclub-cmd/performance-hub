import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [home, fiveManager, estaff, gate, gateStyles, teamHome] = await Promise.all([
  readFile(new URL("index.html", root), "utf8"),
  readFile(new URL("five-manager/index.html", root), "utf8"),
  readFile(new URL("estaff/index.html", root), "utf8"),
  readFile(new URL("access-gate.js", root), "utf8"),
  readFile(new URL("access-gate.css", root), "utf8"),
  readFile(new URL("estaff/assets/team-home.js", root), "utf8"),
]);

test("le Performance Hub et Five Manager s’ouvrent sans code", () => {
  assert.doesNotMatch(home, /access-gate\.(?:js|css)/);
  assert.doesNotMatch(fiveManager, /access-gate\.(?:js|css)/);
});

test("le eStaff réserve le code aux actions sensibles", () => {
  assert.match(estaff, /data-mode="on-demand"/);
  assert.doesNotMatch(estaff, /hub-session-bridge\.js|assets\/estaff\.js/);
  assert.match(estaff, /team-home\.js\?v=20261216-open-entry-v2/);
  assert.match(gate, /requestAccess/);
  assert.match(gate, /access_cancelled/);
  assert.match(gate, /ON_DEMAND\) document\.documentElement\.classList\.add\("lykos-access-granted"\)/);
  assert.match(teamHome, /authenticated=true/);
  assert.match(teamHome, /requestAccess/);
});

test("le code n’est ni enregistré ni publié dans les fichiers", () => {
  assert.doesNotMatch(gate, /9102|2019/);
  assert.doesNotMatch(gate, /(?:local|session)Storage\.setItem\([^,]+,\s*code/);
  assert.match(gate, /Authorization:`Bearer \$\{value\.token\}`/);
  assert.match(gate, /Trop de tentatives/);
});

test("la session vérifiée reste disponible uniquement pour les actions privées", () => {
  assert.match(gate, /lykos_performance_hub_tab_session_v2/);
  assert.match(gate, /sessionStorage\.setItem/);
  assert.doesNotMatch(gate, /localStorage\.setItem/);
  assert.match(gate, /\/state/);
  assert.match(gate, /lykos:hub-session/);
  assert.match(teamHome, /LYKOS_HUB_ACCESS/);
  assert.match(teamHome, /establishPrivateSession/);
  assert.match(teamHome, /loadPrivateScripts/);
  assert.doesNotMatch(teamHome, /requestSubmit|Clavier numérique/);
});

test("l’accueil reprend strictement la typographie et le cadrage du PH", () => {
  assert.match(gate, /PERFORMANCE HUB/);
  assert.match(gate, /logo-lykos-intro-integral-2026\.png/);
  assert.doesNotMatch(gate, /Bienvenue\.|LYKOS FUTSAL CLUB/);
  assert.match(gate, /class="lykos-access-sr-only">Accès au Performance Hub/);
  assert.match(gateStyles, /\.lykos-access-brand img \{[\s\S]*width: clamp\(112px, 30vw, 138px\);/);
  assert.match(gateStyles, /\.lykos-access-brand img \{[\s\S]*margin: 0;/);
  assert.match(gateStyles, /\.lykos-access-brand img \{[\s\S]*padding: 0;/);
  assert.match(gateStyles, /\.lykos-access-brand img \{[\s\S]*object-fit: contain;/);
  assert.match(gateStyles, /\.lykos-access-brand strong \{[\s\S]*font-family: "OMMarseille";/);
  assert.doesNotMatch(gateStyles.match(/\.lykos-access-brand strong \{[\s\S]*?\}/)?.[0] || "", /Georgia|Times New Roman/);
});
