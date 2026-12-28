# Figurine réaliste : fabrication du fichier `MoussHub – figurine.glb`

Corps généré avec MPFB2 (MakeHuman pour Blender, données sous licence CC0), yeux MakeHuman (CC0).
Peau, cheveux courts, sourcils et barbe naissante sont peints par programme (pas de texture tierce).

Étapes (Blender 4.2 en Python, module `bpy`, avec l'extension MPFB2 installée) :

1. `1_corps.py` : corps (silhouette d'athlète de combat : épaules, dos, bras et jambes renforcés, sangle abdominale, par les cibles MakeHuman),
   squelette « game_engine », yeux, short de boxe thaï (court, jambes évasées, ceinture plus haute à l'arrière, qui ne s'enfonce pas entre les fessiers),
   morphs (lourd, fin, muscle, sec) et expressions (sourire, cligne, bouche, sourcils, moue),
   puis cuisson des positions, normales et occlusion dans l'espace UV.
2. `2_reperes.py` : repères du visage (yeux, menton).
3. `3_masques.py` : masques cheveux, sourcils, cils, barbe, lèvres.
4. `4_peau.py` : texture de peau brun foncé (bruit 3D sans coutures, rougeurs, ongles, paumes), sillons des abdominaux, du sternum, des pectoraux, des dentelés et de la colonne, rugosité, normales.
4b. `4b_coutures.py` : bouche les marges claires autour des îlots UV (sinon liseré sous la mâchoire).
5. `5_zones.py` : zone musculaire de chaque sommet (rangée dans la couleur de sommet : R = zone × 8, V = cheveux).
6. `6_export.py` : export .glb (textures de relief/rugosité réduites à 1024 px).
7. Compression : `npx gltfpack@1.3.0 -i fig2.glb -o figurine.glb -cc -kn -km -ke -kv -vn 10 -vc 8`
   (meshopt, ≈ 0,7 Mo au lieu de 2,7 Mo ; l'appli charge le décodeur meshopt de three.js).

Les chemins en tête des scripts pointent vers le dossier de travail utilisé lors de la fabrication : adapte-les.
