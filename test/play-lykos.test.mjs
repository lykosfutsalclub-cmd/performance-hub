import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [home, page, script, styles] = await Promise.all([
  readFile(new URL("index.html", root), "utf8"),
  readFile(new URL("play-lykos/index.html", root), "utf8"),
  readFile(new URL("play-lykos/play-lykos.js", root), "utf8"),
  readFile(new URL("play-lykos/play-lykos.css", root), "utf8"),
]);

test("Play Lykos est proposé à côté de Five Manager", () => {
  assert.match(home, /class="lykos-experience-launches"/);
  assert.match(home, /class="lykos-manager-launch" href="\.\/five-manager\/"/);
  assert.match(home, /class="lykos-play-launch" href="\.\/play-lykos\/"/);
  assert.match(home, /play-lykos\/logo-play-lykos\.png/);
  assert.match(page, /Retour au Performance Hub/);
  assert.match(page, /logo-play-lykos\.png/);
  assert.match(page, /play-lykos\.css\?v=20261205-logo-integral-v2/);
  assert.match(page, /object-fit:contain;transform:none/);
});

test("le jeu propose plusieurs niveaux et une vraie boucle de quiz", () => {
  for (const level of ["louveteau", "meute", "alpha", "legende", "mixte", "hardcore", "all20", "all50", "records20"]) {
    assert.match(page, new RegExp(`data-level="${level}"`));
  }
  assert.match(script, /const questions = \[/);
  assert.ok((script.match(/q\('/g) || []).length >= 25);
  assert.match(script, /function answer/);
  assert.match(script, /function finish/);
  assert.match(script, /\.slice\(0,4\)/);
  assert.match(script, /'ABCD'\[i\]\|\|''/);
  assert.match(script, /localStorage\.getItem\('lykos_play_best'\)/);
  assert.match(script, /hardcore:10/);
  assert.match(script, /all20:20/);
  assert.match(script, /all50:50/);
  assert.match(script, /records20:20/);
  assert.match(script, /absolute-season-/);
  assert.match(script, /function rotatingDeck/);
  assert.match(script, /lykos_play_rotation_/);
  assert.match(script, /fresh,\.\.\.recentFallback/);
});

test("les questions vivantes s'appuient sur les données du PH", () => {
  assert.match(page, /\.\.\/team-data\.js/);
  assert.match(page, /\.\.\/pantheon-data\.js/);
  assert.match(script, /LYKOS_TEAM_STATS/);
  assert.match(script, /LYKOS_PANTHEON_STATS/);
  assert.match(script, /scoreDistribution/);
  assert.match(script, /recordScopes/);
  assert.match(script, /buildArchiveQuestions/);
  assert.match(script, /team\.seasons/);
  assert.match(script, /Archives mensuelles/);
  assert.match(script, /Histoire des matchs/);
  assert.match(script, /Records absolus/);
  assert.match(script, /function leaders/);
  assert.match(script, /bestValue<=0/);
  assert.match(script, /tied\.length===1/);
});

test("l'expérience est accessible et adaptée au mobile", () => {
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /aria-label="Choisir une difficulté"/);
  assert.match(styles, /@media\(max-width:680px\)/);
  assert.match(styles, /touch-action:manipulation/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /play-brand-logo[^}]*background:transparent/);
  assert.match(styles, /play-brand-logo img[^}]*object-fit:contain;[^}]*transform:none/);
});
