# Historique des versions — fork toby8541

Les numéros sont propres à ce fork et ne correspondent pas aux versions du projet amont. Dates au format AAAA-MM-JJ.

## [1.0.0-rc.2 — développement] — 2026-12-14

- Navigation en quatre pages : vue générale, équipements, diagnostics, système.
- Mesures système périodiques : tas libre et minimum, bloc maximal, fragmentation, temps de boucle, Wi-Fi, IP, version ESPHome, motif du dernier redémarrage et uptime.
- Tests unitaires de classification et de formatage ajoutés. Aucune valeur système fictive dans l’interface.
- Le prototype précédent (commit 02a9c7b) a réussi les deux compilations GitHub Actions : RAM statique 31,5 %, flash 65,1 %. Nouvelle compilation et essais physiques requis ; aucune publication stable.

## [Web prototype] — 2026-12-14 (branche feature/web-dashboard)

- Interface web locale française optionnelle embarquée, flux d'états SSE, recherche, commandes de volets, diagnostics et thème automatique.
- Authentification Digest, logs et OTA web désactivés ; pas de CDN à l'exécution.
- 14 vérifications des fonctions de transformation effectuées ; compilation ESPHome, navigateur et tests matériels non validés.
- Aucun changement radio ; pas de promotion vers dev/stable à ce stade.

## [1.0.0-rc.1] — 2026-12-14

### Ajouts
- Documentation française : installation, récupération de clé d'une passerelle existante, configuration des entités et validation.
- Configuration de démarrage Heltec WiFi LoRa 32 V3 (SX1262, 868 MHz) avec chiffrement API et mot de passe OTA via secrets.
- Modèle de fichier de secrets sans identifiants réels.
- Organisation des branches main, dev et stable.
- Liste de vérification avant migration et procédure de retour arrière.

### Base amont
- Commit `0f3eb1842a5d57197386d0b40a6bc09b409ca961` (14 décembre 2026).
- Aucun changement des composants radio C++/Python, de la licence ou des tests amont.

### Validation
- Candidate uniquement. Compilation ESPHome, tests CI et tests sur matériel non validés à ce stade.
- Ne pas supprimer TaHoma/Overkiz avant validation complète des équipements.

## [1.0.0] — à venir

Publication stable après validation. Les futures évolutions pourront inclure écran OLED, ergonomie et diagnostics. Ce ne sont pas des fonctionnalités nouvelles de la candidate actuelle.
