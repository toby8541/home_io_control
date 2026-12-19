# Home IO Control — démarrer simplement (rc.21)

La passerelle Heltec V3 remplace une box pour les appareils io-homecontrol compatibles. **Il n'est pas nécessaire de posséder TaHoma.** La rc.21 ajoute deux parcours de préparation et deux niveaux d'interface. Elle reste une version candidate : les essais physiques dépendent de chaque modèle.

## Choisir sa situation

- **Je n’ai pas de TaHoma :** créer une nouvelle identité IO. Les appareils neufs ou jusqu'alors commandés seulement par leurs télécommandes 1W peuvent être appairés directement, si le modèle est compatible. Ne pas chercher de clé TaHoma. Garder la clé générée dans le fichier de secrets, y compris lors des mises à jour.
- **Je possède déjà une TaHoma :** conserver la box et ses télécommandes ; suivre la [migration privée](migration-tahoma.md) pour votre propre installation. Éviter la réinitialisation des moteurs.
- **Ma Heltec fonctionne déjà :** ne pas exécuter l'assistant d'installation neuf ; il créerait une autre identité IO. Suivre la procédure de mise à jour plus bas.

## 1. Préparer les fichiers sur Windows

Télécharger les sources de la branche candidate, puis extraire le ZIP. Installer Python 3.12 avec Tkinter si le PC ne l'a pas. Sur Windows, l'installation standard de Python inclut habituellement Tkinter. L'assistant fonctionne hors ligne et ne nécessite pas PyYAML pour générer les fichiers.

Double-cliquer sur `Demarrer_installation_Windows.cmd`. Choisir son type d'installation, saisir le Wi-Fi 2,4 GHz (mot de passe masqué et confirmé), puis sélectionner un dossier privé et un nom de sous-dossier neuf. Laisser OLED coché pour une carte Heltec V3 avec écran.

Le bouton « Créer mes fichiers » génère des secrets aléatoires et les fichiers de configuration ; il ne modifie aucun fichier existant, ne détecte pas la carte et ne contacte ni TaHoma ni Home Assistant. Les fichiers restent en clair : conserver dans un dossier protégé, hors de GitHub et de tout partage public. Sur Windows, vérifier les droits d’accès. Ouvrir `LISEZ-MOI.txt` depuis le dernier écran.

Sur un système avec Python et Tkinter, on peut lancer graphiquement `python scripts/install_io_gui.py`. Le parcours terminal reste disponible :

```powershell
py -3 scripts/install_io.py prepare "$HOME\HomeIO-installation" --scenario new
```

Pour migrer une box existante, choisir `--scenario migration` (comportement historique de la CLI). L'option `--without-oled` retire le module écran. Le contrôle facultatif `check-secrets` requiert PyYAML : l'installer dans un environnement virtuel de confiance si nécessaire.

| Dossier créé | Utilisation |
| --- | --- |
| appairage (nouvelle installation) | Profil privé sans serveur web, secrets et OLED optionnel |
| migration (TaHoma existante) | Profil privé de migration, secrets provisoires et OLED optionnel |
| quotidien | Modèle non actif et fichiers du site local ; jamais de deuxième jeu de secrets |

## 2. Installer la carte et ajouter un appareil

