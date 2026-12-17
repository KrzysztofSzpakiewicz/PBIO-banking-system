/**
 * Linter bezpieczeństwa: Semgrep z oficjalnymi regułami semgrep/semgrep-rules.
 *
 *   npm run security:lint
 *   npm run security:lint -- --json-output=wynik.json   (dodatkowe opcje dla Semgrepa)
 *
 * Wersja Semgrepa jest przypięta w requirements-security.txt, a wersja reguł – poniżej
 * (RULES_COMMIT). Dzięki temu ten sam kod daje ten sam wynik lokalnie i w CI.
 * Kod wyjścia: 0 – brak zgłoszeń, 1 – są zgłoszenia, inny – błąd uruchomienia.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RULES_REPO = "https://github.com/semgrep/semgrep-rules.git";
const RULES_COMMIT = "bcee624f7732fd29d7fea9a3256a4aa9d3a9bbe3"; // 2026-12-14

// Z tych katalogów używane są wyłącznie podkatalogi "security" (bez reguł stylu, i18n itp.).
const SECURITY_RULES = [
  "javascript",
  "typescript",
  "bash",
  "dockerfile",
  "yaml/docker-compose",
  "yaml/github-actions",
];
// Te katalogi są używane w całości: wykrywanie sekretów zapisanych w kodzie.
const FULL_RULES = ["generic/secrets"];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RULES_DIR = path.join(ROOT, ".semgrep-rules");

function fail(message) {
  console.error(message);
  process.exit(2);
}

function git(...args) {
  const { status, error } = spawnSync("git", ["-C", RULES_DIR, ...args], { stdio: "inherit" });
  if (error || status !== 0) fail(`Nie udało się pobrać reguł Semgrepa (git ${args[0]}).`);
}

function hasPinnedRules() {
  // HEAD wskazuje na ten commit dopiero po checkout, więc przerwane pobieranie zostanie powtórzone.
  // --git-dir: bez tego git w pustym katalogu odczytałby HEAD głównego repozytorium.
  const { stdout } = spawnSync("git", ["--git-dir", path.join(RULES_DIR, ".git"), "rev-parse", "HEAD"], {
    encoding: "utf8",
  });
  return stdout?.trim() === RULES_COMMIT;
}

function downloadRules() {
  if (hasPinnedRules()) return;
  console.log(`Pobieranie reguł Semgrepa (${RULES_COMMIT.slice(0, 7)})…`);
  rmSync(RULES_DIR, { recursive: true, force: true });
  mkdirSync(RULES_DIR, { recursive: true });
  git("init", "--quiet");
  // Na dysk trafiają tylko potrzebne katalogi, a nie reguły dla wszystkich języków.
  git("sparse-checkout", "set", ...SECURITY_RULES, ...FULL_RULES);
  git("fetch", "--quiet", "--depth", "1", RULES_REPO, RULES_COMMIT);
  git("checkout", "--quiet", "--force", "FETCH_HEAD");
}

function findSecurityDirs(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.name === "security" ? [full] : findSecurityDirs(full);
    });
}

function hasSemgrep() {
  return !spawnSync("semgrep", ["--help"], { stdio: "ignore" }).error;
}

// Na Windowsie pip często instaluje programy w katalogu Scripts, którego nie ma w PATH.
// Pytamy więc Pythona o jego katalogi i dopisujemy je do PATH na czas działania skryptu.
function addPythonScriptsToPath() {
  const code =
    "import sysconfig as s; print(s.get_path('scripts')); print(s.get_path('scripts', s.get_preferred_scheme('user')))";
  for (const python of ["python", "py", "python3"]) {
    const { status, stdout } = spawnSync(python, ["-c", code], { encoding: "utf8" });
    if (status !== 0) continue;
    const dirs = stdout.split(/\r?\n/).filter(Boolean);
    process.env.PATH = [...dirs, process.env.PATH].join(path.delimiter);
    if (hasSemgrep()) return;
  }
}

// Sprawdzenie przed pobieraniem reguł, żeby brak Semgrepa był widoczny od razu.
if (!hasSemgrep()) addPythonScriptsToPath();
if (!hasSemgrep()) {
  fail("Nie znaleziono Semgrepa. Zainstaluj go: python -m pip install -r requirements-security.txt");
}

downloadRules();

const configs = [
  ...SECURITY_RULES.flatMap((dir) => findSecurityDirs(path.join(RULES_DIR, dir))),
  ...FULL_RULES.map((dir) => path.join(RULES_DIR, dir)),
].flatMap((dir) => ["--config", path.relative(ROOT, dir)]);

const { status, error } = spawnSync(
  "semgrep",
  ["scan", "--error", "--metrics=off", "--disable-version-check", ...configs, ...process.argv.slice(2), "."],
  { cwd: ROOT, stdio: "inherit", env: { ...process.env, PYTHONUTF8: "1" } },
);

if (error) fail(`Nie udało się uruchomić Semgrepa: ${error.message}`);
process.exit(status ?? 2);
