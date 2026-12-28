# Section « Développement perso » : plan

Ce plan a été écrit avant le code et mis à jour à la fin du travail.

## 1. Technique

- **Où est le code.** Le code de la section est dans `perso/` : `data.js` (contenus), `fig.js` (figurine), `perso.js` (vues et logique), `perso.css`. `build.py` l'insère dans le script principal de `Index.html`, au repère `/*@@PERSO@@*/`, et dans le style, au repère `/*@@PERSOCSS@@*/`. La section partage donc `S`, `ui`, `put`, `del`, `render`, `toast`, `ring`…
- **Stockage.** Un 4ᵉ fichier, `MoussHub – perso.json`, est créé dans le même dossier que `MoussHub – données (v2).json`, jamais à la racine. Il ne contient que les collections `p*`. Aucun fichier existant n'est modifié.
- **Collections** (une donnée = un document `id → objet`) :

| Collection | Contenu |
|---|---|
| `pset` | `main` (réglages), `fig` (silhouette), `zones` (calibration du scan) |
| `pexo` | exercices ajoutés, modifiés ou masqués (un id d'exercice intégré = surcharge) |
| `pprog` | mes programmes |
| `pws` | séances de salle (`st: 'live'` ou `'done'`) |
| `pbody` | poids et mensurations |
| `pfight` | séances de boxe et de MMA |
| `pcomp` | compétitions |
| `pcardio` | séances de cardio |
| `pprod` | produits de skincare |
| `prout` | journal des routines (document = date) |
| `pdict` | exercices de diction ajoutés ou masqués |
| `pdlog` | séances de diction |
| `pwish` | liste d'envies |
| `phab` | habitudes |
| `phlog` | journal des habitudes (document = date) |
| `pplan` | séances prévues ponctuelles |

- **Synchro.** Tout passe par `put`/`del`, donc par la file d'envoi et la protection des formulaires. Les champs de la séance en direct sont dans un `form[data-f]`. Le minuteur de repos se met à jour sans redessiner la page.
- **Suppression.** `pdel()` retire l'élément, puis un bandeau « Annuler » reste affiché 8 s : un appui remet l'objet tel quel.
- **Export.** Un CSV par collection, créé par le serveur dans « MoussHub/Exports perso/<date> », pour éviter les téléchargements, peu fiables dans un iframe sur iPhone.

## 2. Figurine

- **Bibliothèque.** Three.js r147, version UMD, depuis jsdelivr : la dernière qui fournit encore `examples/js` (GLTFLoader, OrbitControls) sans modules. Elle n'est chargée qu'à l'entrée dans Perso.
- **Rendu à la demande.** Une image n'est calculée que quand quelque chose bouge. Rien n'est calculé si l'onglet est caché, si la figurine est hors écran (IntersectionObserver) ou sur une autre page.
- **Résolution.** Le rapport de pixels est plafonné à 2, et à 1,5 pour les gros scans sur mobile.
- **Silhouette.** Elle est construite par le code (ellipsoïdes lissés), sans aucun modèle externe. Chaque muscle est un maillage nommé, séparé et cliquable. Ses réglages : taille, poids (qui joue sur l'épaisseur), carrure, couleur de peau, coiffure et couleur des cheveux. La même description sert au repli 2D (projection en SVG, face et dos).
- **Mon scan.** Lecture du `.glb` depuis Drive :
  - Le serveur renvoie des morceaux de 3 Mo encodés en base64 (`glbChunk`). Il lit la plage voulue avec l'API Drive (`Range`) ou, en repli, le blob.
  - Le fichier est mis en cache dans IndexedDB, avec sa date de modification comme clé.
  - Après chargement, le modèle est remis debout (pivots enregistrés), mis à 1,8 m et posé au sol.
  - Les textures sont réduites à 2048 px sur mobile et 4096 px sur ordinateur.
  - Au-delà de 250 000 triangles sur mobile, ou de 1 000 000 sur ordinateur, la géométrie est allégée par regroupement de sommets (position + UV, pour garder la texture).
  - **Taille conseillée : 20 Mo au plus** (refus au-delà de 80 Mo).
- **Zones du scan.** Ellipsoïdes invisibles (`colorWrite=false`) : visage, bouche, tête, cou, épaules G/D, pectoraux G/D, cœur, abdos, bras G/D, poings G/D, dos, fessiers, cuisses G/D, mollets G/D.
  - Placement automatique selon les proportions de la boîte englobante.
  - Calibration : on touche le scan pour placer la zone, puis on règle taille, largeur, hauteur, profondeur et décalage, avec la symétrie gauche/droite. Le tout est enregistré dans `pset/zones`, avec l'id du fichier.
- **Gestes.** Rotation et pincement avec OrbitControls, sans déplacement latéral. Un appui sélectionne une zone (surlignage et étiquette), un double appui zoome dessus. Boutons Face, Dos, Recentrer. La carte de chaleur n'existe qu'en silhouette.
- **Carte de chaleur.** Séries des 7 derniers jours par muscle : un muscle principal compte 1 série, un muscle secondaire 0,5. Échelle :

| Séries | Couleur |
|---|---|
| 0 | gris |
| moins de 4 | bleu |
| 4 à 9 | vert |
| 10 à 20 | orange |
| plus de 20 | rouge |

- **Zones et rubriques.**

| Zone | Ouvre |
|---|---|
| Muscle | fiche muscle : exercices, dernières séances, records |
| Bras | choix : biceps, triceps, avant-bras |
| Dos | choix : grand dorsal, haut du dos, trapèzes, lombaires |
| Cuisses | choix : quadriceps, ischios, adducteurs |
| Épaules | choix : avant, côté, arrière |
| Visage | skincare |
| Bouche | diction |
| Cœur | cardio |
| Tête | habitudes |
| Poings | boxe et MMA |

## 3. Rubriques

- **Salle.** Au moins 80 exercices intégrés (vérifiés), filtrables par muscle et par matériel, avec démo YouTube (recherche). Ajout, modification et masquage.
  - 4 programmes modèles : full body 2 j, full body 3 j, haut/bas, push/pull/legs. Les miens sont copiables et modifiables.
  - Objectif par type de semaine : 2 en semaine de cours, 3 en semaine de travail. Le type est détecté avec `classDays` (au moins 2 jours de cours dans la semaine = semaine de cours) et peut être forcé.
  - Séance en direct : derniers chiffres affichés, suggestion de progression (voir plus bas), validation d'une série, repos sonore (même son que le Pomodoro, seul l'appareil qui l'a lancé sonne), ajout d'exercice, reprise après fermeture.
  - Suivi : historique, calendrier de 16 semaines, records, 1RM estimé (Epley : charge × (1 + reps/30)), séries par muscle et par semaine, courbe par exercice, poids et mensurations avec courbe.
  - Suggestion de progression : si toutes les séries ont atteint le haut de la fourchette avec un RPE de 9 au plus, charge plus l'incrément de l'exercice. Sinon, même charge avec une répétition de plus.
- **Boxe / MMA.** Séances, avec créneaux habituels en un appui. Compétitions et palmarès (place ou résultat), compte à rebours, poids comparé à la catégorie (−77 kg, +85 kg…).
- **Cardio.** Séances, objectif hebdomadaire en minutes. Rappel à partir du mercredi si on est sous 50 % de l'objectif.
- **Skincare.** Produits : étape, moment, fréquence, ouverture plus PAO (« période après ouverture », alerte à J-30 et à expiration). Routines du matin et du soir à cocher, série de jours tenus, conseils de base sans conseil médical.
- **Diction.** Bibliothèque (respiration, articulation, virelangues, lecture, rythme, projection). Séance du jour de 4 exercices tournants avec minuteur, auto-évaluation, régularité.
  - Enregistrement : MediaRecorder si le navigateur l'autorise. Le résultat est mémorisé. En cas de refus, une explication et l'import d'un fichier audio du Dictaphone pour l'écouter.
  - Les enregistrements restent sur l'appareil (IndexedDB, les 10 derniers).
- **Achats.** Envies avec statut, priorité et catégorie. Budget mensuel et total dépensé. Un produit skincare acheté peut être envoyé dans Mes produits.
- **Habitudes.** Quotidiennes ou hebdomadaires (objectif de n fois par semaine), séries, taux sur 30 jours.
  - Rappels dans l'appli à l'heure choisie (bandeau et bip, une fois par jour).
  - En option, une série récurrente dans Google Agenda : créée à l'activation, supprimée à la désactivation.

## 4. Intégration

- **Accueil.** Nouveau widget « Aujourd'hui perso » : routines, séance prévue, habitudes, rappel cardio, compétition proche.
- **Planning.** Les créneaux habituels de MMA et de salle et les séances prévues s'affichent dans l'agenda (couleur sport). Ils comptent comme occupés : aucune révision n'y est proposée. On peut annuler un créneau habituel pour un jour donné.
- **Chrono.** Option « Ajouter mes séances au Chrono » : le temps est compté sous « Sport ».

## 5. Cas limites

- Pas d'agenda chargé : le type de semaine vaut « cours » par défaut, avec une mention « à confirmer ».
- Séance en direct ouverte sur deux appareils : la dernière écriture gagne. Le son ne sonne que sur l'appareil qui a lancé le repos.
- Scan supprimé ou inaccessible : message, retour à la silhouette, calibration gardée.
- WebGL absent ou Three.js non chargé (réseau) : repli SVG.
- Changement de fichier de scan : la calibration est liée à l'id du fichier, et un nouveau placement automatique est proposé.
- Saisie vide ou absurde (reps ≤ 0, charge négative) : refusée avec un message.
