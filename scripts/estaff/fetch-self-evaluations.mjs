import { writeFile } from "node:fs/promises";

const endpoint = "https://lykos-estaff-service.lykosfutsalclub.workers.dev/api/estaff/worker/metron-self-evaluations";
const token = process.env.SPORTEASY_PROXY_TOKEN;
if (!token) throw new Error("Identité GitHub de synchronisation absente.");

const response = await fetch(endpoint, {
  headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  redirect: "error",
  signal: AbortSignal.timeout(30000),
});
if (!response.ok) throw new Error(`Lecture privée des autoévaluations indisponible (${response.status}).`);

const { evaluations } = await response.json();
if (!Array.isArray(evaluations)) throw new Error("Format des autoévaluations invalide.");
await writeFile(new URL("../../data/private/sporteasy/self-evaluations.json", import.meta.url), JSON.stringify(evaluations), { mode: 0o600 });
console.log(`${evaluations.length} autoévaluation(s) récupérée(s) pour le calcul privé.`);
