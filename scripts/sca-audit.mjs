/**
 * Skanowanie zależności (SCA): npm audit dla server, client i admin.
 *
 *   npm run security:sca
 *   npm run security:sca -- --report   (pełny wynik npm audit, np. do raportu)
 *
 * Próg niepowodzenia (kod wyjścia 1):
 *   - zależności produkcyjne (trafiają do obrazów Dockera): podatność od poziomu "moderate",
 *   - zależności deweloperskie (lint, testy, build): podatność od poziomu "high".
 * Podatności deweloperskie poniżej progu są wypisywane, ale nie przerywają skanu.
 * Kod wyjścia: 0 – w normie, 1 – przekroczony próg, 2 – błąd uruchomienia npm audit.
 */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROJECTS = ["server", "client", "admin"];
const LEVELS = ["info", "low", "moderate", "high", "critical"];
const THRESHOLD = { produkcyjne: "moderate", deweloperskie: "high" };
// Bez powłoki (shell): npm uruchamiamy przez Node.js i jego skrypt npm-cli.js. Ścieżkę podaje npm
// w zmiennej npm_execpath (przy `npm run`); poza npm szukamy go obok node.exe (Windows) lub używamy `npm`.
const npmCli =
  process.env.npm_execpath ?? path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
const [npm, npmPrefix] = existsSync(npmCli) ? [process.execPath, [npmCli]] : ["npm", []];
const fullReport = process.argv.includes("--report");

function audit(project, omitDev) {
  const args = ["audit", "--json", ...(omitDev ? ["--omit=dev"] : [])];
  const { stdout, error, status } = spawnSync(npm, [...npmPrefix, ...args], {
    cwd: path.join(ROOT, project),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  let json;
  try {
    json = JSON.parse(stdout);
  } catch {
    json = null;
  }
  // Kod 1 oznacza po prostu znalezione podatności; błąd to brak poprawnego JSON-a lub pole "error".
  if (error || !json || json.error || json.metadata === undefined) {
    console.error(`Nie udało się wykonać npm audit w ${project} (kod ${status}): ${error?.message ?? stdout}`);
    process.exit(2);
  }
  return json;
}

const atLeast = (severity, min) => LEVELS.indexOf(severity) >= LEVELS.indexOf(min);

function describe(vuln) {
  const advisories = [...new Set(vuln.via.filter((v) => typeof v === "object").map((v) => v.url.split("/").pop()))];
  const fix = vuln.fixAvailable ? "poprawka dostępna" : "brak poprawki";
  return `  - ${vuln.name} [${vuln.severity}] ${advisories.join(", ") || "(przez zależność)"} – ${fix}`;
}

let failed = false;
for (const project of PROJECTS) {
  const production = audit(project, true);
  const all = audit(project, false);
  const prodNames = new Set(Object.keys(production.vulnerabilities));
  console.log(`\n== ${project} ==`);
  console.log(`  wszystkie zależności: ${JSON.stringify(all.metadata.vulnerabilities)}`);
  console.log(`  produkcyjne:          ${JSON.stringify(production.metadata.vulnerabilities)}`);

  for (const vuln of Object.values(all.vulnerabilities)) {
    const kind = prodNames.has(vuln.name) ? "produkcyjne" : "deweloperskie";
    const over = atLeast(vuln.severity, THRESHOLD[kind]);
    if (over) failed = true;
    if (over || fullReport) console.log(`${over ? "BŁĄD" : "info"} (${kind}) ${describe(vuln).trim()}`);
  }
}

console.log(
  failed
    ? "\nSCA: przekroczono próg (produkcyjne >= moderate, deweloperskie >= high)."
    : "\nSCA: brak podatności powyżej progu (produkcyjne >= moderate, deweloperskie >= high).",
);
process.exit(failed ? 1 : 0);
