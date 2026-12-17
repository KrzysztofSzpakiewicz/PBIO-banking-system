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

## 2. Skanowanie zależności (SCA)

Do uzupełnienia w ramach #32, #34 i #37.
