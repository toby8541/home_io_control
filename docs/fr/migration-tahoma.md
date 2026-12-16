# Assistant de migration TaHoma — rc.4

Ce guide est réservé à votre propre installation ou à une installation que vous êtes autorisé à administrer. La rc.4 ne modifie pas le moteur radio et n'automatise pas le transfert cryptographique. Elle sépare deux profils de configuration et accompagne la migration sans champ de saisie de clé dans le navigateur.

## 1. Préparer l'inventaire

Lister les équipements, leur protocole (IO, RTS, autre), leur référence, leur nom et leurs automatismes. Conserver les télécommandes et une sauvegarde Home Assistant. Vérifier la [matrice amont](../supported-devices.md). Ne pas réinitialiser les moteurs ni effacer TaHoma.

## 2. Mode migration privé

Utiliser [heltec-v3-fr.yaml](../../config/examples/heltec-v3-fr.yaml) et le [modèle de secrets](../../config/examples/secrets-fr.yaml.example). Ne pas ajouter de web_server, MQTT de journaux ni autre retransmission des logs. L'API ESPHome doit rester chiffrée et l'OTA protégée. Se connecter depuis un poste de confiance.

Suivre la [procédure amont](../key-extraction.md) pour sa propre passerelle. Le projet peut afficher la clé dans les journaux DEBUG : ne pas partager, capturer ou publier ce bloc ; éviter toute collecte de logs persistante. Attendre la désactivation du mode de récupération. Une extraction seule n'est pas une validation. Conserver les informations dans secrets.yaml local, remplacer les identifiants provisoires, puis recompiler. Tester un appareil et ses retours d'état avant de poursuivre. Consulter [la découverte](../scan-paired-devices.md) si un appareil manque ; certains moteurs sur batterie ne répondent pas au repos.

## 3. Gestion locale des secrets

Le fichier secrets.yaml contient des secrets en clair sur le système de fichiers, pas un coffre-fort chiffré. Restreindre les droits d'accès (0600 sur les systèmes POSIX appropriés), utiliser un stockage protégé et une sauvegarde chiffrée dont le mot de passe est conservé séparément. Ne jamais mettre ce fichier dans GitHub, les journaux publics, un message de chat, un screenshot ou un firmware de CI. Le firmware compilé et les sauvegardes contenant ces valeurs sont également sensibles. Ne pas exposer l'interface HTTP sur Internet.

Outil facultatif [check_io_secrets.py](../../scripts/check_io_secrets.py), à lancer sur le poste local de confiance, avec Python et PyYAML installés dans un environnement virtuel :

```sh
python -m pip install PyYAML==6.0.3
python scripts/check_io_secrets.py /chemin/local/secrets.yaml
```

Il vérifie uniquement deux formats (6 et 32 caractères hexadécimaux sous forme de chaînes YAML), refuse les clés YAML dupliquées et vérifie les permissions POSIX. Aucun contenu de clé ni exception brute n'est affiché. Il ne valide pas la clé auprès d'un moteur, ne chiffre pas le fichier et ne remplace pas une sauvegarde. Sur Windows, contrôler les ACL manuellement.

## 4. Mode quotidien

Une fois les appareils testés, passer à [heltec-v3-quotidien.yaml](../../config/examples/heltec-v3-quotidien.yaml), conserver les entités réellement configurées et les secrets locaux, copier le module web et son JavaScript. Ajouter les deux secrets web décrits dans [le guide interface](interface-web.md). Les profils actuels épinglent le commit du composant indiqué dans release-info.json. L'assistant rc.12 prépare un modèle quotidien non actif : reporter les changements dans le YAML réel, sans remplacer les secrets récupérés ni les appareils configurés.

Ce profil désactive les options de récupération et les boutons de découverte/scan, utilise INFO au lieu de DEBUG et conserve Digest, API chiffrée et OTA native. Ces réglages ne constituent pas une séparation de rôles : des actions natives peuvent rester disponibles à un administrateur ESPHome. Ne pas exposer le serveur ni activer la récupération en parallèle.

La page Migration est une checklist manuelle à sept étapes ; elle ne lit ni ne stocke une clé, n'appelle pas d'action d'appairage ou d'extraction et ne vérifie pas automatiquement les confirmations. La progression disparaît au rechargement. Elle ne sera pas disponible durant le flash du profil sans web : utiliser ce guide hors ligne. Aucun état de migration ne vient de TaHoma.

## 5. Essais de retrait de TaHoma

Tester chaque commande et retour d'état, les télécommandes physiques, le redémarrage de la passerelle, les automatismes HA et le fonctionnement réseau local sans Internet. Comparer à l'inventaire. Débrancher temporairement TaHoma sans l'effacer : deux passerelles portant la même identité peuvent perturber certains retours spontanés. En cas d'échec, arrêter Home IO Control et remettre TaHoma sous tension. Ne retirer Overkiz qu'après migration des automatismes et validation complète. Conserver la clé et la configuration dans une sauvegarde protégée pour remplacer la carte ; les compteurs 1W nécessitent une procédure de restauration spécifique si utilisés.

## Validation

La CI teste JavaScript, l'outil de contrôle des secrets avec des valeurs fictives, et compile les deux profils ESPHome. Les tests ne certifient pas la sécurité du réseau, l'absence de fuite dans tous les logs amont, ni le fonctionnement radio. Une installation physique et des essais de restauration sont indispensables avant la version stable.

Pour la rc.5, utiliser [le gestionnaire d'équipements](gestionnaire-equipements.md) pour préparer le YAML des appareils détectés, sans coller de journal de récupération ni de clé.

Pour préparer un remplacement de carte, utiliser [la sauvegarde chiffrée locale rc.6](sauvegarde-restauration.md). Ne jamais envoyer de fichier de secrets ni de phrase secrète au navigateur de la passerelle.
