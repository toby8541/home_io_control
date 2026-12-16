# Compilation automatique Heltec V3

Le workflow [Heltec V3 firmware CI](../../.github/workflows/heltec-v3-ci.yml) vérifie la syntaxe JavaScript, exécute les tests Node et valide puis compile le firmware ESPHome 2026.11.3 pour la Heltec V3 (SX1262). Il utilise le code radio du commit testé, pas une branche distante mouvante.

Il s'exécute lors de changements pertinents sur les branches feature/web-dashboard, dev et stable lorsque le workflow y est présent, et sur les demandes de fusion correspondantes. Dans un fork, activer GitHub Actions si GitHub le demande. Le lancement manuel via workflow_dispatch n'est disponible qu'une fois le workflow présent sur la branche par défaut.

Le script de préparation crée une configuration temporaire, ajoute un volet fictif et l'interface web, et génère des secrets aléatoires de test. Aucune clé personnelle n'est nécessaire. Aucun firmware de test n'est publié comme artefact ou flashé. La compilation ne prouve pas la compatibilité radio ni le bon fonctionnement sur matériel.

## Consulter les résultats

Ouvrir [Actions](https://github.com/toby8541/home_io_control/actions). Vérifier les deux tâches javascript et firmware, notamment Validate ESPHome configuration et Compile Heltec V3 firmware. En cas d'échec, consulter le journal de l'étape concernée.

## Reproduire localement

Depuis la racine du dépôt, sur Linux avec Python 3 et Docker :

```sh
TMP=$(mktemp -d)
python3 tests/web/prepare_compile.py "$TMP" daily
docker run --rm -v "$TMP:/config" ghcr.io/esphome/esphome:2026.11.3 config /config/io-homecontrol.yaml
docker run --rm -v "$TMP:/config" ghcr.io/esphome/esphome:2026.11.3 compile /config/io-homecontrol.yaml
```

Supprimer le répertoire temporaire après le test. Ne jamais flasher le binaire de CI sur une vraie installation. Garder la validation physique et la revue avant publication stable.

## rc.4

La CI compile les profils `migration` (sans serveur web) et `daily` (avec interface web, récupération désactivée) séparément et teste le contrôle de format des secrets avec des données synthétiques. Pour reproduire le second profil, utiliser un nouveau répertoire vide et remplacer `daily` par `migration`. Ne jamais utiliser un véritable fichier de secrets en CI.

## rc.6

Le job backup-restore installe la bibliothèque cryptography et exécute les tests de l'archive chiffrée, de la restauration et des refus de sécurité sur données fictives. Reproduction : `python -m pip install -r scripts/requirements-io-backup.txt` puis `python tests/web/test_io_backup.py`. Ne pas utiliser une véritable sauvegarde en CI.

## rc.7

Le job release-metadata vérifie le manifeste, l'ordre des versions candidates, la cohérence des profils et une requête HTTPS simulée sans accès réseau. Reproduction : `python tests/web/test_check_io_updates.py`. Les deux profils continuent d'être compilés séparément. La CI n'atteste pas l'intégrité d'un appareil ni le retour arrière réel.

## rc.8

Les tests Node couvrent également l'association des compagnons radio, les conflits, valeurs absentes et invalides, compteurs nuls et conseils de diagnostic. Aucun test de communication radio réelle dans la CI ; voir [protocole d'essais](diagnostics-radio.md).

## rc.9

Les tests Node vérifient les chemins de commande et la sélection groupée ; les deux profils compilent désormais un volet, une lumière et un interrupteur fictifs. La CI ne teste ni les interactions DOM réelles ni les mouvements radio.

## rc.10

Les fixtures incluent un portail gate_opener sous-type 58. Le composant génère les compagnons de classification ; les tests Node couvrent les refus de groupement et la revalidation avant envoi. Pas d'essai matériel ni navigateur dans la CI à ce stade.

## rc.11

Les deux profils incluent le module OLED local et la fixture copie les deux fichiers nécessaires. Le job oled-render compile et teste le formatage et les limites de pixels sur hôte C++17. La CI ne vérifie pas le panneau, l'alimentation Vext, le bouton ni les échanges radio physiques.

## rc.12

Le job installer-setup teste la préparation hors ligne des fichiers, le choix OLED, les formats, les refus d'écrasement et la sortie sans secrets. La compilation des deux profils standard reste distincte ; ni le flash USB ni la migration réelle ne sont automatisés.

## rc.13

Tests de non-régression des autorisations, contrôle des profils et secrets suivis, pip-audit et workflow CodeQL sur la branche candidate. Les résultats sont à vérifier dans Actions ; pas de test physique ni de garantie de sécurité complète.

## rc.14

Tests de télémétrie, âge des statuts et suivi non corrélé. Validation du module OLED sans rafraîchissement périodique par les deux compilations. Les tests navigateur et la consommation dynamique restent à faire.

## rc.15

Ajout d'une matrice navigateur Chromium/Firefox avec Playwright épinglé et serveur HTTP/SSE local synthétique. Voir [simulateur](simulateur-web.md) et [protocole matériel](validation-materielle.md).
