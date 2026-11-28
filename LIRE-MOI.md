# Maintenance de Sterling

## Aperçu local

Installe Node.js 22 ou ultérieur, puis lance `node preview.js` depuis la racine. Ouvre `http://127.0.0.1:8000/`. L’accès initial au dossier se trouve dans `prive-local/ACCES.txt`. L’aperçu utilise son propre stockage navigateur. Fais un export chiffré pour transférer des notes depuis une autre adresse.

## Mettre à jour la fiche

1. Modifie `prive-local/dossier.html`.
2. Lance `node prepare.js` dans un terminal interactif et saisis deux fois le mot de passe du dossier. La saisie est masquée. Réutilise le mot de passe actuel pour une mise à jour ordinaire.
3. Recharge l’aperçu et ouvre le dossier. Si tu as changé le mot de passe du dossier, indique aussi le mot de passe habituel du carnet dans le champ facultatif. Conserve les mots de passe qui servent encore à lire tes sauvegardes.
4. Vérifie les changements avec `git status --short` et `git diff --stat`. Ajoute la nouvelle version de `site/vault.json` à Git après vérification.

## Gérer les notes

Le carnet enregistre ses notes chiffrées dans le navigateur. Choisis un mot de passe distinct dans le champ facultatif dès la première utilisation si tu veux des identifiants séparés. Si le champ est vide, le carnet prend le mot de passe du dossier comme mot de passe initial. Le carnet chiffre chaque sauvegarde avec son propre sel et conserve ce sel dans la sauvegarde.

Exporte une sauvegarde chiffrée avant de changer de navigateur, d’adresse ou d’appareil. Pour la restaurer, ouvre le dossier en renseignant le mot de passe utilisé pour la sauvegarde dans le champ du carnet, puis importe le fichier. Les sauvegardes v1 s’ouvrent avec le mot de passe de la fiche qui les a créées. Le carnet les convertit en v2 lors de la lecture locale ou de l’import.

## Vérifier avant de publier

- Ouvre la page publique, vérifie qu’un mauvais mot de passe est refusé, puis teste le déverrouillage, l’enregistrement, le verrouillage et l’import d’une note d’essai.
- Exécute `git ls-files` et `git diff --cached --stat` après mise en index. Vérifie que ni `prive-local/`, ni une sauvegarde, ni un fichier d’accès n’y figurent. Relis les fichiers ajoutés et le diff indexé pour repérer toute valeur sensible. `git check-ignore prive-local/ACCES.txt prive-local/dossier.html` doit afficher les deux chemins.
- Quand la publication est autorisée, sélectionne **GitHub Actions** sous **Settings → Pages → Build and deployment**, puis lance manuellement **Publier Sterling sur GitHub Pages** dans l’onglet **Actions**. Le workflow envoie uniquement les cinq fichiers publics explicitement listés, dont le dossier chiffré.
