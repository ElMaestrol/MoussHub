# MoussHub

Tableau de bord d'études personnel (ING1 Maths appliquées, CY Tech).

- `index.html` : l'application complète, en un seul fichier.
- `raccourci/` : petite page avec l'icône MoussHub. Ajoutée à l'écran d'accueil du téléphone, elle ouvre directement MoussHub.
- Version actuelle : hébergée comme artefact Claude (https://claude.ai/artifact/GjL3tDYGyBCLEf2mryTnGT). La synchronisation (`claude.use("db")`) et les connecteurs Gmail, Google Agenda et Google Drive (`claude.use("mcp")`) sont fournis par Claude.
- Pour un hébergement autonome : remplacer la couche `db` par Supabase ou Firebase, et la couche `mcp` par une connexion Google OAuth. Le reste de l'interface est réutilisable tel quel.
