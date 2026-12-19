# Home IO Control — édition communautaire française

**Version candidate : v1.0.0-rc.21 (19 décembre 2026). Trois compilations locales réussies (ESPHome 2026.12.1) ; CI et validation matérielle requises.**

Nouveauté : [démarrer en mode simple ou avancé](docs/fr/demarrer-rc21.md), avec un assistant graphique Windows qui prépare une nouvelle installation IO sans TaHoma ou une migration. Le site local guide l’ajout étape par étape ; le mode avancé regroupe les diagnostics et un rapport technique numérique sans identifiants. Les opérations radio et le flash restent dans ESPHome / Home Assistant.

Depuis rc.19 : ouverture piétonne activable explicitement pour un portail vérifié (Axovia 3S io, sous-type 58), bouton natif Home Assistant et commande locale dédiée. Code radio et suivi automatique rc.17 inchangés. Voir [ouverture piétonne rc.19](docs/fr/ouverture-pietonne-rc19.md). Les [métadonnées internes rc.18](docs/fr/metadonnees-locales-rc18.md) restent hors de l’activité HA.

Ce dépôt est un fork indépendant de [Home IO Control](https://github.com/laberning/home_io_control), créé par Lars Berning et ses contributeurs, sous licence MIT. Il vise à simplifier l'installation et la maintenance d'une passerelle io-homecontrol locale dans Home Assistant, sans modifier inutilement le protocole radio.

Le code original et ses mentions de licence restent inchangés. Cette édition n'est ni un produit Somfy officiel, ni une version officielle du projet amont.

## Documentation

- [Commencer ici : nouvelle installation, migration et mise à jour rc.21](docs/fr/demarrer-rc21.md)

- [Assistant d'installation local (Windows/Linux)](docs/fr/assistant-installation.md)
- [Installation française et validation](docs/fr/installation.md)
- [Configuration Heltec V3 sécurisée](config/examples/heltec-v3-fr.yaml)
- [Exemple de secrets](config/examples/secrets-fr.yaml.example)
- [Interface web locale expérimentale](docs/fr/interface-web.md)
- [Assistant de migration TaHoma et profils sécurisés](docs/fr/migration-tahoma.md)
- [Gestionnaire d'équipements et génération YAML](docs/fr/gestionnaire-equipements.md)
- [Essayer et mettre à jour la candidate rc.20](docs/fr/mise-a-jour-rc20.md)
- [Sauvegarde chiffrée et restauration locale](docs/fr/sauvegarde-restauration.md)
- [Versions, mises à jour et retour arrière](docs/fr/mises-a-jour.md)
- [Diagnostics radio IO](docs/fr/diagnostics-radio.md)
- [Pilotage local et groupes de volets](docs/fr/pilotage-local.md)
- [Feuille de route du fork et prise en charge des portails](docs/fr/feuille-de-route.md)
- [Portails et accès (Axovia à valider)](docs/fr/portails.md)
- [Écran OLED Heltec V3](docs/fr/ecran-oled.md)
- [Durcissement sécurité et pilotage rc.13](docs/fr/securite-rc13.md)
- [Performances et suivi des commandes rc.14](docs/fr/performances-rc14.md)
- [Simulateur et tests navigateur](docs/fr/simulateur-web.md)
- [Protocole de validation matérielle](docs/fr/validation-materielle.md)
- [Synchronisation amont](docs/fr/synchronisation-amont.md)
- [Historique de notre fork](CHANGELOG.md)
- [Documentation originale](README.md)
- [Matrice de compatibilité amont](https://github.com/laberning/home_io_control/blob/main/docs/supported-devices.md)

## Fonctionnalités héritées

Pilotage local de volets, stores, éclairages et certains équipements de chauffage io-homecontrol ; retour d'état en mode bidirectionnel ; découverte des équipements ; récupération de la clé d'une passerelle compatible appartenant à l'utilisateur. La compatibilité et le retour d'état dépendent du modèle et du mode de communication. Somfy RTS n'est pas compatible.

## Organisation

- `main` : miroir de travail du projet amont, sans nos personnalisations ; synchronisation explicite.
- `dev` : développements et essais de notre fork.
- `stable` : point de départ conservé ; nouvelles versions intégrées seulement après validation.
- `feature/*` : évolutions isolées.

Base amont initiale : [0f3eb18](https://github.com/laberning/home_io_control/commit/0f3eb1842a5d57197386d0b40a6bc09b409ca961).

## Versions

Les numéros du fork sont indépendants du projet amont. Une version candidate est destinée aux essais ; une version stable requiert la compilation et les tests matériels décrits dans le guide. Ne jamais publier de clé IO, mot de passe Wi-Fi, clé API ou journal non expurgé.

## Licence

[MIT](LICENSE) — attribution originale conservée. Les éventuelles contributions au projet amont suivent ses règles de contribution.
