# Versions, mises à jour et retour arrière — rc.7

L'objectif est une passerelle utilisable sans TaHoma et sans connexion Internet quotidienne. La version candidate 1.0.0-rc.7 conserve le moteur radio de la rc.3, déjà épinglé à `cc84f234e10e846d2aacab5fe17483a72e1f71ea` (amont `7246a4c8ab55959e426ac627ed895662ddae8c3e`). Les fichiers d'interface et de configuration du fork évoluent séparément. Cette candidate n'est pas une release stable ni une attestation de sécurité.

## Identifier la version

Les deux profils Heltec déclarent `esphome.project` et la substitution `hioc_release`. Le capteur "Passerelle version HIOC" publie ce numéro et la page Système l'affiche lorsque l'état est reçu. La version ESPHome et celle du module web sont distinctes. Le numéro est celui déclaré à la compilation, pas une preuve de l'intégrité ni de la version exacte du code chargé. Une absence de valeur doit rester une absence, et non la dernière version disponible.

## Vérifier les versions sur un ordinateur

Depuis un clone du dépôt, sur un poste de confiance (Python 3.10+ ; bibliothèque standard) :

```sh
python scripts/check_io_updates.py --installed 1.0.0-rc.6
python scripts/check_io_updates.py --installed 1.0.0-rc.6 --online
```

La première commande compare au fichier local release-info.json, qui peut être ancien. La seconde contacte explicitement l'URL HTTPS publique et fixe du manifeste de la branche feature/web-dashboard. Aucun fichier de configuration, identifiant de carte, clé, mot de passe ni numéro installé n'est envoyé ; le serveur réseau voit naturellement l'adresse IP et les métadonnées de la requête. Pas de redirection ni d'utilisation de proxy ambiant. En cas d'échec, l'état reste inconnu.

La comparaison respecte l'ordre rc.9 < rc.10 < version finale du même numéro. Le manifeste ne propose que des candidates et n'est pas signé. Il ne garantit pas la réussite CI, n'est pas un mécanisme d'authentification de firmware et ne contient aucun lien arbitraire de téléchargement. Examiner le [changelog](../../CHANGELOG.md), [les commits](https://github.com/toby8541/home_io_control/commits/feature/web-dashboard/) et [les tests CI](https://github.com/toby8541/home_io_control/actions) pour la révision exacte. Ne pas traiter une indication comme une autorisation d'installer.

## Mettre à jour sans perdre l'installation

1. Vérifier la révision de départ, la révision cible exacte (SHA Git complet) et les notes de version. Ne jamais compiler depuis une référence mouvante pour une installation validée. Conserver la version ESPHome et le code/dépendances nécessaires, en particulier pour un futur usage hors ligne.
2. Effectuer une [sauvegarde chiffrée](sauvegarde-restauration.md), vérifier l'archive et conserver une copie du YAML, des modules locaux, des secrets et du firmware personnel précédent sur stockage protégé. Si 1W est utilisé, sauvegarder séparément l'état des compteurs.
3. Récupérer les fichiers de la révision cible sur le poste de confiance, comparer les différences et conserver le YAML de l'installation, les identités IO, le réseau, les identifiants API/OTA et les équipements. Adapter le profil et les modules ensemble ; ne pas remplacer le YAML réel par un exemple vierge.
4. Mettre à jour la version déclarée et épingler external_components au SHA choisi. Valider et compiler avec ESPHome. Ne pas utiliser un binaire issu de CI : il contient des identifiants fictifs. Laisser le serveur web OTA désactivé.
5. Installer sur le réseau local via l'OTA native ESPHome protégée ou USB en cas de besoin. Ne jamais interrompre volontairement l'alimentation pendant le flash. Tester la connexion, les appareils, les retours d'état, les télécommandes, les automatisations et le fonctionnement sans Internet.
6. Si un test échoue, restaurer les fichiers et versions précédentes vérifiées et recompiler / reflasher via OTA native si accessible, sinon USB en suivant les instructions ESPHome. Ne jamais faire fonctionner deux passerelles ayant la même identité radio ; ne pas restaurer à l'aveugle des compteurs 1W obsolètes.

Le retour arrière est une procédure manuelle, pas un bouton de restauration automatique de partition. Le manifeste désigne une révision précédente de développement dont la CI a réussi, mais aucune version n'est encore validée matériellement. Garder TaHoma comme recours jusqu'à validation complète.

## Maintenance amont

Suivre [la procédure de fusion reproductible](synchronisation-amont.md). Une évolution radio doit être intégrée en conservant l'historique, puis revue et testée avant de modifier la référence épinglée. Aucun firmware ne se met à jour automatiquement, aucune requête Internet ne part du module web.

## rc.10

Les profils épinglent désormais le commit de classification des covers `25078cb72969767641f1ddcb4ff46e786a97d84a` (base protocolaire amont inchangée). Le numéro déclaré est rc.10. Utiliser ensemble profils, interface et composant de la même candidate.

## rc.11

Les profils épinglent le commit d'accesseurs lecture seule `77cc67a4da19d01739710c73633d019bd3bceace` ; utiliser ensemble le profil, le module OLED, son en-tête et le module web rc.11 si applicable. La base protocolaire n'a pas changé.

## rc.20 — assistant d'ajout

Cette candidate ne modifie pas le composant radio : conserver le SHA épinglé par rc.19, `f4bf5a6fea1999e0f292678c64f8a8b99a8264db`. Le nouveau module web est embarqué lors de la compilation. Voir [le guide de passage rc.19 vers rc.20](mise-a-jour-rc20.md). La vérification en ligne continue de consulter la branche publique historique `feature/web-dashboard` et ne suit pas encore la branche candidate rc.20 ; consulter le manifeste de la branche candidate pour comparer les versions.

## rc.21 — modes simple et avancé

Conserver le SHA radio de rc.20. Le nouveau profil d’appairage est privé et distinct de la migration. Pour une passerelle quotidienne existante, suivre [la mise à jour rc.21](demarrer-rc21.md#4-mise-à-jour-depuis-la-rc20) ; ne pas régénérer les clés. La vérification en ligne continue de consulter feature/web-dashboard.
