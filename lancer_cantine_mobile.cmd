@echo off
setlocal
set "ROOT=%~dp0"
set "BACKEND=%ROOT%cantine-backend"
set "MOBILE=%ROOT%cantine-mobile"
set "COMPOSE_FILE=%ROOT%docker-compose.mobile-local.yml"
set "LOCAL_DATA=%LOCALAPPDATA%\CantineMobile"
set "LOCAL_DB_ENV=%LOCAL_DATA%\database.env"
set "VENV_PY=%BACKEND%\.venv\Scripts\python.exe"

if not exist "%BACKEND%\requirements.txt" (
  echo [ERREUR] Backend introuvable : "%BACKEND%"
  exit /b 1
)
if not exist "%MOBILE%\package-lock.json" (
  echo [ERREUR] Projet mobile ou package-lock.json introuvable : "%MOBILE%"
  exit /b 1
)

where py >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Python Launcher absent. Installez Python 3.12 et activez le lanceur py.
  exit /b 1
)
py -3.12 --version >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Python 3.12 est requis. Installez-le puis relancez ce script.
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js est absent. Installez Node.js 20.19 ou plus recent.
  exit /b 1
)
powershell -NoProfile -Command "$v=(node --version).TrimStart('v'); if ([version]$v -lt [version]'20.19.0') { exit 1 }" >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js 20.19 ou plus recent est requis pour Expo SDK 54.
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] npm est absent. Reinstallez Node.js avec npm.
  exit /b 1
)
set "DOCKER_DISPONIBLE="
where docker >nul 2>nul
if not errorlevel 1 (
  docker info >nul 2>nul
  if not errorlevel 1 set "DOCKER_DISPONIBLE=1"
)
if not defined DOCKER_DISPONIBLE goto :port_libre
if not exist "%COMPOSE_FILE%" (
  echo [ERREUR] Fichier Docker Compose introuvable : "%COMPOSE_FILE%"
  exit /b 1
)
if not exist "%LOCAL_DATA%" mkdir "%LOCAL_DATA%"
if not exist "%LOCAL_DB_ENV%" (
  for /f "delims=" %%S in ('py -3.12 -c "import secrets; print(secrets.token_urlsafe(32))"') do set "CANTINE_MYSQL_PASSWORD=%%S"
  for /f "delims=" %%S in ('py -3.12 -c "import secrets; print(secrets.token_urlsafe(32))"') do set "CANTINE_MYSQL_ROOT_PASSWORD=%%S"
  if not defined CANTINE_MYSQL_PASSWORD (
    echo [ERREUR] Generation des identifiants MySQL locaux impossible.
    exit /b 1
  )
  if not defined CANTINE_MYSQL_ROOT_PASSWORD (
    echo [ERREUR] Generation du mot de passe MySQL root impossible.
    exit /b 1
  )
  >"%LOCAL_DB_ENV%" echo CANTINE_MYSQL_PASSWORD=%CANTINE_MYSQL_PASSWORD%
  >>"%LOCAL_DB_ENV%" echo CANTINE_MYSQL_ROOT_PASSWORD=%CANTINE_MYSQL_ROOT_PASSWORD%
)
for /f "usebackq tokens=1,* delims==" %%A in ("%LOCAL_DB_ENV%") do set "%%A=%%B"
if not defined CANTINE_MYSQL_PASSWORD (
  echo [ERREUR] Le fichier d'identifiants MySQL local est invalide.
  exit /b 1
)
if not defined CANTINE_MYSQL_ROOT_PASSWORD (
  echo [ERREUR] Le fichier d'identifiants MySQL local est invalide.
  exit /b 1
)

:port_libre
set "IP_LAN="
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$route = Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object RouteMetric | Select-Object -First 1; if ($route) { Get-NetIPAddress -InterfaceIndex $route.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '169.254*' } | Select-Object -First 1 -ExpandProperty IPAddress }"`) do set "IP_LAN=%%I"
if not defined IP_LAN (
  echo [ERREUR] Impossible de determiner l'adresse IPv4 du reseau local.
  exit /b 1
)

powershell -NoProfile -Command "if (Test-NetConnection -ComputerName '127.0.0.1' -Port 8000 -InformationLevel Quiet -WarningAction SilentlyContinue) { exit 1 }" >nul 2>nul
if not errorlevel 1 goto :port_8000_libre
echo [ERREUR] Le port 8000 est deja utilise.
echo Fermez la fenetre Backend Cantine deja ouverte, puis relancez le script.
exit /b 1

:port_8000_libre
if not exist "%BACKEND%\.env" (
  if not exist "%BACKEND%\.env.example" (
    echo [ERREUR] Aucun fichier .env ou .env.example dans le backend.
    exit /b 1
  )
  copy "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
  if errorlevel 1 (
    echo [ERREUR] Impossible de creer le fichier local .env.
    exit /b 1
  )
  echo Fichier local cantine-backend\.env cree depuis .env.example.
)

