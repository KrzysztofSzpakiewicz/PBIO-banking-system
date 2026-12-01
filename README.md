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
| `server/test/` | testy API |
| `db/init/` | skrypty inicjalizujące bazę danych (role i uprawnienia) |
| `docker-compose.yml` | PostgreSQL, API, klient i panel administratora |
| `Dockerfile` | obrazy API i produkcyjne obrazy aplikacji Next.js |
| `.dockerignore` | wykluczenie sekretów i lokalnych zależności z budowania obrazów |
| `.env.example` | szablon konfiguracji (kopiowany do `.env`) |

## Tryb deweloperski — wymagania środowiskowe

- **Node.js ≥ 22.9** (zalecana wersja 24 LTS) – serwer korzysta z flagi `--env-file-if-exists`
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

Po poprawnym starcie w konsoli pojawi się `Połączono z PostgreSQL` oraz adres serwera. Jeśli baza jest niedostępna, serwer kończy działanie z komunikatem błędu.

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

```bash
npm test --prefix server
```

Testy endpointu `/health` (`server/test/`) nie wymagają uruchomionej bazy danych.

## Bezpieczeństwo konfiguracji

- Hasła i dane dostępowe znajdują się wyłącznie w pliku `.env`, nigdy w kodzie ani w repozytorium.
- API łączy się z bazą kontem `bank_app`, które może jedynie odczytywać i modyfikować dane – nie może tworzyć, zmieniać ani usuwać tabel. Zmiany struktury bazy wykonuje osobne konto `bank_migrator` (zasada minimalnych uprawnień).
- Port bazy danych jest dostępny wyłącznie z lokalnej maszyny (`127.0.0.1`).
- Wszystkie zapytania do bazy są parametryzowane.
