# System bankowy – PBIO

**Członkowie zespołu:** Jakub Guziel, Krzysztof Szpakiewicz, Jakub Kotuła
**Technologie:** Next.js (aplikacja klienta i panel administratora) + Express.js (API) + PostgreSQL

## Opis projektu

Celem projektu jest stworzenie aplikacji webowej symulującej działanie podstawowych mechanizmów bankowości elektronicznej.
Głównym założeniem systemu jest bezpieczny i intuicyjny proces onboardingu – użytkownicy mogą w kilku krokach otworzyć swój rachunek bankowy,
wykorzystując do rejestracji i autoryzacji wyłącznie adres e-mail.
System pozwoli na przelewy, zarządzanie rachunkiem, tworzenie nowych rachunków.

Aplikacja będzie symulatorem bankowości internetowej przeznaczonym dla osób chcących poznać podstawowe operacje bankowe bez używania prawdziwych pieniędzy. Po rejestracji i zalogowaniu za pomocą adresu e-mail użytkownik będzie mógł tworzyć rachunki, sprawdzać saldo, wykonywać przelewy fikcyjnych środków oraz przeglądać historię operacji. Projekt umożliwi naukę korzystania z bankowości elektronicznej w środowisku testowym.

Szczegółowe wymagania funkcjonalne i bezpieczeństwa: [REQUIREMENTS.md](REQUIREMENTS.md).

## Szybki start — jedno polecenie

Na nowym komputerze potrzebny jest **uruchomiony Docker z Docker Compose v2.20+**
(np. Docker Desktop na macOS/Windows lub Docker Engine z Compose na Ubuntu).
Nie trzeba instalować Node.js, npm ani PostgreSQL. Na Windows polecenia można
wykonać w PowerShell. Pierwsze uruchomienie wymaga internetu do pobrania obrazów,
pakietów npm i fontów; budowanie aplikacji może potrwać kilka minut.

Po pobraniu repozytorium przejdź do jego katalogu i wykonaj:

```bash
docker compose up --build -d --wait
```

Nie trzeba kopiować ani edytować `.env`: Compose ma domyślną konfigurację lokalnego
demo. Jeśli `.env` już istnieje, jego ustawienia bazy i portów są zachowane.
Polecenie buduje obrazy, uruchamia bazę, czeka na jej gotowość, uruchamia API,
a następnie obie aplikacje. Kończy się sukcesem dopiero po przejściu kontroli
stanu wszystkich usług; błąd budowania lub kontroli stanu daje kod wyjścia różny od zera.

| Usługa | Adres domyślny |
|---|---|
| Aplikacja klienta | http://localhost:3100 |
| Panel administratora | http://localhost:3101 |
| API i baza — kontrola stanu | http://localhost:4000/health |
| Status w aplikacji klienta | http://localhost:3100/status |

W obecnej wersji formularz logowania jest demonstracyjny: wpisz np.
`test@example.com` i dowolne niepuste hasło. Nie tworzy to prawdziwej sesji.

Aplikacje działają w tle w trybie produkcyjnym Next.js (`standalone`), więc nie
wymagają osobnych terminali ani ustawienia `allowedDevOrigins`. Po zmianie kodu
uruchom ponownie to samo polecenie, aby przebudować obrazy. Docker wykorzystuje
pamięć podręczną, w tym osobną warstwę z zależnościami. Dane PostgreSQL pozostają
w wolumenie `pgdata` i nie są usuwane przy przebudowie.

```bash
docker compose ps
docker compose logs --tail=100 api client admin
docker compose down
```

`down` zatrzymuje zestaw i zachowuje bazę. **`docker compose down -v` usuwa dane
bazy** — używaj go wyłącznie, gdy chcesz świadomie zacząć od pustej bazy.
Kontenery mają `restart: unless-stopped`: wracają po restarcie działającego silnika
Docker, o ile wcześniej nie zostały ręcznie zatrzymane. Na Ubuntu automatyczny
start wymaga także uruchamiania usługi Docker razem z systemem.

### Zajęte porty i istniejąca konfiguracja

W razie zajętego portu utwórz `.env` z `.env.example` (jeśli go jeszcze nie ma)
i zmień odpowiednią wartość: `CLIENT_PORT`, `ADMIN_PORT`, `API_PORT` lub `DB_PORT`.
Nie zatrzymuj innych projektów, aby zwolnić porty. Nie zmieniaj haseł używanej już
bazy wyłącznie przez `.env` — skrypt tworzący role działa tylko dla pustego wolumenu.

