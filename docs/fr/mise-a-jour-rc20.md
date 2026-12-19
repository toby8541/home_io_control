# Tester la rc.20 en local

Cette candidate introduit l'assistant d'ajout d'appareils dans le tableau de bord. Aucun changement de code radio par rapport à rc.19. Les sources de la candidate sont disponibles sur la branche `candidate/rc.20-heltec-v3`. Télécharger ou extraire les sources ne modifie pas la passerelle.

## Essayer l'interface sans carte ni appairage

Décompresser l'archive source dans un dossier de travail. Installer Node.js 22 ou plus récent si nécessaire. Sous Windows, double-cliquer sur `Demarrer_simulateur_Windows.cmd`. Sur Linux, macOS, ou depuis un terminal Windows, ouvrir un terminal dans ce dossier :

```sh
node tests/browser/mock-esphome.mjs
```

Ouvrir http://127.0.0.1:8765 sur le même ordinateur. Choisir « Ajouter un appareil » et suivre un des parcours. Toutes les données du simulateur sont fictives. Aucun appareil réel, clé IO ou serveur Home Assistant n'est connecté ; arrêter par Ctrl+C. Internet n'est pas nécessaire pour lancer ce simulateur si Node.js est déjà installé.

## Mettre à jour une passerelle rc.19 existante (après validation uniquement)

1. Sauvegarder le YAML réel, les secrets et modules locaux sur un stockage protégé. Ne pas remplacer ses propres fichiers par la configuration exemple ou ses identifiants fictifs.
2. Conserver le profil quotidien, avec serveur HTTP authentifié, récupération de clé et boutons d'appairage désactivés.
3. Copier le nouveau `config/examples/io-web-dashboard.mjs` à côté du YAML actif (le package web existant reste compatible). Vérifier que le package `hioc_web` utilise bien le fichier local.
4. Si la passerelle est déjà en rc.19 avec le composant épinglé, garder le champ `external_components` sur `f4bf5a6fea1999e0f292678c64f8a8b99a8264db`. Modifier la substitution `hioc_release` en `"1.0.0-rc.20"` sans changer les autres paramètres. La cible de compilation du projet est ESPHome 2026.12.1. Si la passerelle est sur une version antérieure ou utilise un autre composant, suivre le [guide des mises à jour](mises-a-jour.md) ; ne pas supposer que le seul module web suffit.
5. Valider et compiler le YAML réel via ESPHome Device Builder. Vérifier flash/RAM et absence d'erreurs. Installer par OTA native uniquement après ces vérifications, sur le réseau local.
6. Tester la connexion, les commandes sur les appareils existants, les états, l'ouverture piétonne si déjà configurée et la navigation. Consulter [l'assistant d'ajout](gestionnaire-equipements.md) pour le nouveau parcours. Ne pas appairer ou réinitialiser un appareil à titre de simple test d'affichage.
7. Si besoin, restaurer le YAML et le module web rc.19 sauvegardés, recompiler et réinstaller via OTA native. Ne pas utiliser de firmware de CI.

La compatibilité matérielle avec toutes les motorisations n'est pas établie. La rc.20 reste une version candidate, distincte de stable. Aucune mise à jour automatique n'est effectuée. L'import aide à générer les déclarations cover, light et switch ; un reflash ESPHome est encore nécessaire. Le site local ne déclenche pas lui-même de scan ou d'appairage.
