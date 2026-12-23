# Mettre l'application en ligne

Compter une demi-heure, sans carte bancaire. À la fin vous aurez deux adresses :

- `https://VOTRE-COMPTE.github.io/challenges/` pour les évaluateurs, sur téléphone
- `https://VOTRE-COMPTE.github.io/challenges/admin.html` pour l'organisateur, sur ordinateur

Pour essayer avant : ouvrez `admin.html` puis `index.html` dans le même navigateur. Tant que `config.js` est vide, l'application tourne en mode démo, sans partage entre appareils.

## 1. Créer la base de données (Firebase)

1. Allez sur https://console.firebase.google.com avec un compte Google et créez un projet. Google Analytics est inutile.
2. Menu **Firestore Database**, puis **Créer une base de données**. Choisissez une région en Europe et le **mode production**.
3. Onglet **Règles** : remplacez tout par le contenu du fichier `firestore.rules`, puis **Publier**. Sans cette étape, rien ne fonctionne.

## 2. Créer le compte organisateur

1. Menu **Authentication**, puis **Commencer**. Activez **Adresse e-mail/Mot de passe**.
2. Onglet **Utilisateurs**, **Ajouter un utilisateur** : votre adresse e-mail et un mot de passe d'au moins 8 caractères.
3. Sur la ligne de ce compte, copiez l'**ID utilisateur** (UID).
4. Retournez dans **Firestore**, onglet **Données**, **Commencer une collection** : ID de collection `admins`, puis collez l'UID comme **ID du document**. Ajoutez un champ `role`, type string, valeur `organisateur`, puis enregistrez. C'est ce qui donne les droits d'organisateur.

Les évaluateurs se créent ensuite dans l'application, onglet Évaluateurs.

5. Onglet **Paramètres** de Authentication, **Actions des utilisateurs** : laissez la **création** de compte cochée (l'application en a besoin pour ajouter les évaluateurs) et décochez la suppression. Un compte créé par un inconnu n'ouvre aucun accès : seuls les évaluateurs ajoutés par l'organisateur sont acceptés.

## 3. Relier l'application à la base

1. Dans Firebase, roue dentée, **Paramètres du projet**, **Vos applications**, icône `</>`. Donnez un nom, sans cocher Hosting.
2. Firebase affiche `apiKey`, `authDomain`, `projectId`, etc. Recopiez ces valeurs dans `config.js`.

Ces valeurs peuvent être publiques : ce sont les règles et les codes qui protègent les données. GitHub peut signaler la clé `apiKey` par e-mail, c'est normal. N'écrivez jamais les codes d'accès dans un fichier.

## 4. Publier la page (GitHub Pages)

1. Sur https://github.com, créez un dépôt public nommé `challenges`.
2. **Add file**, **Upload files** : glissez tout le contenu du dossier, sous-dossiers compris, puis **Commit changes**.
3. **Settings**, **Pages** : source **Deploy from a branch**, branche `main`, dossier `/ (root)`, **Save**. L'adresse apparaît après une ou deux minutes.

## 5. Répéter avant le jour J

1. Ouvrez l'adresse admin, inscrivez deux joueurs fictifs, puis créez deux accès dans l'onglet Évaluateurs.
2. Avec deux téléphones, notez chacun un joueur. Passez l'un en mode avion, notez, puis remettez le réseau.
3. Vérifiez que tout arrive dans l'onglet Suivi, puis effacez les données dans Réglages.
4. Dans Réglages, choisissez l'épreuve qui départage les égalités, d'après le règlement.

## Le jour J

- Chaque évaluateur scanne son QR code (onglet Évaluateurs) ou ouvre son lien personnel, **avec du réseau** la première fois. Le lien vaut code d'accès : envoyez-le seulement à la personne concernée.
- Sans réseau ensuite, les notes restent sur le téléphone et partent au retour de la connexion. Il ne faut pas vider les données du navigateur avant de lire « Tout est enregistré ».
- Deux personnes ont noté le même joueur ? Rien n'est écrasé : l'onglet Suivi vous demande quelle note garder.

## Après

Exportez les résultats, puis Réglages, **Effacer les données**. Ce sont des données de mineurs : prévenez les parents de leur usage et ne les gardez pas plus longtemps que nécessaire.
