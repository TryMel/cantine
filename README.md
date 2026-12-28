# Gestion de cantine

Application mobile Expo et PWA de gestion de menus, commandes étudiantes, tickets de retrait et soldes de cantine.

## Pré-requis

- Python 3.11 ou plus récent pour le backend
- Node.js 20.19 ou plus récent et npm pour le mobile Expo SDK 54
- MySQL 8.0.46 (compatible MySQL 8)
- Docker Desktop ou un serveur MySQL 8 local configuré dans `cantine-backend/.env` pour le lancement mobile

Le backend est dans `cantine-backend/` et le frontend dans `cantine-frontend/`. Toutes les tables et colonnes SQL ainsi que les routes et écrans applicatifs utilisent des noms français. Le frontend utilise le Pages Router : aucun fichier `page.tsx` n'est créé.

## Backend (à lancer en premier)

Dans PowerShell, depuis `C:\STARTUP\cantine` :

```powershell
Set-Location .\cantine-backend
python -m venv env
.\env\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Modifier `cantine-backend\.env` avec les paramètres locaux :

- `MYSQL_HOTE`, `MYSQL_PORT`, `MYSQL_UTILISATEUR`, `MYSQL_MOT_DE_PASSE` et `MYSQL_BASE`
- `SECRET_JWT` : clé aléatoire longue, différente en production
- `ADMIN_EMAIL` / `ADMIN_MOT_DE_PASSE` et `DAME_EMAIL` / `DAME_MOT_DE_PASSE`
- `URL_FRONTEND` si le frontend ne tourne pas sur `http://localhost:3000`

Le compte MySQL configuré doit pouvoir créer et modifier les tables. Créer la base si elle n'existe pas :

```sql
CREATE DATABASE cantine CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Puis appliquer la migration, créer les comptes initiaux et démarrer l'API :

```powershell
python -m alembic upgrade head
python initialiser_bdd.py
python -m uvicorn app.main:application --reload --host 0.0.0.0 --port 8000
```

Documentation interactive : `http://localhost:8000/docs`. Contrôle de santé : `http://localhost:8000/sante`.
Pour le mobile, définissez `EXPO_PUBLIC_API_URL` sur `http://<IPv4-de-cet-ordinateur>:8000/api/v1`, autorisez l'accès au port 8000 dans le pare-feu Windows si nécessaire, et placez le téléphone sur le même réseau.

Le script d'initialisation est réexécutable : il ne remplace pas les comptes, catégories ou paramètres déjà présents. Changez les mots de passe d'exemple dans `.env` avant de l'exécuter.

Il ajoute aussi les universités publiques ivoiriennes configurées dans le script, sans doublonner celles qui existent déjà. Elles sont proposées par ordre alphabétique dans l'API publique. Les étudiants créent leur compte par inscription et se connectent uniquement avec le matricule reçu; aucun mot de passe n'est demandé à l'inscription ou à la connexion. Les comptes cantine et administration restent alimentés par `DAME_EMAIL` / `DAME_MOT_DE_PASSE` et `ADMIN_EMAIL` / `ADMIN_MOT_DE_PASSE`.

**Important :** le matricule seul ne prouve pas l'identité de son détenteur. Toute personne qui le connaît peut ouvrir la session correspondante; ne partagez pas les matricules et prévoyez une vérification d'identité supplémentaire avant une mise en production.
Un seul appareil peut conserver une session active par compte : une nouvelle connexion invalide les jetons de l'appareil précédent. Après la migration correspondante, les utilisateurs devront se reconnecter une fois.

## Frontend

Dans une autre fenêtre PowerShell :

```powershell
Set-Location C:\STARTUP\cantine\cantine-frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Ouvrir `http://localhost:3000`. Pour compiler la version de production : `npm run build`, puis `npm start`.

## Lancement mobile en une commande Windows

Depuis la racine du dépôt, lancez `lancer_cantine_mobile.cmd`. Python 3.12, Node.js 20.19+ et npm sont requis. Si Docker Desktop est actif, le script démarre un MySQL isolé sur le port local 3307. Sinon, il utilise seulement un MySQL joignable sur la machine et configuré dans `cantine-backend/.env`; il refuse les bases distantes ou de production. Il installe ensuite les dépendances Python et mobiles, applique les migrations et les données initiales, puis lance FastAPI et Expo. Si le port 8000 est déjà pris, fermez d’abord la fenêtre du backend en cours.

