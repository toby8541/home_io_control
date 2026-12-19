# Assistant d'installation local — parcours historique de migration

**rc.21 :** [commencer ici](demarrer-rc21.md) pour l’assistant graphique et la nouvelle installation sans TaHoma. Le guide ci-dessous traite spécifiquement de la migration ; ne pas l’utiliser pour régénérer les clés d’une passerelle existante.

Ce nouvel assistant prépare les fichiers avant que la carte soit branchée. Il est conçu pour Windows et Linux, à partir d'une copie locale de notre dépôt. Il n'installe ni ESPHome ni un firmware, ne contacte pas TaHoma et n'exécute aucune commande radio. Il n'écrase aucun fichier existant. Le premier flash et la migration restent volontaires.

## 1. Préparer sur Windows

Télécharger la branche candidate depuis GitHub (Code > Download ZIP) ou cloner le dépôt. Décompresser dans un dossier de travail. Utiliser Python 3.10 ou plus récent et un terminal PowerShell dans le dossier du dépôt.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install PyYAML==6.0.3
.\.venv\Scripts\python.exe scripts/install_io.py prepare "$HOME\HomeIO-installation"
```

Sous Linux :

```bash
python3 -m venv .venv
.venv/bin/python -m pip install PyYAML==6.0.3
.venv/bin/python scripts/install_io.py prepare "$HOME/HomeIO-installation"
```

L'installation initiale de PyYAML peut nécessiter Internet. L'assistant lui-même est hors ligne. Choisir un dossier neuf hors du dépôt, sur un disque local protégé, pas une synchronisation cloud. Ajouter --without-oled si on ne souhaite pas l'écran. Ne pas tenir le bouton PRG pendant la mise sous tension et connecter l'antenne avant alimentation.

Confirmer la préparation, saisir le SSID et le mot de passe Wi-Fi 2,4 GHz sans écho, puis confirmer le mot de passe. Aucun secret sur la ligne de commande ou à l'écran. L'assistant génère une identité IO provisoire et sa clé, une clé API base64, les mots de passe OTA et web. Ils restent en clair dans migration/secrets.yaml (permissions POSIX restrictives ; Windows : vérifier les ACL). Ne jamais partager le dossier.

## 2. Résultat

| Dossier | Contenu |
|---|---|
| migration | io-homecontrol.yaml, secrets.yaml, fichiers OLED si choisis |
| quotidien | io-homecontrol.yaml.example (modèle non actif), fichiers du tableau de bord |
| racine | LISEZ-MOI.txt, release-info.json |

Le modèle quotidien ne contient ni secrets supplémentaires ni appareils fictifs. L'assistant ne peut pas savoir si TaHoma est migrée. Il ne rend pas le modèle quotidien actif et ne copie pas de configuration sur Home Assistant. Conserver les fichiers de migration et le modèle quotidien séparés.

## 3. Premier démarrage ESPHome

1. Dans Home Assistant OS, ouvrir ESPHome Device Builder, créer io-homecontrol, remplacer le YAML de ce nouvel appareil par le profil migration.
2. Copier les fichiers OLED dans le même dossier que le YAML si utilisés. Fusionner manuellement les entrées de secrets nécessaires dans le secrets.yaml partagé : ne jamais écraser celui d'autres appareils et ne jamais dupliquer les entrées. Les Wi-Fi existants peuvent être conservés s'ils sont corrects.
3. Vérifier la configuration dans ESPHome puis compiler, flasher par USB (câble de données). Ne pas flasher les binaires de CI. Le profil est épinglé à la révision du manifeste, cible CI ESPHome 2026.12.1. Ajouter ensuite l'appareil ESPHome à HA avec sa clé API locale. Vérifier l'écran et la radio.

Contrôle facultatif des formats sur le poste local :

```powershell
.\.venv\Scripts\python.exe scripts/install_io.py check-secrets "$HOME\HomeIO-installation\migration\secrets.yaml" --daily
```

Ce contrôle refuse les doublons, vérifie Wi-Fi, longueurs IO, format base64 de la clé API, longueur des mots de passe et permissions POSIX. Aucun contenu n'est affiché. Il ne valide pas le YAML ESPHome, la qualité des mots de passe existants, les ACL Windows ni la validité des clés sur le matériel.

## 4. Migration TaHoma et mode quotidien

Suivre [migration privée](migration-tahoma.md). Ne jamais copier le journal contenant la clé dans le navigateur ou dans un chat. Remplacer les deux secrets provisoires dans le secrets.yaml **réel**, conserver les mots de passe et les équipements détectés. Recompiler et tester. Les valeurs provisoires du dossier de préparation ne doivent plus être utilisées ensuite.

Après validation, sauvegarder la configuration réelle (y compris les fichiers OLED) avec [l'outil de sauvegarde chiffrée](sauvegarde-restauration.md). Comparer le modèle quotidien au YAML réel : conserver toutes les déclarations, valeurs récupérées, options et automatismes ; passer les trois options de migration à false, les logs à INFO, copier les deux fichiers web et ajouter le package hioc_web à la section packages existante. Vérifier les identifiants web locaux. Ne jamais remplacer le YAML rempli par le modèle vide. Valider et flasher manuellement par OTA native. Ne pas exposer HTTP sur Internet.

## 5. Essais avant version stable

Utiliser la [checklist d'installation](installation.md), [les essais portails](portails.md), [les essais OLED](ecran-oled.md) et [le guide de restauration](sauvegarde-restauration.md). Tester le fonctionnement local sans Internet et sans HA, puis la reprise avec TaHoma hors tension, sans effacer cette dernière. Vérifier l'Axovia sous surveillance, sans neutraliser les protections. Les groupes de volets excluent les accès connus et les types non vérifiés ; la configuration physique doit être correcte.

La CI teste la génération des deux modèles (avec/sans OLED), les formats, l'absence d'écrasement et la confidentialité de la sortie avec données synthétiques, puis compile les profils standard. L'assistant ne certifie pas l'installation et n'effectue aucune action automatique sur Home Assistant ou les moteurs.