W kontenerach API łączy się z `db:5432`, a aplikacje Next.js z `http://api:4000`.
Compose buduje adresy bazy z `POSTGRES_DB`, `DB_APP_PASSWORD` i
`DB_MIGRATOR_PASSWORD`; ignoruje hostowe `DATABASE_URL` i `MIGRATION_DATABASE_URL`
z `.env`. Hasła używane w tych adresach muszą nadawać się do umieszczenia w URL
(np. długie losowe ciągi liter i cyfr). Wartości `change-me` służą lokalnemu demo.

Wszystkie porty są przypięte do `127.0.0.1`. Na serwerze można skierować Nginx
na `127.0.0.1:3100` (klient) i `127.0.0.1:3101` (administrator). Ta konfiguracja
nie instaluje Nginx ani certyfikatów. Przed przejściem z ręcznego uruchomienia
na Compose trzeba zatrzymać dotychczasowe procesy PBIO zajmujące te porty.

Baza i role powstają automatycznie przy pierwszym starcie. **Ten checkout nie ma
jeszcze migracji tabel bankowych**: kontenery uruchamiają istniejący kod API;
nie zastępują implementacji schematu z osobnej gałęzi. Obraz API zawiera katalog
`db/` i dostaje `MIGRATION_DATABASE_URL` dla runnera migracji po jego dołączeniu.

Jeśli Docker nie odpowiada, uruchom Docker Desktop lub usługę Docker.
Na Ubuntu konto musi mieć dostęp do Dockera; przy konfiguracji wymagającej
uprawnień administratora użyj `sudo docker compose ...`. Gdy któraś usługa jest
`unhealthy`, odczytaj jej logi przez `docker compose logs --tail=100 NAZWA_USLUGI`.

## Struktura repozytorium

| Ścieżka | Zawartość |
|---|---|
| `client/` | aplikacja klienta (Next.js) |
| `admin/` | panel administratora (Next.js) |
| `server/src/` | API (Express.js) |
| `server/migrations/` | migracje SQL schematu bazy (wykonywane automatycznie przy starcie API) |
| `server/test/`, `client/test/` | testy jednostkowe, integracyjne i scenariusze bezpieczeństwa (sekcja *Testy*) |
| `docs/RAPORT-TESTOW.md` | raport z wynikami testów |
| `docs/RAPORT-BEZPIECZENSTWA.md` | raport z kontroli bezpieczeństwa |
| `requirements-security.txt` | narzędzia do kontroli bezpieczeństwa z wersjami |
| `scripts/security-lint.mjs`, `scripts/sca-audit.mjs` | uruchamianie lintera bezpieczeństwa i skanowania zależności |
| `test/setup.mjs`, `package.json` | wspólna konfiguracja i skrypty testów (jednostkowych i integracyjnych) |
| `db/init/` | skrypty inicjalizujące bazę danych (role i uprawnienia) |
| `docker-compose.yml` | PostgreSQL, API, klient i panel administratora |
| `Dockerfile` | obrazy API i produkcyjne obrazy aplikacji Next.js |
| `.dockerignore` | wykluczenie sekretów i lokalnych zależności z budowania obrazów |
| `.env.example` | szablon konfiguracji (kopiowany do `.env`) |
| `.github/workflows/ci.yml` | konfiguracja potoku ciągłej integracji (GitHub Actions) |

## Tryb deweloperski — wymagania środowiskowe

- **Node.js ≥ 22.18** (zalecana wersja 24 LTS) – serwer korzysta z flagi `--env-file-if-exists`, a testy uruchamiają pliki `.ts` bez kompilacji
- **npm** (instalowany razem z Node.js)
- **Docker** z Docker Compose v2 (polecenie `docker compose`)
- wolne porty: `3000`, `3001`, `4000`, `5432`

## Instalacja do pracy nad kodem

```bash
git clone git@github.com:KrzysztofSzpakiewicz/PBIO-banking-system.git
cd PBIO-banking-system

cp .env.example .env

npm ci --prefix server
npm ci --prefix client
npm ci --prefix admin
```

Plik `.env` przechowuje konfigurację i hasła do bazy. Jest wykluczony z repozytorium (`.gitignore`) – w repozytorium znajduje się wyłącznie szablon `.env.example`. Domyślne hasła `change-me` są przeznaczone tylko do pracy lokalnej.

