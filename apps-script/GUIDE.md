# Installer MoussHub sur ton compte Google

À faire une seule fois, de préférence **sur ton ordinateur** (environ 5 minutes).
Les 3 fichiers à copier sont dans ton Google Drive, dossier **« MoussHub – installation »** (privé, visible par toi seul).

## 1. Créer le projet
1. Va sur https://script.google.com avec ton compte Google habituel.
2. Clique sur **Nouveau projet**, puis sur « Projet sans titre » en haut et renomme-le **MoussHub**.
3. Clique sur la roue dentée **Paramètres du projet** (à gauche) et coche **« Afficher le fichier manifeste "appsscript.json" dans l'éditeur »**.

## 2. Coller les 3 fichiers
Reviens sur **Éditeur** (l'icône `< >` à gauche).
1. **Code.gs** : efface tout ce qu'il contient et colle le contenu de `Code.gs`.
2. **appsscript.json** : efface tout et colle le contenu de `appsscript.json`.
3. Clique sur **+** à côté de « Fichiers », puis **HTML**, et nomme-le exactement **Index** (sans `.html`). Efface tout et colle le contenu de `Index.html`.
4. Enregistre (icône disquette, ou Ctrl+S / Cmd+S).

Pour copier un fichier depuis Drive : sur ordinateur, clic droit → **Ouvrir avec** → **Éditeur de texte** (ou télécharge-le et ouvre-le avec un éditeur de texte), puis tout sélectionner (Ctrl+A / Cmd+A) et copier.

## 3. Donner les autorisations
1. En haut de l'éditeur, ouvre **Code.gs**, choisis la fonction **getAll** dans la liste, puis clique sur **Exécuter**.
2. Clique sur **Examiner les autorisations** et choisis ton compte.
3. Google affiche « Google n'a pas validé cette application » : c'est normal pour un programme perso. Clique sur **Paramètres avancés**, puis **Accéder à MoussHub (non sécurisé)**.
4. Lis la liste des permissions (Gmail en lecture seule, Agenda, Drive en lecture et les fichiers créés par MoussHub), puis **Autoriser**.

Le fichier « MoussHub – données.json » est alors créé dans ton Drive, avec tes matières déjà dedans.

## 4. Publier l'appli
1. En haut à droite : **Déployer** → **Nouveau déploiement**.
2. Clique sur la roue dentée à côté de « Sélectionner le type » → **Application Web**.
3. **Exécuter en tant que : Moi**. **Qui a accès : Moi uniquement**.
4. **Déployer**, puis copie l'**URL de l'application Web** (elle finit par `/exec`).

## 5. Sur l'iPhone et l'iPad
1. Ouvre l'URL dans **Safari**, connecté à ton compte Google.
2. Partager → **Sur l'écran d'accueil**.

Envoie l'URL à Claude : il branchera le raccourci avec ton icône MH dessus.

## Mettre à jour plus tard
Quand Claude modifie MoussHub, recolle le ou les fichiers modifiés, puis :
**Déployer** → **Gérer les déploiements** → icône crayon → **Version : Nouvelle version** → **Déployer**.
L'URL ne change pas.

## Bon à savoir
- Google affiche un bandeau gris en haut de la page (« Cette application a été créée par un utilisateur de Google Apps Script ») : c'est normal pour les applis perso.
- Tes données restent sur ton compte Google. Pour tout arrêter : supprime le projet sur script.google.com, ou retire l'accès dans les paramètres de ton compte Google (Sécurité → Accès des applications tierces).
