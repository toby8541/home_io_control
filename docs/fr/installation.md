# Installer Home IO Control — édition française candidate

Ce guide est prévu pour Home Assistant OS et une Heltec WiFi LoRa 32 V3 / V3.2 / V3.4 avec SX1262 et antenne 868 MHz. Autres cartes : [documentation amont](https://github.com/laberning/home_io_control/blob/main/docs/hardware.md). Cette configuration n'est pas encore testée sur matériel.

Pour la rc.15, commencer par [l'assistant d'installation local](assistant-installation.md) qui prépare les fichiers et les secrets dans un dossier neuf. Suivre aussi [les deux profils et l'assistant de migration TaHoma](migration-tahoma.md). Ne pas activer le serveur web pendant la manipulation des clés.

## 1. Préparer

- ESPHome Device Builder 2026.6.0 ou supérieur ; suivre les exigences amont si elles changent.
- Installer l'application dans Paramètres > Applications de Home Assistant OS, puis la démarrer.
- Relier l'antenne 868 MHz avant alimentation ; prévoir un câble USB de données.
- Sauvegarder Home Assistant, garder les télécommandes physiques et la passerelle d'origine fonctionnelles.
- Vérifier le protocole IO (pas RTS) et la [compatibilité du matériel](https://github.com/laberning/home_io_control/blob/main/docs/supported-devices.md).

## 2. Configurer ESPHome

Créer un appareil io-homecontrol, remplacer son YAML par [heltec-v3-fr.yaml](../../config/examples/heltec-v3-fr.yaml), puis ouvrir le menu Secrets. Ajouter les entrées du [modèle de secrets](../../config/examples/secrets-fr.yaml.example), sans dupliquer les valeurs Wi-Fi.

Générer une identité et une clé provisoires aléatoires (respectivement 6 et 32 caractères hexadécimaux), une clé API base64 valide et un mot de passe OTA fort. Sur un terminal avec OpenSSL :
```sh
openssl rand -hex 3
openssl rand -hex 16
openssl rand -base64 32
openssl rand -hex 24
```
Utiliser les résultats dans cet ordre. Ne pas conserver les textes de remplacement. Le fichier réel secrets.yaml reste local, jamais dans GitHub. Les clés IO sont des identifiants sensibles.

Les profils français actuels épinglent la révision du composant du manifeste release-info.json. Utiliser ensemble les fichiers de la même candidate ; conserver les révisions pour reproduire une installation testée. Ne pas faire de mise à jour automatique non testée.

## 3. Installer et vérifier la radio

Cliquer sur Validate, puis Install. Pour la première installation, utiliser USB sur le PC avec un navigateur compatible Web Serial, ou télécharger le firmware au format usine et utiliser https://web.esphome.io/. Les installations suivantes peuvent utiliser Wirelessly (OTA).

Dans les logs DEBUG, vérifier l'initialisation du SX1262 et la réception des appuis d'une télécommande IO proche. Ne pas continuer si la radio ne démarre pas. Ajouter l'appareil ESPHome découvert dans Home Assistant avec la clé API.

## 4. Récupérer l'identité IO de sa propre passerelle

Utiliser cette procédure uniquement sur sa propre installation ou avec autorisation. Elle est documentée notamment pour TaHoma Switch et Connectivity Kit ; les autres modèles sont à vérifier. Ne jamais réinitialiser les moteurs pour cette procédure.

1. Laisser la passerelle d'origine en service, ouvrir les journaux ESPHome en DEBUG.
2. Activer Recover System Key sur l'appareil Home IO Control.
3. Dans l'application de la passerelle, lancer l'ajout d'un produit et sélectionner un point de commande de type Smoove pour les modèles ci-dessus.
4. Attendre la désactivation automatique du mode de récupération. Les logs fournissent node_id et system_key : ne jamais les partager.
5. Remplacer io_node_id et io_system_key dans les secrets locaux, puis reflasher en OTA.
6. Annuler l'assistant d'ajout de la passerelle si encore ouvert ; supprimer uniquement le produit fictif qu'il aurait ajouté, jamais un volet existant.

[Procédure et limites amont](https://github.com/laberning/home_io_control/blob/main/docs/key-extraction.md). Une clé récupérée n'est pas garantie valide tant qu'un appareil n'a pas répondu. Deux passerelles avec la même identité peuvent perturber certaines remontées d'état spontanées.

## 5. Détecter et ajouter les volets

Appuyer sur Scan Paired Devices. Copier les blocs YAML proposés dans les logs en conservant io_device_id, io_device_type et io_subtype réels. Fusionner les appareils sous une seule section cover:, light: ou climate: selon leur type. Nommer chaque appareil puis reflasher. Les équipements solaires au repos peuvent manquer au scan ; suivre la documentation amont et le paramètre low_power si applicable. Le scan ne réalise pas un nouvel appairage.

[Guide de détection](https://github.com/laberning/home_io_control/blob/main/docs/scan-paired-devices.md).

## 6. Checklist de validation

- [ ] Compiler le YAML avec la version ESPHome installée.
- [ ] Confirmer réception radio et connexion API chiffrée.
- [ ] Vérifier un seul volet : ouvrir, fermer, arrêter, positionner à 50 %.
- [ ] Vérifier retour de position réel en 2W et télécommande physique.
- [ ] Tester après redémarrage ESP32 et Home Assistant.
- [ ] Débrancher temporairement TaHoma (sans la supprimer) et retester.
- [ ] Couper seulement Internet, garder LAN et Wi-Fi actifs, retester.
- [ ] Tester chaque équipement compatible et ses automatismes.
- [ ] Sauvegarder YAML, identité radio, clé IO et secrets dans un emplacement protégé.
- [ ] Noter le commit du firmware, les modèles testés et les résultats.
- [ ] Désactiver les contrôles d'appairage/récupération inutilisés, reflasher, retester.
- [ ] Remplacer les entités Overkiz dans les automatismes seulement après validation.

Les fonctions locales restent disponibles sans Internet si Home Assistant, la passerelle et le LAN sont opérationnels. Les services cloud ne sont pas remplacés.

Voir le [protocole complet rc.15](validation-materielle.md) pour les résultats à relever avant promotion stable.

## Retour arrière

Si un essai échoue, remettre TaHoma sous tension, arrêter Home IO Control pour éviter les conflits radio et réutiliser les entités Overkiz d'origine. Ne pas effectuer de reset moteur. Restaurer un firmware connu et ses secrets si nécessaire. Conserver les télécommandes, les anciennes configurations et les sauvegardes.

## Publication

Cette candidate conserve la base protocolaire amont ; les adaptations du fork portent notamment sur les métadonnées et le statut local. Avant de promouvoir dev vers stable, vérifier les tests amont, la compilation et les essais ci-dessus. Publier une release propre au fork uniquement après validation, sans secrets ni journaux sensibles.