## Uruchomienie do pracy nad kodem

Każde polecenie z kroków 2–4 uruchamiamy w osobnym terminalu, w katalogu głównym repozytorium.

**1. Baza danych**

```bash
docker compose up -d db
docker compose ps        # kolumna STATUS powinna pokazać "healthy"
```

Przy pierwszym uruchomieniu kontener automatycznie tworzy bazę `bank` oraz role `bank_migrator` i `bank_app` (skrypt `db/init/01-roles.sh`). Ręczna konfiguracja bazy nie jest potrzebna.

**2. API**

```bash
npm run dev --prefix server      # tryb deweloperski (restart po zmianie plików)
# lub
npm start --prefix server
```

Przy starcie API wykonuje nowe migracje z `server/migrations/` kontem `bank_migrator` (przy pierwszym starcie: `Zastosowano migrację: 001_initial_schema.sql`). Migracje już zastosowane są pomijane – ich lista jest w tabeli `schema_migrations`. Po poprawnym starcie w konsoli pojawi się `Połączono z PostgreSQL` oraz adres serwera. Jeśli baza jest niedostępna, serwer kończy działanie z komunikatem błędu.

**3. Aplikacja klienta**

```bash
npm run dev --prefix client
```

**4. Panel administratora**

```bash
npm run dev --prefix admin -- -p 3001
```

**Zatrzymanie**

```bash
docker compose down       # zatrzymanie bazy (dane zostają w wolumenie)
docker compose down -v    # zatrzymanie i usunięcie danych – baza zostanie utworzona od nowa przy kolejnym starcie
```

## Adresy aplikacji w trybie deweloperskim

| Usługa | Adres |
|---|---|
| Aplikacja klienta | http://localhost:3000 |
| Panel administratora | http://localhost:3001 |
| API | http://localhost:4000 |
| Status aplikacji (endpoint) | http://localhost:4000/health |
| Status aplikacji (strona) | http://localhost:3000/status, http://localhost:3001/status |
| PostgreSQL | `localhost:5432` (dostępny tylko z lokalnej maszyny) |

Aplikacje Next.js łączą się z API pod adresem ze zmiennej `API_URL` (domyślnie `http://localhost:4000`).

## Endpointy API

### `GET /health`

Sprawdza, czy aplikacja jest uruchomiona i czy odpowiada baza danych.

- dostępny bez logowania,
- sprawdzenie bazy ma limit czasu 2 s – endpoint nie zawiesza się przy niedziałającej bazie,
- odpowiedź nie jest cache'owana (`Cache-Control: no-store`),
- przy błędzie szczegóły trafiają wyłącznie do logów serwera, nie do odpowiedzi.

| Kod | Znaczenie |
|---|---|
| `200 OK` | API i baza danych działają |
| `503 Service Unavailable` | API działa, baza danych nie odpowiada |

Odpowiedź `200`:

```json
{
  "status": "ok",
  "services": { "api": "ok", "database": "ok" },
  "timestamp": "2026-11-11T19:00:00.000Z"
}
```

Odpowiedź `503`:

```json
{
  "status": "error",
  "services": { "api": "ok", "database": "error" },
  "timestamp": "2026-11-11T19:00:00.000Z"
}
```

### `GET /`

Zwraca informację, że API działa: `{"message": "Bank API is running"}`.

## Przykładowe żądania

Sprawdzenie statusu aplikacji:

```bash
curl -i http://localhost:4000/health
```

```
HTTP/1.1 200 OK
Cache-Control: no-store
Content-Type: application/json; charset=utf-8

{"status":"ok","services":{"api":"ok","database":"ok"},"timestamp":"2026-11-11T19:00:00.000Z"}
```

Zachowanie przy niedostępnej bazie danych:

```bash
docker compose stop db
curl -i http://localhost:4000/health     # HTTP/1.1 503 Service Unavailable, "database": "error"
docker compose start db
```

## Testy

Szczegółowy opis każdego testu i wyniki ostatniego uruchomienia: [docs/RAPORT-TESTOW.md](docs/RAPORT-TESTOW.md). Podsumowanie – podsekcja *Raport z testów* poniżej.

### Narzędzie

