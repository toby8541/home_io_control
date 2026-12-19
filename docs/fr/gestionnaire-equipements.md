# Gestionnaire d'équipements

Depuis rc.21, deux modes sont disponibles : Simple (étapes une par une, reprise avec le résultat de scan) et Avancé. Pour une première installation, voir [le guide rc.21](demarrer-rc21.md).

Le gestionnaire transforme localement un rapport de découverte expurgé en brouillon YAML. Il ne lance aucune émission radio et ne modifie aucun fichier de configuration. L'objectif est de simplifier la migration TaHoma tout en conservant la séparation de sécurité rc.4.

## Assistant « Ajouter un appareil »

Dans le tableau de bord, ouvrir **Ajouter un appareil** depuis la navigation ou la page Équipements. Choisir la situation réelle :

- **Appareil neuf ou sur télécommande seule :** préparer un profil temporaire privé sans serveur web, avec découverte activée et récupération désactivée. Conserver les secrets et les appareils existants. Suivre la notice du produit pour une seule fenêtre d'association, puis déclencher Discover & Pair dans ESPHome / Home Assistant. Consulter le résultat, faire le scan, revenir au profil quotidien et importer le rapport dans Configuration. La page web est indisponible pendant le profil privé et la progression du guide est volatile. Ouvrir « Conserver les instructions hors ligne », sélectionner le texte puis le copier dans un document local avant le changement de profil.
- **Appareil déjà associé à la clé de la passerelle :** ne pas réappairer. Écouter l'événement de résultat dans Home Assistant et lancer l'action native Scan Paired Devices. Cette action est disponible indépendamment du bouton, y compris dans le profil quotidien. Le nom de l'action dépend du nom ESPHome du nœud.
- **Appareil associé à une autre box dont la clé est inconnue :** conserver cette box et les télécommandes. Le guide renvoie vers la migration privée, sans transfert automatique.
- **Protocole ou compatibilité inconnus :** identifier le modèle et suivre sa documentation. Les appareils RTS et Zigbee ne sont pas pris en charge par ce moteur IO ; certains modèles IO, 1W ou à clé individuelle demandent une méthode dédiée.

Le parcours ne lance aucun scan, appairage, mouvement ou flash par lui-même. Les étapes sont les actions à effectuer, et non une preuve qu'elles ont été effectuées. Une fois le rapport importé, les profils d'appareil sont présentés avec des noms de types français et un statut (« À ajouter », « Déjà configuré », « À vérifier »). Choisir les appareils reconnus, leur attribuer un nom, copier le brouillon, puis suivre les instructions ESPHome de validation et d'installation. Les types non pris en charge restent à traiter manuellement. Les fichiers de secrets ne sont jamais nécessaires dans cet assistant.

## Découverte et importation

1. Depuis le profil migration privé, suivre [la procédure de migration](migration-tahoma.md). Dans Home Assistant, écouter l'événement `esphome.home_io_control_action_result` (Outils de développement → Événements). Déclencher manuellement Scan Paired Devices depuis ESPHome/HA, sur son installation. Attendre le résultat correspondant à `scan_paired_devices`. Copier uniquement le contenu texte du champ `message`, pas le JSON entier ni les journaux.
2. Le rapport est normalement expurgé des clés par le projet amont ; une entrée avec clé individuelle peut néanmoins nécessiter un traitement manuel. Ne jamais copier un bloc de récupération de clé, secrets.yaml ou un journal. Conserver temporairement le texte sur son poste de confiance. Voir [documentation amont](../scan-paired-devices.md).
3. Après passage au profil quotidien (sans récupération de clé), ouvrir Configuration dans l'interface web. Coller le rapport et analyser. Le traitement a lieu dans le navigateur, sans requête d'import au serveur ni stockage persistant. Le champ source est vidé après analyse. Les données de l'inventaire restent sensibles : ne pas partager le rapport.
4. Les appareils connus sont affichés mais ne sont pas réexportés. Sélectionner les nouveaux appareils pris en charge et modifier leur nom. Un appareil sans nom exploitable reçoit un nom générique à remplacer. Le YAML est généré par groupes cover, light et switch. Les options actives reconnues (low_power, battery, invert_position, dimmable et modèle rs100_solar) sont conservées. Les types, sous-types et identifiants sont vérifiés par rapport à la ligne du rapport.
5. Les appareils à clé individuelle, types inconnus, modèles non pris en charge et blocs contenant des options inattendues sont exclus de la génération et demandent un traitement manuel. Les appareils de chauffage, serrures et autres plateformes restent à gérer via ESPHome. Un rapport malformé, dupliqué, incomplet ou contenant une clé potentielle est refusé. Ce filtre n'est pas un outil général de détection de secrets ; n'y coller que le message expurgé prévu.
6. Sélectionner le YAML généré puis copier manuellement. Fusionner les éléments dans les sections YAML existantes sans écraser les autres entités ni doubler les sections/identifiants. Valider avec ESPHome puis compiler et installer via OTA native. Vérifier les appareils et leurs retours d'état. L'interface ne sait pas comparer le brouillon à tous les fichiers locaux.
7. Si la liste est tronquée ou un moteur solaire est absent, consulter le guide amont : un scan n'est jamais un inventaire exhaustif. Ne supprimer TaHoma que lorsque tous les équipements sont testés.

## Limites de la rc.5

- Import manuel d'un résultat radio réel ; pas de scan déclenché depuis le serveur HTTP.
- Aucun stockage ou ajout dynamique d'entités en cours de fonctionnement. Un reflash ESPHome reste nécessaire.
- L'identification physique (jog/flash) reste à réaliser via les fonctions natives ESPHome lorsque disponibles. Le gestionnaire n'envoie aucune commande de mouvement.
- Le nom proposé est éditable avant export, pas un renommage immédiat d'une entité existante.
- La CI vérifie les cas synthétiques de lecture, les options conservées, les exclusions, les noms et doublons ; la compilation ne prouve pas l'interopérabilité matérielle.

## Retour arrière

Revenir au YAML local sauvegardé et reflasher la révision précédemment validée. Ne pas réinitialiser les moteurs pour corriger une erreur de configuration.
