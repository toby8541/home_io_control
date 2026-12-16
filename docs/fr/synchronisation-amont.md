# Synchronisation avec Home IO Control amont

## Révision rc.3 — 15 décembre 2026

- Dépôt amont : https://github.com/laberning/home_io_control
- Base commune : `0f3eb1842a5d57197386d0b40a6bc09b409ca961`
- Dernier commit amont intégré : `7246a4c8ab55959e426ac627ed895662ddae8c3e`
- Dernier commit de notre rc.2 avant fusion : `c0ccb6f3e8857e50f46faad079592778029f24a1`
- 10 commits amont, 77 fichiers modifiés ou ajoutés, 12 fichiers propres au fork avant fusion.
- Aucun chevauchement de chemins entre les modifications amont et celles du fork, vérifié sur les arbres Git complets.
- La fusion conserve les deux parents et l'attribution des commits. Main, dev et stable ne sont pas modifiées par cette opération.
- Le workflow Heltec V3 compile le composant local du commit testé (ESPHome 2026.11.3), avec des identifiants fictifs. Il teste la syntaxe JS et les tests Node, valide le YAML et compile le firmware ; il n'exécute pas la totalité des tests C++ du projet amont ni des essais sur matériel.

## Procédure reproductible (Git local)

Depuis un clone du fork, avec un arbre de travail propre :

```sh
git switch feature/web-dashboard
git pull --ff-only origin feature/web-dashboard
git remote -v
# Si le remote upstream n'existe pas :
# git remote add upstream https://github.com/laberning/home_io_control.git
git fetch upstream main
git merge-base HEAD upstream/main
git log --oneline HEAD..upstream/main
git diff --name-status "$(git merge-base HEAD upstream/main)" upstream/main
git diff --name-status "$(git merge-base HEAD upstream/main)" HEAD
git merge --no-ff --no-commit upstream/main
# Si conflit : résoudre et revoir les changements, ou git merge --abort.
git diff --cached --stat
# Vérifier la préservation des personnalisations et mettre à jour le changelog.
git commit -m "merge: synchronize upstream Home IO Control"
git push origin feature/web-dashboard
```

Ne pas forcer une mise à jour et ne pas fusionner vers stable sans revue, compilation réussie et validation sur matériel. Reproduire les tests dans [compilation CI](compilation-ci.md). Pour une installation réelle, épingler la révision validée dans external_components et conserver les secrets localement. La CI ne fournit pas de binaire prêt à flasher.

## Objectif fonctionnel

Remplacer TaHoma pour tous les appareils IO compatibles du propriétaire : inventaire, migration de l'identité, vérification des commandes et retours, sauvegarde protégée, essais sans Internet et sans TaHoma. Les appareils RTS ou incompatibles nécessitent une autre solution. Ne pas supprimer la passerelle d'origine avant validation complète.

Pour les versions rc.7 et suivantes, voir [le guide de mises à jour](mises-a-jour.md). Après une fusion radio revue, actualiser la référence radio épinglée dans les deux profils, le manifeste release-info.json et la fixture CI de façon cohérente ; conserver les versions précédentes et vérifier les résultats avant installation.
