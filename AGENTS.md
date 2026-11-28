# Travailler sur Sterling

- Place les pages et ressources publiques dans `site/`. Le dossier privé y apparaît uniquement sous la forme chiffrée `site/vault.json`.
- Garde la fiche source, les accès et les sauvegardes locales dans `prive-local/`, ignoré par Git. Évite de les copier dans les logs, les tests ou les fichiers publics.
- Maintiens la compatibilité avec les sauvegardes chiffrées existantes. Une régénération de la fiche doit laisser les notes lisibles avec le mot de passe habituel du carnet.
- Prévisualise avec `node preview.js`. Vérifie le périmètre de Git et de l’artefact Pages en suivant le guide de maintenance.
- Lance la publication uniquement à la demande de l’utilisateur.