Testy korzystają z wbudowanego w Node.js modułu **`node:test`** (runner, `describe`/`it`, atrapy `t.mock`) oraz **`node:assert/strict`** (asercje). To odpowiednik Jest wbudowany w Node.js, więc testy nie wymagają dodatkowych pakietów. Pliki `.ts` aplikacji klienta są uruchamiane bez kompilacji (Node.js ≥ 22.18).

### Uruchomienie

Jedno polecenie uruchamia **wszystkie testy** (jednostkowe, endpointu, bezpieczeństwa i integracyjne). Wymaga Dockera i pliku `.env`, a bazę uruchamia samo:

```bash
npm run test:all
```

| Polecenie | Działanie | Wymaga bazy |
|---|---|---|
| `npm run test:all` | wszystkie testy: najpierw `npm test`, potem `npm run test:integration` | tak (uruchamia ją) |
| `npm test` | testy jednostkowe, test endpointu i scenariusz bezpieczeństwa 2 | nie |
| `npm run test:integration` | testy integracyjne i scenariusz bezpieczeństwa 1: uruchamia bazę (`docker compose up -d --wait db`) i wykonuje testy | tak (uruchamia ją) |
| `npm run test:integration:run` | jak wyżej, bez uruchamiania bazy (gdy baza już działa) | tak |
| `npm run test:security` | tylko oba scenariusze bezpieczeństwa (`server/test/security/`) | tak (uruchamia ją) |
| `npm run test:watch` | ponowne uruchamianie `npm test` po każdej zmianie pliku | nie |
| `npm run test:coverage` | `npm test` z raportem pokrycia kodu | nie |
| `npm test --prefix server` / `npm test --prefix client` | testy jednostkowe tylko jednej części | nie |

Do `npm test` wystarczą zależności z `npm ci --prefix server` (sekcja *Instalacja*). Testy integracyjne czytają dane dostępowe z `DATABASE_URL` i `MIGRATION_DATABASE_URL` w pliku `.env` (kopia `.env.example`).

## Kontrola bezpieczeństwa

| Kontrola | Narzędzie | Polecenie | Co analizuje |
|---|---|---|---|
| Linter bezpieczeństwa (SAST) | Semgrep (wersja w `requirements-security.txt`) | `npm run security:lint` | kod, Dockerfile, Compose i workflow GitHub Actions |
| Skanowanie zależności (SCA) | `npm audit` (część npm) | `npm run security:sca` | zależności `server`, `client` i `admin` (`package-lock.json`) |
| Obie kontrole | | `npm run security` | |

### Uruchomienie analiz

Potrzebne są Node.js z npm, Python ≥ 3.10, git i internet (reguły Semgrepa i baza podatności npm). W katalogu głównym repozytorium:

```bash
python -m pip install -r requirements-security.txt   # jednorazowo: Semgrep
npm run security                                     # obie kontrole
```

Każdą kontrolę można też uruchomić osobno poleceniem z tabeli. Skan SCA nie wymaga instalowania Semgrepa ani zależności projektu. Kod wyjścia `0` oznacza brak problemów, `1` – znalezione problemy, inny – błąd uruchomienia.

### Co jest analizowane

- **Semgrep** skanuje pliki śledzone przez git: kod JavaScript i TypeScript (`server`, `client`, `admin`, skrypty i testy), skrypty Bash, `Dockerfile`, `docker-compose.yml` i workflow GitHub Actions. Szuka niebezpiecznych konstrukcji (np. SQL injection, `eval`), błędów konfiguracji i sekretów zapisanych w kodzie. Używa oficjalnych reguł `semgrep-rules` w wersji przypiętej w `scripts/security-lint.mjs`. Pominięte katalogi są w `.semgrepignore`.
- **`npm audit`** porównuje wersje bibliotek z `package-lock.json` (bezpośrednich i pośrednich, produkcyjnych i deweloperskich) z bazą znanych podatności.

**Próg SCA:** skan kończy się błędem (kod wyjścia 1), gdy znajdzie podatność w zależnościach produkcyjnych o poziomie od `moderate` lub w deweloperskich od `high`. Zależności produkcyjne trafiają do obrazów Dockera, dlatego próg jest dla nich niższy. Opcja `-- --report` wypisuje także podatności poniżej progu.

### Kiedy kontrole działają w CI

Obie kontrole uruchamia zadanie `security` w GitHub Actions przy każdym `push` i `pull_request` (dla wszystkich gałęzi) oraz po ręcznym uruchomieniu (`workflow_dispatch`). Zgłoszenie Semgrepa lub przekroczenie progu SCA kończy potok błędem. Szczegóły: sekcja *Ciągła integracja (CI)*.