Le backend est joignable sur le réseau local; le script configure automatiquement l’URL API avec l’adresse IPv4 du PC. Pour scanner le QR code avec Expo Go, le téléphone et le PC doivent être sur le même Wi-Fi. Autorisez Python et Node.js dans le pare-feu Windows si nécessaire. Le paiement simulé est activé. En mode Docker, la base est publiée uniquement sur `127.0.0.1:3307` et ses mots de passe aléatoires restent hors du dépôt dans `%LOCALAPPDATA%\CantineMobile\database.env`. Le script ne déploie rien sur Render et ne modifie pas un fichier `.env` déjà présent. Si le `.env` backend est absent, il est créé à partir de `.env.example`.

Fermez la fenêtre Expo avec `Ctrl+C` et la fenêtre « Backend Cantine » pour arrêter les applications. En mode Docker, MySQL reste démarré pour le prochain essai; pour l’arrêter sans supprimer les données locales :

```powershell
docker compose --env-file "$env:LOCALAPPDATA\CantineMobile\database.env" -p cantine-mobile-local -f .\docker-compose.mobile-local.yml down
```

Le lancement LAN ne convient pas à un téléphone connecté à un autre réseau. Pour tester hors du même Wi-Fi, utilisez un backend accessible publiquement ou un tunnel sécurisé et configurez l’URL API en conséquence.

## Flux disponibles

- Étudiant : inscription et connexion par matricule seul, menus du jour et du lendemain, panier, paiement Djamo ou simulé, tickets et profil.
- Dame de cantine : publication de plats et photos, stock, liste des commandes payées, validation du ticket et portefeuille.
- Administration : comptes cantine, activation des étudiants, paiements, reversements, heure limite J-1, achats directs et catégories.
- PWA : manifeste et service worker. Les tickets consultés sont conservés localement pour lecture hors connexion ; ils sont supprimés à la déconnexion.

Le mode de paiement simulé reste disponible. Djamo fonctionne en staging lorsque les identifiants correspondants sont configurés dans `cantine-backend\.env`; les clés Djamo restent exclusivement côté backend. Les webhooks signés confirment les paiements, créent le code ticket et règlent le stock réservé.

## Pages publiques et référencement

Les pages `/`, `/menu-public` et `/faq` sont publiques et indexables. Le menu public est lu depuis l'API FastAPI sans authentification. `/robots.txt`, `/sitemap.xml` et `/llms.txt` décrivent les pages publiques; les espaces privés et les routes API sont exclus des robots.

## Paiement Djamo

Dans `cantine-backend\.env`, configurez `DJAMO_ENV`, `DJAMO_BASE_URL`, `DJAMO_API_KEY`, `DJAMO_COMPANY_ID` et `DJAMO_WEBHOOK_SECRET`. `FRONTEND_PUBLIC_URL` et `BACKEND_PUBLIC_URL` sont les deux URLs publiques de référence; renseignez la même valeur `FRONTEND_PUBLIC_URL` dans `cantine-frontend\.env.local` pour les canoniques et le sitemap. En local, le webhook nécessite un tunnel HTTPS public (par exemple ngrok). Les identifiants staging restent exclusivement côté backend.

### Changement de domaine avant la mise en production

1. Modifiez dans `cantine-backend\.env` : `DJAMO_ENV=production`, `DJAMO_BASE_URL=https://api-civ.djamo.com`, les identifiants de production `DJAMO_API_KEY`, `DJAMO_COMPANY_ID`, `DJAMO_WEBHOOK_SECRET`, ainsi que `FRONTEND_PUBLIC_URL=https://mon-domaine.com` et `BACKEND_PUBLIC_URL=https://api.mon-domaine.com`. Reportez la même valeur `FRONTEND_PUBLIC_URL` dans `cantine-frontend\.env.local`.
2. Redémarrez FastAPI et reconstruisez/redémarrez Next.js pour actualiser les URLs canoniques et le sitemap.
3. Depuis `cantine-backend\`, exécutez une seule fois `python scripts/enregistrer_webhook_djamo.py` pour enregistrer l'URL HTTPS chez Djamo.

La protection de routes frontend est une aide d'interface uniquement ; toutes les permissions métier sont également vérifiées par l'API. Les secrets ne doivent jamais être ajoutés au dépôt : les fichiers `.env` et `.env.local` sont ignorés par Git.

## Tests backend

Depuis `cantine-backend/` :

```powershell
python -m pytest -q
```

Les tests utilisent une base SQLite temporaire en mémoire et ne modifient pas la base MySQL configurée. Les tests navigateur sont lancés avec Playwright sur l'application locale.