1. Installer ESPHome Device Builder. Connecter l'antenne 868 MHz **avant** d'alimenter la Heltec. Créer une configuration `io-homecontrol.yaml` et copier les fichiers du dossier privé correspondant à la situation. Fusionner seulement les entrées de secrets nécessaires dans le `secrets.yaml` ESPHome ; ne pas écraser les secrets d'autres appareils.
2. Valider, compiler puis installer via USB, en utilisant un câble de données. Ajouter la passerelle dans Home Assistant avec la clé API locale. Le profil temporaire n'expose aucun serveur web, et l'OTA native reste protégée.
3. **Sans TaHoma :** conserver la clé IO générée. Le profil [premier appairage](../../config/examples/heltec-v3-appairage.yaml) expose Discover & Pair et Scan Paired Devices à Home Assistant, mais n'autorise pas la récupération de clé étrangère. Ne préparer qu'un seul appareil compatible à la fois, avec la procédure du fabricant, sans réinitialiser. Appuyer sur Discover & Pair et consulter Last Pairing Result. Si le résultat est incertain, essayer d'abord le recensement plutôt qu'un nouvel appairage.
4. **Avec TaHoma :** suivre la [migration privée](migration-tahoma.md), conserver le matériel et ne jamais partager les journaux de récupération.
5. Dans HA, écouter l’événement `esphome.home_io_control_action_result` avant de lancer Scan Paired Devices. Copier uniquement le champ `message` expurgé du résultat `scan_paired_devices` (commence par Roll-call:). Les appareils à clé individuelle et certains appareils 1W nécessitent une procédure dédiée ; ne jamais coller une clé ou un journal de récupération dans le site.
6. Repasser au profil quotidien : conserver le YAML réel, tous les appareils, les identifiants et les mêmes secrets ; mettre les trois options d'appairage à false, passer les logs en INFO et ajouter le package web local. Copier `io-web-dashboard.yaml` et `io-web-dashboard.mjs` à côté du YAML actif ; vérifier les identifiants web. Valider, compiler et installer par OTA native. Ne pas remplacer le YAML par le modèle vide.
7. Ouvrir l'adresse locale de la passerelle, s'identifier, choisir **Ajouter un appareil → J’ai déjà le résultat du scan**. Importer le rapport, choisir/nommer les nouveaux appareils, copier le YAML généré et le fusionner dans la configuration ESPHome existante. Valider, compiler et installer, puis vérifier les commandes et les retours d'état réels. Le site local ne déclenche aucun appairage ni flash.

Consulter la [documentation des appareils](../supported-devices.md), notamment les modèles à clé individuelle, les chauffages et les équipements 1W. RTS et Zigbee ne sont pas pris en charge par ce moteur radio.

## 3. Les deux modes du site local

Le mode **Simple** est actif à chaque ouverture : commandes usuelles, accès, assistant d’ajout étape par étape et première installation. Il est possible de conserver les instructions hors ligne avant d'arrêter temporairement le serveur web. Au retour, le bouton « J’ai déjà le résultat du scan » permet de reprendre.

Le mode **Avancé** affiche aussi les diagnostics, radio IO, système, suivi des commandes, groupes temporaires autorisés et configuration YAML. Dans « Outils avancés », générer un rapport numérique limité aux mesures publiées et à des numéros d'ordre pour les diagnostics radio, sans noms, IP, clés, identifiants radio, journaux ni YAML. Les mesures d'un rapport ne sont pas une preuve de mouvement ou un diagnostic certifié. Les données ne sont ni enregistrées ni envoyées ; le bouton Copier utilise le presse-papiers ou la sélection manuelle. Relire le rapport avant partage. Le passage au mode Simple efface le rapport et la sélection de groupes, et interrompt les envois groupés restants, sans arrêter automatiquement un moteur déjà en mouvement.

Le mode Avancé ne change pas les autorisations, ne réactive pas la radio d'appairage sur HTTP et ne désactive pas les protections. Les deux modes utilisent l'authentification locale du serveur. Aucun accès Internet n'est requis pour les commandes quotidiennes ; la première installation de dépendances et la compilation peuvent nécessiter Internet.

## 4. Mise à jour depuis la rc.20

Sauvegarder le YAML réel, les secrets et les modules. Avec le profil quotidien rc.20, remplacer uniquement `io-web-dashboard.mjs` par celui de la rc.21 et modifier `hioc_release: "1.0.0-rc.21"`. Le composant reste épinglé à `f4bf5a6fea1999e0f292678c64f8a8b99a8264db`. Garder toutes les autres valeurs. Vérifier le package web local, valider, compiler et installer par OTA native. Ouvrir la même adresse IP et actualiser la page. Pour revenir en arrière, restaurer les fichiers rc.20 sauvegardés puis valider, compiler et installer. Ne jamais reflasher un binaire issu de CI.

La compatibilité de l'appairage sans TaHoma n'est pas certifiée universellement. Tester chaque appareil avec la notice du fabricant et conserver ses commandes physiques.

## Validation de la candidate

Les trois profils ont compilé localement avec ESPHome 2026.12.1. Tests locaux : 26 JavaScript, 31 Python, 10 Chromium et 3 suites C++. Les contrôles de préparation de l’assistant desktop ont été testés sans matériel, mais son affichage Windows n’a pas encore été vérifié sur un PC Windows. L’interface web a été contrôlée en simulation sur ordinateur et mobile. Les essais radio réels sont encore nécessaires.
