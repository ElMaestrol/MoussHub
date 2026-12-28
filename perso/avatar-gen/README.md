# Figurine réaliste : fabrication du fichier `MoussHub – figurine.glb`

Corps généré avec MPFB2 (MakeHuman pour Blender, données sous licence CC0), yeux MakeHuman (CC0).
Peau, cheveux courts, sourcils et barbe naissante sont peints par programme (pas de texture tierce).

Étapes (Blender 4.2 en Python, module `bpy`, avec l'extension MPFB2 installée) :

1. `1_corps.py` : corps (jeune homme athlétique), squelette « game_engine », yeux, short,
   morphs (lourd, fin, muscle, sec) et expressions (sourire, cligne, bouche, sourcils, moue),
   puis cuisson des positions, normales et occlusion dans l'espace UV.
2. `2_reperes.py` : repères du visage (yeux, menton).
3. `3_masques.py` : masques cheveux, sourcils, cils, barbe, lèvres.
4. `4_peau.py` : texture de peau (bruit 3D sans coutures, rougeurs, ongles, paumes), rugosité, normales.
5. `5_zones.py` : zone musculaire de chaque sommet (rangée dans la couleur de sommet : R = zone × 8, V = cheveux).
6. `6_export.py` : export .glb (≈ 2,7 Mo).

Les chemins en tête des scripts pointent vers le dossier de travail utilisé lors de la fabrication : adapte-les.