if defined DOCKER_DISPONIBLE goto :mode_bdd_docker
powershell -NoProfile -Command "$f='%BACKEND%\.env'; $c=@{}; Get-Content $f | ForEach-Object { if ($_ -match '^\s*([^#=]+)\s*=\s*(.*)$') { $c[$matches[1].Trim().ToUpperInvariant()]=$matches[2].Trim().Trim([char]34).Trim([char]39) } }; if ($c['ENVIRONNEMENT'] -ieq 'production' -or $c['MYSQL_HOTE'] -notin @('127.0.0.1','localhost','::1') -or !$c['MYSQL_PORT'] -or !$c['MYSQL_UTILISATEUR'] -or !$c['MYSQL_MOT_DE_PASSE'] -or !$c['MYSQL_BASE'] -or $c['URL_BDD_PERSONNALISEE']) { exit 1 }; if ($c['MYSQL_PORT'] -notmatch '^\d+$') { exit 1 }; if (!(Test-NetConnection -ComputerName '127.0.0.1' -Port ([int]$c['MYSQL_PORT']) -InformationLevel Quiet -WarningAction SilentlyContinue)) { exit 1 }" >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Docker est indisponible et aucune base MySQL locale valide n'est joignable.
  echo Demarrez Docker Desktop, ou configurez MYSQL_HOTE=127.0.0.1 et les identifiants locaux dans cantine-backend\.env.
  echo Le script refuse volontairement toute base distante ou de production.
  exit /b 1
)
set "MODE_BDD=locale"
goto :mode_bdd_pret

:mode_bdd_docker
set "MODE_BDD=docker"

:mode_bdd_pret

if not exist "%VENV_PY%" (
  echo Creation de l'environnement Python 3.12...
  py -3.12 -m venv "%BACKEND%\.venv"
  if errorlevel 1 (
    echo [ERREUR] Creation de l'environnement Python impossible.
    exit /b 1
  )
)

echo Installation des dependances Python...
"%VENV_PY%" -m pip install -r "%BACKEND%\requirements.txt"
if errorlevel 1 (
  echo [ERREUR] Installation des dependances backend impossible.
  exit /b 1
)

echo Installation des dependances mobiles verrouillees...
pushd "%MOBILE%"
call npm ci
if errorlevel 1 (
  popd
  echo [ERREUR] Installation npm ci impossible.
  exit /b 1
)
popd

if /i "%MODE_BDD%"=="locale" goto :mysql_pret
echo Demarrage de MySQL local avec Docker...
docker compose --env-file "%LOCAL_DB_ENV%" -p cantine-mobile-local -f "%COMPOSE_FILE%" up -d mysql
if errorlevel 1 (
  echo [ERREUR] Impossible de demarrer MySQL avec Docker Compose.
  exit /b 1
)
for /L %%I in (1,1,60) do (
  docker compose --env-file "%LOCAL_DB_ENV%" -p cantine-mobile-local -f "%COMPOSE_FILE%" exec -T mysql mysqladmin ping -h 127.0.0.1 -u cantine_user -p%CANTINE_MYSQL_PASSWORD% >nul 2>nul
  if not errorlevel 1 goto :mysql_pret
  timeout /t 2 /nobreak >nul
)
echo [ERREUR] MySQL ne repond pas apres 120 secondes.
exit /b 1

:mysql_pret
set "ENVIRONNEMENT=developpement"
set "MODE_PAIEMENT=SIMULATION"
if /i "%MODE_BDD%"=="docker" goto :configurer_bdd_docker
set "MYSQL_HOTE="
set "MYSQL_PORT="
set "MYSQL_UTILISATEUR="
set "MYSQL_MOT_DE_PASSE="
set "MYSQL_BASE="
set "URL_BDD_PERSONNALISEE="
goto :configurer_bdd_pret

:configurer_bdd_docker
set "MYSQL_HOTE=127.0.0.1"
set "MYSQL_PORT=3307"
set "MYSQL_UTILISATEUR=cantine_user"
set "MYSQL_MOT_DE_PASSE=%CANTINE_MYSQL_PASSWORD%"
set "MYSQL_BASE=cantine"

:configurer_bdd_pret
set "URL_FRONTEND=http://%IP_LAN%:8081"
set "FRONTEND_PUBLIC_URL=http://%IP_LAN%:8081"
for /f "delims=" %%S in ('py -3.12 -c "import secrets; print(secrets.token_urlsafe(48))"') do set "SECRET_JWT=%%S"
if not defined SECRET_JWT (
  echo [ERREUR] Generation de la cle locale du backend impossible.
  exit /b 1
)

echo Application des migrations et initialisation des donnees...
pushd "%BACKEND%"
"%VENV_PY%" -m alembic upgrade head
if errorlevel 1 (
  popd
  echo [ERREUR] Migration de la base locale impossible.
  exit /b 1
)
"%VENV_PY%" initialiser_bdd.py
if errorlevel 1 (
  popd
  echo [ERREUR] Initialisation de la base locale impossible.
  exit /b 1
)
popd

echo Adresse API mobile : http://%IP_LAN%:8000/api/v1
start "Backend Cantine" "%ComSpec%" /k "cd /d ""%BACKEND%"" && ""%VENV_PY%"" -m uvicorn app.main:application --reload --host 0.0.0.0 --port 8000"
set "API_PRETE="
for /L %%I in (1,1,30) do (
  powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/sante' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch { }; exit 1" >nul 2>nul
  if not errorlevel 1 set "API_PRETE=1"
  if defined API_PRETE goto :backend_pret
  timeout /t 2 /nobreak >nul
)
echo [ERREUR] L'API n'a pas repondu. Consultez la fenetre Backend Cantine.
exit /b 1

:backend_pret
echo API operationnelle. Le telephone et le PC doivent etre sur le meme Wi-Fi.
echo Autorisez Python et Node.js dans le pare-feu Windows si necessaire.
set "EXPO_PUBLIC_API_URL=http://%IP_LAN%:8000/api/v1"
pushd "%MOBILE%"
call npm run start -- --lan
set "CODE_SORTIE=%ERRORLEVEL%"
popd
exit /b %CODE_SORTIE%