### Wyniki

Pełna lista zgłoszeń, decyzji i uzasadnień wyciszeń: [docs/RAPORT-BEZPIECZENSTWA.md](docs/RAPORT-BEZPIECZENSTWA.md). Stan na 26.12.2026: 0 zgłoszeń Semgrepa i 0 podatności w zależnościach. Fałszywe alarmy wycisza się pojedynczo (`nosemgrep` z identyfikatorem reguły) i uzasadnia w raporcie.

## Ciągła integracja (CI)

- **Narzędzie:** GitHub Actions
- **Plik konfiguracyjny:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml)
- **Zdarzenia uruchamiające potok:** `push`, `pull_request` (dla wszystkich gałęzi) oraz ręcznie przez `workflow_dispatch`
- **Uprawnienia:** tylko odczyt zawartości repozytorium (`permissions: contents: read`)

Po każdym wypchnięciu zmian (`push`) lub utworzeniu/zaktualizowaniu Pull Requesta uruchamiane są równolegle trzy zadania (*jobs*) na środowisku `ubuntu-latest` z Node.js 24:

1. **`tests` (Testy jednostkowe, integracyjne i bezpieczeństwa):**
   - pobiera kod repozytorium (`actions/checkout`) i instaluje zależności serwera (`npm ci --prefix server`),
   - przygotowuje konfigurację środowiska testowego (`cp .env.example .env`),
   - uruchamia testy jednostkowe, test endpointu i scenariusz bezpieczeństwa API (`npm test`),
   - waliduje konfigurację `docker-compose.yml` (`docker compose config -q`),
   - uruchamia kontener PostgreSQL 17 ze skryptem `db/init/01-roles.sh` oraz wykonuje testy integracyjne i scenariusz bezpieczeństwa bazy danych (`npm run test:integration`),
   - po zakończeniu zawsze sprząta kontener i wolumen testowy (`docker compose down -v`).

2. **`web` (Lint, TypeScript i build dla `client` oraz `admin`):**
   - w macierzy dla `client/` i `admin/` instaluje zależności (`npm ci`),
   - uruchamia sprawdzenie reguł lintera (`npm run lint`), kontrolę typów (`npx tsc --noEmit`) oraz produkcyjne budowanie aplikacji Next.js (`npm run build`).

3. **`security` (Kontrola bezpieczeństwa):**
   - instaluje narzędzia z `requirements-security.txt` (Semgrep, Python 3.12),
   - uruchamia linter bezpieczeństwa (`npm run security:lint`) na całym repozytorium,
   - uruchamia skanowanie zależności `server`, `client` i `admin` (`npm run security:sca`),
   - kończy się błędem, gdy Semgrep zgłosi problem lub `npm audit` przekroczy próg (produkcyjne ≥ moderate, deweloperskie ≥ high).

   Zadanie działa przy każdym `push`, `pull_request` i `workflow_dispatch`, tak jak pozostałe. Szczegóły: sekcja *Kontrola bezpieczeństwa*.

Jeśli którykolwiek test, kontrola typów, linter, kontrola bezpieczeństwa lub budowanie zakończy się błędem, potok kończy się niepowodzeniem i blokuje informację o poprawności zmian w Pull Requeście.

### Zakres testów

| Rodzaj (wymóg etapu 3) | Liczba | Pliki |
|---|---|---|
| Testy jednostkowe (min. 8) | 10 | `server/test/app.test.js`, `server/test/health.test.js` (blok „GET /health przy niedziałającej bazie danych”), `client/test/lib/format.test.ts`, `client/test/lib/api-health.test.ts` |
| Testy integracyjne (min. 5) | 7 | `server/test/integration/*.integration.test.js`, `client/test/integration/api-health.integration.test.ts` |
| Scenariusze bezpieczeństwa (min. 2) | 2 (8 testów) | `server/test/security/db-privileges.integration.test.js`, `server/test/security/api-access-control.test.js` |
| Test endpointu (min. 1) | 1 | `server/test/health.test.js` (blok „Test endpointu: GET /health”) |

