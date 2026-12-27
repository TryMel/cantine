# Cantine Mobile

Application compagnon React Native avec Expo SDK 54 et Expo Router. Les rôles
mobiles sont `ETUDIANT` et `DAME_CANTINE`; l'administration reste sur le web.

## Démarrage local

1. Installer Node.js 20 ou plus récent.
2. Copier `.env.example` vers `.env` puis définir `EXPO_PUBLIC_API_URL`.
3. Depuis `cantine-mobile/` :

```powershell
npm install
npx expo start
```

Pour un téléphone physique, l'URL doit pointer vers l'adresse IP LAN du serveur
FastAPI, accessible depuis le téléphone. `localhost` désigne le téléphone lui-même.

## Comptes et API

La connexion utilise l'API FastAPI existante. L'étudiant se connecte avec son
matricule, le code de sa cantine et son mot de passe. La cantine peut se connecter
avec son e-mail ou son code marchand. Les jetons sont conservés dans
`expo-secure-store`; le rôle `ADMIN` n'ouvre aucun espace mobile.

Les achats passent par Djamo (`POST /api/v1/paiements/initier`). Le serveur doit
être configuré pour Djamo et l'URL de retour doit être accessible avant de publier.
Les plats publics sont filtrés par date sur le téléphone à partir de
`GET /api/v1/public/menu`.

## Mises à jour OTA avec EAS

Associer d'abord l'application à un projet Expo (une seule fois) :

```powershell
npx eas-cli login
npx eas-cli init
```

L'identifiant EAS factice de `app.json` est remplacé par `eas init`. Vérifier que
`updates.url` et `extra.eas.projectId` contiennent ensuite le même identifiant réel.
Construire l'APK Android interne :

```powershell
npx eas-cli build --profile preview --platform android
```

Publier une mise à jour OTA sur le canal de test :

```powershell
npx eas-cli update --branch preview --message "Correction affichage ticket"
```

Pour la production, utiliser le profil `production` et publier sur la branche
`production`. Une mise à jour OTA ne remplace pas un build natif lorsque les
permissions, plugins ou dépendances natives changent.
