import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { assertPublicationQuality } from "./lib/publication-quality-gate.mjs";
import { buildPublicPlayerIdMap } from "../../src/privacy/public-identifiers.mjs";

const root = new URL("../../", import.meta.url);
const privateRoot = new URL("data/private/sporteasy/", root);
const sourceFile = fileURLToPath(new URL("player-secondary-statistics.json", privateRoot));
const matchAuditFile = fileURLToPath(new URL("match-audit-report.json", privateRoot));
const secondaryAuditFile = fileURLToPath(new URL("player-secondary-audit-report.json", privateRoot));
const primaryFiles = ["players-repository.json", "statistics-repository.json", "match-repository.json"]
  .map((name) => fileURLToPath(new URL(name, privateRoot)));
const outputs = [
  fileURLToPath(new URL("player-secondary-data.js", root)),
  fileURLToPath(new URL("github-pages/player-secondary-data.js", root)),
];

function publicPartner(partner) {
  if (!partner) return null;
  return {
    playerId: partner.playerId,
    playerName: partner.playerName,
    matchesTogether: partner.matchesTogether,
    winsTogether: partner.winsTogether,
    drawsTogether: partner.drawsTogether,
    lossesTogether: partner.lossesTogether,
    winRate: partner.winRate,
    lossRate: partner.lossRate,
    playerContributionsPerGame: partner.playerContributionsPerGame,
  };
}

function publicAnalytics(analytics) {
  return {
    primary: analytics.primary,
    creation: analytics.creation,
    finishing: analytics.finishing,
    offensive: analytics.offensive,
    defensive: analytics.defensive,
    teamContext: analytics.teamContext,
    collective: {
      bestWinningPartner: publicPartner(analytics.collective.bestWinningPartner),
      worstLosingPartner: publicPartner(analytics.collective.worstLosingPartner),
      bestOffensivePartner: publicPartner(analytics.collective.bestOffensivePartner),
      worstOffensivePartner: publicPartner(analytics.collective.worstOffensivePartner),
      favoriteLineup: analytics.collective.favoriteLineup,
      favoriteLineupCandidateCount: analytics.collective.favoriteLineupCandidateCount,
      favoriteLineupComplete: analytics.collective.favoriteLineupComplete,
      favoriteLineupFallbackCount: analytics.collective.favoriteLineupFallbackCount,
      averageMatchesTogether: analytics.collective.averageMatchesTogether,
      favoriteLineupAverageMatches: analytics.collective.favoriteLineupAverageMatches,
      favoriteLineupMinimumMatches: analytics.collective.favoriteLineupMinimumMatches,
      minimumMatchesTogether: analytics.collective.minimumMatchesTogether,
      sampleRule: analytics.collective.sampleRule,
    },
    rankings: analytics.rankings,
    performance: analytics.performance,
  };
}

const [repository, matchAudit, secondaryAudit, ...primaryRepositories] = await Promise.all([
  sourceFile,
  matchAuditFile,
  secondaryAuditFile,
  ...primaryFiles,
].map(async (file) => JSON.parse(await readFile(file, "utf8"))));
assertPublicationQuality({ matchAudit, secondaryAudit, secondaryRepository: repository, primaryRepositories });
const playersRepository = primaryRepositories[0];
const publicPlayerIds = buildPublicPlayerIdMap(playersRepository.players);

function replacePlayerIdentifiers(value) {
  if (Array.isArray(value)) return value.map(replacePlayerIdentifiers);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [
      publicPlayerIds.get(key) ?? key,
      replacePlayerIdentifiers(item),
    ]));
  }
  return typeof value === "string" ? publicPlayerIds.get(value) ?? value : value;
}

const payload = {
  generatedAt: repository.metadata.generatedAt,
  formulaVersion: repository.metadata.formulaVersion,
  ratingSystem: repository.metadata.ratingSystem,
  calendarYearAwards: repository.calendarYearAwards,
  primeByPlayer: Object.fromEntries(Object.entries(repository.primeByPlayer ?? {}).map(
    ([id, { month, year, monthNumber, matches, rating }]) => [id, { month, year, monthNumber, matches, rating }],
  )),
  periods: Object.fromEntries(Object.entries(repository.periods).map(([periodKey, period]) => [
    periodKey,
    {
      matchCount: period.matchCount,
      matchesWithCompleteScore: period.matchesWithCompleteScore,
      players: Object.fromEntries(Object.entries(period.players).map(([playerId, analytics]) => [
        playerId,
        publicAnalytics(analytics),
      ])),
    },
  ])),
  calendarYears: Object.fromEntries(Object.entries(repository.calendarYears ?? {}).map(([year, period]) => [
    year,
    {
      year: period.year,
      minimumMatches: period.minimumMatches,
      matchCount: period.matchCount,
      playerAppearanceCount: period.playerAppearanceCount,
      eligiblePlayerCount: period.eligiblePlayerCount,
      ratedPlayerCount: period.ratedPlayerCount,
      reconciliation: period.reconciliation,
      players: Object.fromEntries(Object.entries(period.players).map(([playerId, analytics]) => [
        playerId,
        publicAnalytics(analytics),
      ])),
    },
  ])),
};

const javascript = `window.LYKOS_SECONDARY_STATS = ${JSON.stringify(replacePlayerIdentifiers(payload))};\n`;
await Promise.all(outputs.map((output) => writeFile(output, javascript, "utf8")));
console.log("Statistiques secondaires publiques générées sans données de traçage privées.");
console.log(`- Taille : ${Buffer.byteLength(javascript)} octets`);
console.log("- Cible : dépôt public GitHub Pages de référence");