- **Jednostkowe** sprawdzają pojedyncze funkcje bez bazy i sieci: formatowanie kwot i dat, odmianę przez liczby, odczyt odpowiedzi `/health` przez aplikację klienta, obsługę błędów API (400, 404) i zachowanie `/health` przy niedziałającej bazie (błąd, przekroczenie limitu czasu, wyjątek). Sprawdzane są dane poprawne i błędne, np. poprawne kwoty i kwota poza zakresem w `formatPLN`, działająca i niedziałająca baza w `/health`.
- **Integracyjne** sprawdzają współpracę części systemu z prawdziwą bazą PostgreSQL z `docker-compose.yml`: API ↔ baza, uprawnienia ról z `db/init/01-roles.sh`, API ↔ baza, która przyjmuje połączenie, ale nie odpowiada, aplikację klienta ↔ API ↔ baza oraz schemat po migracjach (nieujemne saldo, niemodyfikowalna historia operacji).
- **Scenariusze bezpieczeństwa:**
  1. *Konto API `bank_app` nie może rozszerzyć swoich uprawnień w bazie:* nie przełączy się na `bank_migrator` ani `postgres`, nie nada sobie ról ani atrybutów i nie odczyta skrótów haseł ani plików serwera. Chroni przed skutkami przejęcia API lub wycieku `DATABASE_URL`.
  2. *Niezaufany klient nie uzyska z API dostępu ani szczegółów serwera:* obca domena nie odczyta odpowiedzi (CORS), API nie ujawnia technologii serwera, wysyła `nosniff`, odrzuca zbyt duże żądanie (413) bez śladu stosu, a `/health` nie ujawnia treści błędu bazy.
- **Test endpointu** sprawdza, czy `GET /health` zwraca kod `200` i `"status": "ok"`, gdy aplikacja jest uruchomiona. Ten sam endpoint z prawdziwą bazą sprawdza dodatkowo test integracyjny `health.integration.test.js`.

### Zasady

- **Osobny katalog.** Testy leżą w katalogu `test/` danej części i odwzorowują strukturę kodu, np. `client/lib/format.ts` → `client/test/lib/format.test.ts`. Testy integracyjne mają sufiks `.integration.test.*` i leżą w `test/integration/` (`npm test` je pomija), scenariusze bezpieczeństwa – w `server/test/security/`, pliki pomocnicze – w `test/helpers/`. Wspólna konfiguracja (`test/setup.mjs`) ustawia strefę czasową UTC i podstawia pusty moduł za pakiet `server-only` z Next.js.
- **Niezależność od danych i kolejności.** Każdy test tworzy własne dane: serwer API startuje na losowym porcie, a testy integracyjne tworzą tymczasowe tabele o unikalnych nazwach (`it_test_…`) i usuwają je po sobie albo działają w transakcji wycofywanej na końcu testu. Każdy plik działa w osobnym procesie.
- **Bez zewnętrznych zasobów.** Testy nie łączą się z zewnętrznymi API, nie wysyłają e-maili i nie korzystają z produkcyjnej bazy – testy integracyjne używają lokalnej bazy z Dockera. Nie zawierają ścieżek zależnych od systemu operacyjnego.
- **Szybkość.** `npm test` trwa ok. 0,2 s, testy integracyjne – poniżej 1 s. Testy przekroczenia limitu czasu skracają go z 2 s do 50–200 ms (opcja `healthTimeoutMs` w `createApp`).
- **Brak plików wynikowych.** Testy nie zapisują plików. Ewentualny katalog `coverage/` jest wykluczony w `.gitignore`.
- **Bezpieczeństwo uprawnień.** Gdy test `nie może łączyć się z bazami innymi niż bank` nie przechodzi na istniejącej bazie, ma ona uprawnienia sprzed poprawki z issue #19. Skrypt `db/init/` działa tylko przy pierwszym starcie, więc trzeba utworzyć bazę od nowa (`docker compose down -v`, **usuwa dane**) albo wykonać poprawkę ręcznie:
  ```bash
  docker compose exec db psql -U postgres -d bank -c 'REVOKE CONNECT ON DATABASE postgres FROM PUBLIC' -c 'REVOKE CONNECT ON DATABASE template1 FROM PUBLIC'
  ```

**Nazewnictwo.** Blok `describe` nazywa testowaną jednostkę (funkcję, moduł, endpoint lub scenariusz bezpieczeństwa), a nazwa testu opisuje po polsku oczekiwany wynik i warunek w schemacie *„<co robi>, gdy <warunek>”*, np.:

```
formatPLN › zgłasza błąd, gdy kwota przekracza zakres bezpiecznych liczb całkowitych
GET /health przy niedziałającej bazie danych › zwraca 503 po upływie limitu czasu, gdy baza nie odpowiada wcale
```

**Znane błędy.** Test, który wykrył błąd jeszcze niepoprawiony, dostaje opcję `{ todo: "Problem N z issue #NN: …" }`. Jest uruchamiany i widoczny w raporcie jako `⚠ … # Problem N…`, ale nie przerywa `npm test`. Po poprawieniu błędu należy usunąć opcję `todo`. Obecnie wszystkie wykryte błędy są poprawione i żaden test nie ma tej opcji.

### Raport z testów

Ostatnie uruchomienie: 25.11.2026, `npm run test:all`, Node.js 24, PostgreSQL 17 (Docker). Pełny raport z opisem każdego testu i zrzutami ekranu: [docs/RAPORT-TESTOW.md](docs/RAPORT-TESTOW.md).

| Rodzaj | Wymagane | Zrealizowane | Wynik |
|---|---|---|---|
| Testy jednostkowe | 8 | 10 | ✅ 10/10 |
| Test endpointu (`GET /health` → `200`, `"status": "ok"`) | 1 | 1 | ✅ 1/1 |
| Scenariusze bezpieczeństwa | 2 | 2 (8 testów) | ✅ 8/8 |
| Testy integracyjne | 5 | 7 | ✅ 7/7 |
| **Razem** | | **26** | **✅ 26/26**, 0 znanych błędów (`todo`) |

Czas: `npm test` ≈ 0,2 s, `npm run test:integration:run` ≈ 0,9 s. Obie aplikacje Next.js przechodzą też `npm run lint` i `npm run build`. Podatności zależności sprawdza osobna kontrola (sekcja *Kontrola bezpieczeństwa*).

**Błędy wykryte przez testy i poprawione** (szczegóły w raporcie, sekcja 3):

| Wykryty błąd | Poprawka |
|---|---|
| uszkodzone lub zbyt duże żądanie i nieistniejąca ścieżka → strona HTML ze śladem stosu i ścieżkami serwera | obsługa błędów API w formacie JSON bez szczegółów (`server/src/app.js`) |
| brak nagłówka `X-Content-Type-Options: nosniff` | nagłówek w każdej odpowiedzi API |
| `formatPLN` po cichu zaokrąglał kwoty powyżej 2⁵³ − 1 gr | `Number.isSafeInteger` |
| daty zależne od strefy czasowej serwera | `timeZone: "Europe/Warsaw"` |
| `bank_app` mógł łączyć się z bazami `postgres` i `template1` | `REVOKE CONNECT … FROM PUBLIC` w `db/init/01-roles.sh` |
| brak schematu bazy na `develop` (PR #12 scalony do innej gałęzi) | scalenie migracji do `develop` |
| `next build` nie przechodził (`/status` bez `<Suspense>`, podatna wersja Next.js) | `<Suspense>` na `/status`, Next.js 16.4.6 |
| testy `/health`: 2 s oczekiwania, logi w wyniku, niejasne nazwy | konfigurowalny limit czasu, wyciszone logi, nowe nazwy |

## Bezpieczeństwo konfiguracji

- Hasła i dane dostępowe znajdują się wyłącznie w pliku `.env`, nigdy w kodzie ani w repozytorium.
- API łączy się z bazą kontem `bank_app`, które może jedynie odczytywać i modyfikować dane – nie może tworzyć, zmieniać ani usuwać tabel. Zmiany struktury bazy wykonuje osobne konto `bank_migrator` (zasada minimalnych uprawnień).
- Konto `bank_app` może łączyć się wyłącznie z bazą `bank` – dostęp `PUBLIC` do baz systemowych `postgres` i `template1` jest odebrany.
- Port bazy danych jest dostępny wyłącznie z lokalnej maszyny (`127.0.0.1`).
- Zapisy historii operacji (`transfers`, `ledger_entries`) są niemodyfikowalne dla konta `bank_app` – migracja odbiera mu prawa `UPDATE` i `DELETE`.
- API odpowiada na błędy (400, 404, 413, 500) w formacie JSON, bez śladu stosu i szczegółów serwera, oraz wysyła nagłówek `X-Content-Type-Options: nosniff`.
- Wszystkie zapytania do bazy są parametryzowane.
