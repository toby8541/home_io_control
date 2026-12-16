# Écran OLED Heltec V3 — rc.11

Module local de statut de la passerelle, inclus dans les deux profils français. Compatible au niveau du brochage avec l'exemple amont Heltec V3/V3.2 ; V3.4 à vérifier matériellement. Aucun réseau ni commande radio supplémentaire et aucune police téléchargée : le rendu utilise des glyphes bitmap 5×7 intégrés au fichier hioc-oled-render.h.

## Installation

Copier [io-oled-heltec-v3.yaml](../../config/examples/io-oled-heltec-v3.yaml) et [hioc-oled-render.h](../../config/examples/hioc-oled-render.h) dans le dossier du YAML ESPHome, avec les fichiers habituels. Les deux profils rc.11 déclarent l'identifiant hioc_hub et la substitution hioc_release. Si le YAML réel existe déjà, ajouter uniquement les changements nécessaires (identifiant du hub, référence du composant épinglée, substitution, ligne packages et fichiers). Ne pas écraser les secrets ni les équipements. Ne pas dupliquer de blocs existants. Si l'écran est absent ou le module n'est pas désiré, retirer uniquement l'entrée hioc_oled dans packages (si aucun autre package, retirer également la clé packages vide).

| Fonction | Broche / valeur |
|---|---|
| SDA / SCL | GPIO17 / GPIO18 |
| Vext | GPIO36, inversée, activée au démarrage |
| Reset OLED | GPIO21 |
| Écran | SSD1306 128×64, I2C 0x3C |
| PRG | GPIO0, entrée pull-up, anti-rebond 40 ms |

Le bouton PRG réveille seulement l'écran. Ne pas le maintenir pendant le démarrage ou un reset : GPIO0 est une broche de boot. L'écran se réveille au premier relevé, lors d'un changement d'état affiché ou par PRG, puis s'éteint après cinq minutes sans changement. Le délai se modifie via la substitution hioc_oled_idle_timeout. Vext reste alimentée : ce n'est pas une coupure d'alimentation complète. Pas de clignotement programmé ni rotation automatique.

## Affichage

```text
HOME IO CONTROL
---------------------
V 1.0.0-RC.11
IP 192.168.1.100
WIFI OK  API OK
RADIO PRETE
IO REGISTRES: 4
```

Valeurs d'exemple. WIFI indique le lien Wi-Fi, pas l'accès Internet ; IP affiche une IPv4 valide ou un tiret ; API signale au moins un client natif connecté, pas spécifiquement Home Assistant. RADIO INIT : initialisation non confirmée ; PRETE : initialisation déclarée et aucun défaut radio latched ; DEFAUT : composant en échec ou défaut radio signalé. PRETE ne prouve ni la portée ni la réponse des équipements. IO REGISTRES compte les adresses uniques dans le registre du hub, dont les appareils éventuellement ajoutés par appairage pendant ce démarrage ; ce n'est ni le nombre d'entités HA, ni un inventaire exhaustif, ni un nombre d'appareils joignables. Les télécommandes 1W ne sont pas un inventaire de ce compteur.

La version est déclarée à la compilation. L'écran n'affiche pas de clé IO, adresse de nœud, SSID, mot de passe, journal, position de portail ou état de sécurité des accès. Les diagnostics par appareil restent dans Radio IO. Aucun actionneur n'est piloté par l'écran ou le bouton.

## Continuité et validation

Les deux profils désactivent le redémarrage ESPHome lié à l'absence de client API (api.reboot_timeout: 0s), pour éviter un reboot périodique lorsque HA est arrêté. Les réglages de reconnexion Wi-Fi restent inchangés ; tester les coupures réseau prolongées. La CI teste les formats, états de défaut, absence d'IP invalide et limites des pixels, puis compile les deux profils. Pas de vérification physique de l'écran à ce stade. À réception de la Heltec : connecter l'antenne, vérifier le démarrage, l'adresse IP, les six lignes, la veille, le réveil PRG, la coupure de HA, la coexistence I2C/SPI et la communication IO. Comparer les mesures avec le tableau de bord. Ne pas tester un défaut en débranchant l'antenne sous tension.

## rc.14

Échantillonnage des états toutes les deux secondes ; mise à jour SSD1306 seulement lors d'un changement ou d'un réveil. La veille reste de cinq minutes et Vext reste alimentée. Voir [performances](performances-rc14.md).
