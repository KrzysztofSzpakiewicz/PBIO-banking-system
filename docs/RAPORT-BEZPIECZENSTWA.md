# Raport z kontroli bezpieczeństwa – System bankowy PBIO (etap 5)

Raport obejmuje wszystkie 16 zgłoszeń: 7 z lintera bezpieczeństwa (Semgrep) i 9 ze skanowania zależności (`npm audit`).

| Decyzja | Liczba | Zgłoszenia |
|---|---|---|
| Poprawka w kodzie lub konfiguracji | 5 | 1–5 |
| Uzasadniony fałszywy alarm (wyciszony pojedynczo) | 2 | 6–7 |
| Aktualizacja biblioteki | 9 | 8–16 |

**Stan końcowy:** ponowny skan gałęzi `develop` (commit `838c722`) 26.12.2026 – Semgrep: 0 zgłoszeń, `npm audit`: 0 podatności w `server`, `client` i `admin`.

## 1. Linter bezpieczeństwa (Semgrep)

| | |
|---|---|
| **Data** | 17.12.2026 |
| **Narzędzie** | Semgrep 1.189.0, reguły `semgrep-rules` (commit `bcee624`) |
| **Polecenie** | `npm run security:lint` |
| **Przed poprawkami** | 7 zgłoszeń – [pełny wynik](https://github.com/KrzysztofSzpakiewicz/PBIO-banking-system/blob/develop/docs/security/semgrep-przed-poprawkami.txt) (`develop`, commit `85f9c70`) |
| **Po poprawkach** | 0 zgłoszeń: 5 poprawionych, 2 uzasadnione fałszywe alarmy |

Numery linii dotyczą kodu przed poprawkami. Identyfikatory podano bez wspólnego początku `semgrep-rules.`.

| Nr | Narzędzie | Identyfikator | Miejsce | Opis ryzyka | Decyzja | Weryfikacja |
|---|---|---|---|---|---|---|
| 1 | Semgrep | `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml:21` (`actions/checkout`, zadanie `tests`) | Tag `v4` można przestawić na inny kod. Po przejęciu repozytorium akcji potok uruchomiłby złośliwy kod. | **Poprawka:** `actions/checkout` przypięte do pełnego SHA wersji v4.4.0 | Ponowny skan nie zgłasza problemu |
| 2 | Semgrep | `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml:24` (`actions/setup-node`, zadanie `tests`) | Tag `v4` można przestawić na inny kod. Po przejęciu repozytorium akcji potok uruchomiłby złośliwy kod. | **Poprawka:** `actions/setup-node` przypięte do pełnego SHA wersji v4.4.0 | Ponowny skan nie zgłasza problemu |
| 3 | Semgrep | `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml:61` (`actions/checkout`, zadanie `web`) | Tag `v4` można przestawić na inny kod. Po przejęciu repozytorium akcji potok uruchomiłby złośliwy kod. | **Poprawka:** `actions/checkout` przypięte do pełnego SHA wersji v4.4.0 | Ponowny skan nie zgłasza problemu |
| 4 | Semgrep | `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml:64` (`actions/setup-node`, zadanie `web`) | Tag `v4` można przestawić na inny kod. Po przejęciu repozytorium akcji potok uruchomiłby złośliwy kod. | **Poprawka:** `actions/setup-node` przypięte do pełnego SHA wersji v4.4.0 | Ponowny skan nie zgłasza problemu |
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
| **Przed poprawkami** | `server`: 0; `client` i `admin`: po 9 (1 krytyczna, 8 średnich) – [pełny wynik](https://github.com/KrzysztofSzpakiewicz/PBIO-banking-system/blob/develop/docs/security/npm-audit-przed-poprawkami.txt) |
| **Po poprawkach** | 0 podatności w `server`, `client` i `admin` |

Wszystkie zgłoszenia dotyczą `client` i `admin` (identyczne w obu, z tymi samymi wersjami). W kolumnie „Miejsce” podano wersje zainstalowane przed poprawką. Poprawka: `npm audit fix` (zmiana tylko w `package-lock.json`, bez zmiany zakresów w `package.json`).

| Nr | Narzędzie | Identyfikator | Miejsce | Opis ryzyka | Decyzja | Weryfikacja |
|---|---|---|---|---|---|---|
| 8 | npm audit | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f (krytyczna) | `cross-spawn` 7.0.6 (deweloperska) | Wstrzyknięcie polecenia lub argumentu przy uruchamianiu procesów na Windowsie. Pakiet jest tylko w narzędziach deweloperskich, więc nie trafia do obrazów produkcyjnych, ale dotyczy komputerów programistów. | **Aktualizacja biblioteki** do 7.1.2 | Ponowny `npm audit`: 0 podatności |
| 9 | npm audit | GHSA-rfgr-cjwv-66j6 (średnia) | `semver` 7.8.5 (także produkcyjnie, przez `sharp` w Next.js) i 6.3.1 (deweloperska) | Atak typu ReDoS: specjalnie przygotowany zakres wersji może obciążyć procesor. | **Aktualizacja biblioteki** do 7.8.6 i 6.3.2 | Ponowny `npm audit` (także `--omit=dev`): 0 podatności |
| 10 | npm audit | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 (średnia) | `minimatch` 10.2.6 (deweloperska) | Odmowa usługi przez nadmierne zużycie zasobów przy wzorcach glob oraz niepoprawne wyniki `minimatch.escape()`. | **Aktualizacja biblioteki** do 11.0.19 | Ponowny `npm audit`: 0 podatności |
| 11 | npm audit | jak nr 10 – brak własnego identyfikatora, podatność przez zależność (średnia) | `@typescript-eslint/typescript-estree` 8.72.0 (deweloperska) | Ryzyko z nr 10, odziedziczone przez `minimatch`. Dotyczy tylko narzędzi lintera. | **Aktualizacja biblioteki** do 8.76.0 | Ponowny `npm audit`: 0 podatności; `npm run lint` przechodzi w CI |
| 12 | npm audit | jak nr 10 – brak własnego identyfikatora, podatność przez zależność (średnia) | `@typescript-eslint/parser` 8.72.0 (deweloperska) | Ryzyko z nr 10, odziedziczone przez `typescript-estree`. Dotyczy tylko narzędzi lintera. | **Aktualizacja biblioteki** do 8.76.0 | Ponowny `npm audit`: 0 podatności; `npm run lint` przechodzi w CI |
| 13 | npm audit | jak nr 10 – brak własnego identyfikatora, podatność przez zależność (średnia) | `@typescript-eslint/utils` 8.72.0 (deweloperska) | Ryzyko z nr 10, odziedziczone przez `typescript-estree`. Dotyczy tylko narzędzi lintera. | **Aktualizacja biblioteki** do 8.76.0 | Ponowny `npm audit`: 0 podatności; `npm run lint` przechodzi w CI |
| 14 | npm audit | jak nr 10 – brak własnego identyfikatora, podatność przez zależność (średnia) | `@typescript-eslint/type-utils` 8.72.0 (deweloperska) | Ryzyko z nr 10, odziedziczone przez `typescript-estree` i `utils`. Dotyczy tylko narzędzi lintera. | **Aktualizacja biblioteki** do 8.76.0 | Ponowny `npm audit`: 0 podatności; `npm run lint` przechodzi w CI |
| 15 | npm audit | jak nr 10 – brak własnego identyfikatora, podatność przez zależność (średnia) | `@typescript-eslint/eslint-plugin` 8.72.0 (deweloperska) | Ryzyko z nr 10, odziedziczone przez `type-utils` i `utils`. Dotyczy tylko narzędzi lintera. | **Aktualizacja biblioteki** do 8.76.0 | Ponowny `npm audit`: 0 podatności; `npm run lint` przechodzi w CI |
| 16 | npm audit | jak nr 10 – brak własnego identyfikatora, podatność przez zależność (średnia) | `typescript-eslint` 8.72.0 (deweloperska) | Ryzyko z nr 10, odziedziczone przez `eslint-plugin`, `parser`, `typescript-estree` i `utils`. Dotyczy tylko narzędzi lintera. | **Aktualizacja biblioteki** do 8.76.0 | Ponowny `npm audit`: 0 podatności; `npm run lint` przechodzi w CI |

## 3. Weryfikacja w CI

Obie kontrole działają w zadaniu `security` potoku GitHub Actions. Sprawdzono, że zadanie przepuszcza poprawny kod i zatrzymuje celowo wprowadzone problemy (gałąź testowa `test/36-security-ci-check`, niescalana).

| Scenariusz | Wynik zadania `security` | Przebieg |
|---|---|---|
| Celowy `eval` na danych z żądania (`a895980`) | Niepowodzenie w kroku „Linter bezpieczeństwa (Semgrep)” | [CI #27](https://github.com/KrzysztofSzpakiewicz/PBIO-banking-system/actions/runs/50658876774) |
| Celowo dodana podatna zależność `minimist` (`0619331`) | Niepowodzenie w kroku „Skanowanie zależności (npm audit)” | [CI #28](https://github.com/KrzysztofSzpakiewicz/PBIO-banking-system/actions/runs/50659268843) |
| Gałąź `develop` po scaleniu poprawek (`838c722`) | Powodzenie obu kroków | [CI #32](https://github.com/KrzysztofSzpakiewicz/PBIO-banking-system/actions/runs/50660289403) |
