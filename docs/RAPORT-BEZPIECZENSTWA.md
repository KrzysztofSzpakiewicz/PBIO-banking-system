# Raport z kontroli bezpieczeństwa – System bankowy PBIO (etap 5)

## 1. Linter bezpieczeństwa (Semgrep)

| | |
|---|---|
| **Data** | 17.12.2026 |
| **Narzędzie** | Semgrep 1.189.0, reguły `semgrep-rules` (commit `bcee624`) |
| **Polecenie** | `npm run security:lint` |
| **Przed poprawkami** | 7 zgłoszeń – [pełny wynik](security/semgrep-przed-poprawkami.txt) (`develop`, commit `85f9c70`) |
| **Po poprawkach** | 0 zgłoszeń: 5 poprawionych, 2 uzasadnione fałszywe alarmy |

Numery linii dotyczą kodu przed poprawkami. Identyfikatory podano bez wspólnego początku `semgrep-rules.`.

| Nr | Narzędzie | Identyfikator | Miejsce | Opis ryzyka | Decyzja | Weryfikacja |
|---|---|---|---|---|---|---|
| 1–4 | Semgrep | `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml:21`, `24`, `61`, `64` | Tag `v4` można przestawić na inny kod. Po przejęciu repozytorium akcji potok uruchomiłby złośliwy kod. | **Poprawka:** `actions/checkout` i `actions/setup-node` przypięte do pełnego SHA wersji v4.4.0 | Ponowny skan nie zgłasza problemu |
| 5 | Semgrep | `javascript.lang.security.audit.unsafe-formatstring` | `server/src/app.js:55` | Ścieżka żądania była częścią formatu `console.error`. Adres zawierający `%s` zniekształcał wpis w logu. | **Poprawka:** stały format, a metoda i ścieżka przekazane jako argumenty | Ponowny skan nie zgłasza problemu; dla ścieżki z `%s` wpis w logu jest poprawny |
| 6 | Semgrep | `javascript.express.security.audit.express-check-csurf-middleware-usage` | `server/src/app.js:27` | Bez ochrony CSRF obca strona mogłaby wykonać operację w imieniu zalogowanego użytkownika. | **Uzasadniony fałszywy alarm:** API nie ma jeszcze logowania, sesji ani ciasteczek. Do ponownej oceny razem z uwierzytelnianiem (#20). | Przegląd `server/src`: brak obsługi ciasteczek i sesji. Wyciszone tylko to zgłoszenie (`nosemgrep` z identyfikatorem reguły) |
| 7 | Semgrep | `javascript.lang.security.audit.sqli.node-postgres-sqli` | `server/src/db/pool.js:23` | Sklejanie danych użytkownika z zapytaniem umożliwia SQL injection. | **Uzasadniony fałszywy alarm:** funkcja `query(text, params)` niczego nie skleja, przekazuje zapytanie i osobno jego parametry. | Przegląd zapytań w `server/src`: żadne nie zawiera danych użytkownika. Wyciszone tylko to zgłoszenie (`nosemgrep` z identyfikatorem reguły) |

Wyciszone zgłoszenia można wyświetlić poleceniem `npm run security:lint -- --disable-nosem` – pokazuje ono dokładnie zgłoszenia 6 i 7.

## 2. Skanowanie zależności (SCA, `npm audit`)

| | |
|---|---|
| **Data** | 20.12.2026 (pierwotny skan: `develop`, 17.12.2026) |
| **Narzędzie** | `npm audit` (npm 11, Node.js 24) |
| **Polecenie** | `npm run security:sca` |
| **Przed poprawkami** | `server`: 0; `client` i `admin`: po 9 (1 krytyczna, 8 średnich) – [pełny wynik](security/npm-audit-przed-poprawkami.txt) |
| **Po poprawkach** | 0 podatności w `server`, `client` i `admin` |

Wszystkie zgłoszenia dotyczą `client` i `admin` (identyczne w obu). Poprawka: `npm audit fix` (zmiana tylko w `package-lock.json`, bez zmiany zakresów w `package.json`).

| Nr | Narzędzie | Identyfikator | Miejsce | Opis ryzyka | Decyzja | Weryfikacja |
|---|---|---|---|---|---|---|
| 8 | npm audit | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f (krytyczna) | `cross-spawn` 7.0.0–7.1.0 (zależność deweloperska) w `client`, `admin` | Wstrzyknięcie polecenia lub argumentu przy uruchamianiu procesów na Windowsie. Pakiet jest tylko w narzędziach deweloperskich, więc nie trafia do obrazów produkcyjnych, ale dotyczy komputerów programistów. | **Aktualizacja biblioteki** do wersji spoza zakresu podatnego | Ponowny `npm audit`: 0 podatności |
| 9 | npm audit | GHSA-rfgr-cjwv-66j6 (średnia) | `semver` (także produkcyjnie, przez `sharp` w Next.js) w `client`, `admin` | Atak typu ReDoS: specjalnie przygotowany ciąg wersji może obciążyć procesor. | **Aktualizacja biblioteki** do `semver` 7.8.6 | Ponowny `npm audit` (także `--omit=dev`): 0 podatności |
| 10–16 | npm audit | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 (średnia) | `minimatch` 7.0.0–11.0.7 oraz zależne `@typescript-eslint/*` i `typescript-eslint` (zależności deweloperskie) w `client`, `admin` | Odmowa usługi przez nadmierne zużycie zasobów przy wzorcach glob oraz niepoprawne wyniki `minimatch.escape()`. Tylko narzędzia lintera. | **Aktualizacja biblioteki** (`minimatch` 11.0.19 i zgodne wersje `typescript-eslint`) | Ponowny `npm audit`: 0 podatności; `npm run lint`, `tsc --noEmit`, `npm run build` i `npm test` przechodzą |

Weryfikacja ciągła: `npm run security:sca` kończy się kodem 0, a od #36 uruchamia się w CI.
