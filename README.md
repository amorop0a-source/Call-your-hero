# Call of Characters — version 1.2.0

Application Android (WebView) + interface web + serveur Node.js pour discuter vocalement en temps réel avec des personnages fictifs interprétés par IA.

## Nouveautés de la version 1.2

- Choix de voix synthétique par personnage : `marin` ou `cedar` (voix recommandées par la documentation Realtime).
- Le personnage lance automatiquement la première scène au début de l’appel.
- Instructions RP renforcées : continuité, cohérence du personnage, réactions contextualisées et respect des choix du joueur.
- Scénario de départ personnalisable pour chaque personnage créé.
- Transcription mieux structurée, avec une seule étiquette par prise de parole.

## Fonctionnalités initiales

- Catalogue avec recherche et filtres : tous, favoris, créations personnelles.
- Ajout, modification et suppression de personnages personnalisés.
- Favoris et historique local des appels récents.
- Écran d'appel avec durée, transcription reçue, microphone muet/réactivé et raccrochage.
- Écran d'information avant le premier appel.
- Connexion vocale WebRTC via des identifiants temporaires générés par le serveur.
- Clé API conservée côté serveur, jamais intégrée à l'application Android.
- WebView Android limitée au domaine HTTPS configuré, sans accès aux fichiers locaux.

## Important : ce projet n'est pas encore un APK prêt à installer

Le ZIP contient le code source prêt à être déployé. La connexion vocale réelle nécessite un déploiement HTTPS et une clé API configurée par un adulte responsable. Aucun secret API n'est inclus.

L'API Realtime est facturée séparément de ChatGPT. Les tarifs peuvent évoluer ; vérifier la page officielle avant activation : https://platform.openai.com/pricing/ . La configuration par défaut utilise `gpt-realtime-2.1` et les voix synthétiques `marin` et `cedar`, sélectionnables par personnage.

**Compte et facturation :** la création et la configuration du compte développeur, de la clé API et de la facturation doivent être effectuées par un adulte responsable. Ne partage jamais la clé API et ne la colle jamais dans le code Android.

## 1. Démarrer le serveur

Prérequis : Node.js 20 ou plus récent.

```bash
cd server
cp .env.example .env
# Un adulte responsable renseigne OPENAI_API_KEY dans .env
npm install
npm start
```

Le serveur écoute sur le port 3000 par défaut. Pour les tests locaux, l’interface et l’API sont servies sur la même origine. `ALLOWED_ORIGIN` peut rester vide ; si elle est renseignée, elle doit correspondre exactement à l’origine. Le dossier `server/` contient un Dockerfile et un modèle `render.yaml` pour préparer un déploiement. Un compte d’hébergement et une clé API doivent être gérés par un adulte responsable. Le serveur exige aussi un code privé `APP_ACCESS_CODE` en production avant de créer une session vocale. Une limitation simple par adresse IP est incluse, mais ce projet reste destiné à un usage personnel et privé : ne le publie pas comme service ouvert au public. Pour un usage multi-utilisateur, faire ajouter par un développeur une vraie authentification, des quotas par compte et une limitation de débit persistante.

## 2. Tester l'interface web

Ouvrir `http://localhost:3000` dans un navigateur compatible WebRTC. Le microphone fonctionne sur `localhost` pour les tests ; en production, HTTPS est nécessaire.

## 3. Construire l'application Android

1. Ouvrir le dossier `android/` dans Android Studio.
2. Fournir l’adresse HTTPS du serveur au build avec `-PwebAppUrl=https://votre-service.example` (le domaine est injecté dans l’application au moment de la compilation).
3. Synchroniser Gradle.
4. Lancer l'application sur un appareil Android pour tester les permissions microphone.
5. Pour générer l'APK : **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

Le résultat de compilation se trouve normalement dans `android/app/build/outputs/apk/debug/` pour une version debug.

## Données et confidentialité

- Personnages, favoris et historique sont enregistrés localement dans le navigateur/WebView de l'appareil.
- L'historique stocke le nom, l'heure et la durée de l'appel, pas l'audio.
- L'application n'enregistre pas volontairement les conversations audio.
- Les échanges vocaux sont transmis au service IA pour générer les réponses.
- Ne communique pas d'adresse, de numéro, de mot de passe, d'information scolaire ou d'autres données personnelles.

## Personnages et propriété intellectuelle

Les profils de franchises sont des interprétations de fan par IA. L'application n'est affiliée ni aux ayants droit ni aux acteurs, et ne cherche pas à reproduire leurs voix originales. Pour une diffusion publique ou commerciale, vérifier les droits sur les noms, univers et visuels utilisés.

## Vérification rapide

```bash
cd server
npm run check
```

Cette commande vérifie la syntaxe JavaScript du serveur et de l'interface. Elle ne remplace pas un test complet de l'appel vocal avec un compte API configuré.


## Déploiement assisté (adulte responsable)

1. Déployer le dossier `server/` comme service web Docker en utilisant le `Dockerfile` fourni (le `render.yaml` est un modèle).
2. Dans les variables privées du service, définir `OPENAI_API_KEY` avec une clé API créée et gérée par l’adulte responsable. Ne jamais coller cette clé dans l’application ou dans une conversation.
3. Vérifier `/api/health` : `ok` doit être `true` et `api_configured` doit être `true`.
4. Copier l’URL HTTPS publique du service (sans chemin supplémentaire) pour la compilation Android.
5. Compiler avec Android Studio. La voix nécessite Internet, l’autorisation du microphone et une facturation API configurée.


## Protection d’accès (version améliorée)

- En production, `APP_ACCESS_CODE` est obligatoire. Un adulte responsable doit choisir un code long et unique et le saisir dans les variables privées Render.
- Le code est demandé au moment de chaque appel et n’est pas enregistré dans l’historique local.
- `OPENAI_API_KEY` reste uniquement sur le serveur. Le code d’accès ne remplace pas une authentification complète : ne diffuse pas l’URL ni le code publiquement.

## Générer l’APK depuis GitHub (sans PC)

Le workflow `.github/workflows/android-apk.yml` compile un APK debug avec GitHub Actions. Après avoir déployé le serveur, ajoute dans GitHub > Settings > Secrets and variables > Actions > Variables une variable `WEB_APP_URL` contenant l’URL HTTPS Render. Puis ouvre Actions > Build Android APK > Run workflow. À la fin, télécharge l’artefact `Call-of-Characters-debug-apk`.

Le dépôt doit contenir le dossier `android/` et le workflow. L’APK généré est une version debug de test, pas une version Play Store signée.
