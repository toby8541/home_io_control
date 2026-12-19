# Historique des versions — fork toby8541

Les numéros sont propres à ce fork et ne correspondent pas aux versions du projet amont. Dates au format AAAA-MM-JJ.

## [1.0.0-rc.21 — candidate] — 2026-12-19

- Mode Simple par défaut : navigation essentielle, choix de première installation avec/sans TaHoma, ajout étape par étape et reprise après le retour du profil privé.
- Mode Avancé : raccourcis diagnostics/radio/système/commandes/import, groupes temporaires autorisés et instantané technique numérique copiable, sans identifiants, clés ou valeurs texte arbitraires. Aucun changement de droits ou de protections.
- Installateur graphique local Windows (Python/Tkinter) : choix de la situation, Wi-Fi masqué, dossier neuf, génération locale des secrets et guide correspondant. Nouvelle installation sans récupération TaHoma : profil privé appairage, récupération de clé étrangère désactivée.
- Code radio rc.19 conservé. Appairage et flash manuels via ESPHome/Home Assistant. Retours matériels rc.21 nécessaires ; retour arrière rc.20.
- Validation locale : 26 tests JavaScript, 31 tests Python, 10 tests Chromium, 3 suites C++, 30 configurations invalides rejetées et compilation des trois profils ESPHome. L’interface de bureau Tkinter reste à vérifier visuellement sous Windows ; les tests exercés couvrent la préparation et la vérification des fichiers.

## [1.0.0-rc.20 — candidate] — 2026-12-19

- Assistant « Ajouter un appareil » en français : choix entre quatre situations, instructions adaptées pour la préparation, le scan ou l'appairage privé, et aide à l'import.
- Résultat du scan présenté avec le type français, l'identifiant et le statut ; sélection et renommage avant génération du YAML et copie locale.
- Les instructions du parcours peuvent être conservées avant le passage au profil temporaire sans serveur web. Aucun appel radio ou flash ne part de l'assistant ; les fonctions sensibles restent dans ESPHome / Home Assistant.
- Le composant reste épinglé à la révision radio validable de la rc.19 ; les protections et l'ouverture piétonne restent inchangées. Tests locaux réussis : 25 tests JavaScript, 27 tests Python, 9 tests Chromium, 3 tests C++ et compilation des deux profils ESPHome 2026.12.1. CI et validation matérielle rc.20 restent requises. Retour arrière : rc.19.

## [1.0.0-rc.19 — développement] — 2026-12-18

- Le propriétaire confirme qu'un essai RC.18 sur son Axovia 3S io (gate_opener sous-type 58) a ouvert un seul vantail et que la fermeture automatique et l'état final fermé étaient corrects. Ce résultat matériel ne certifie pas les autres modèles.
- Option volontaire `gate_pedestrian_verified: true` : bouton natif Pedestrian Position activé par défaut pour ce portail explicitement identifié, sans changer l'identifiant ni l'implémentation radio existante.
- Interface locale : bouton « Ouvrir en mode piéton » dans Portails et accès uniquement, avec confirmation, snapshot authentifié cohérent et état fermé datant au plus de deux minutes. Aucun raccourci de groupe ni commande arbitraire de bouton ; aucune position intermédiaire simulée. Arrêt individuel conservé. Les restrictions UI ne remplacent pas les protections moteur ni ne filtrent l'API native.
- Mettre à jour ensemble firmware et module web. La RC.18 reste le point de retour arrière ; CI et validation matérielle RC.19 requises.

## [1.0.0-rc.18 — développement] — 2026-12-18

- Les marqueurs HIOC Cover Kind et HIOC Load Kind deviennent des entités internes ; les contrôles natifs et les autres diagnostics Home Assistant restent inchangés.
- Snapshot JSON en lecture seule sur le serveur web ESPHome ESP32 authentifié, sans exposer l'ensemble des entités internes. Le module web local le lit toutes les 3 s lorsque la page est visible, sans interrogation radio supplémentaire.
- Refus des nouvelles commandes de mouvement, de charge et de groupe si les métadonnées sont absentes ou invalides ; arrêt individuel disponible tant que le flux natif est connecté. Les états et observations ne sont pas une preuve de mouvement.
- Mettre à jour ensemble le composant et le module web. Pas de modification du suivi radio rc.17. Tests hôtes, CI et validation matérielle requis.

## [1.0.0-rc.17 — développement] — 2026-12-18

- Sur le portail Axovia 3S io testé en rc.16, le suivi natif manquait parfois l'arrêt complètement ouvert et les lectures en mouvement s'espaçaient ; un retour de fermeture automatique pouvait rester affiché à l'arrêt pendant le mouvement.
- La fenêtre opt-in existante s'arme dès un rapport fiable d'ouverture en cours, d'ouverture complète ou de fermeture avec originateur de cycle automatique. Lecture seule au plus toutes les 5 s si les rapports ordinaires sont trop anciens, y compris pendant le mouvement. Une seule fenêtre par cycle, fermée ou expirée ; nouvelle fenêtre seulement après fermeture observée.
- Pour un portail de sous-type 58 non optimiste avec le suivi activé, un rapport fiable en mouvement vers la fermeture, sans position courante et avec originateur de cycle automatique dans le même rapport, peut afficher la fermeture en cours. Aucun pourcentage estimé, aucune nouvelle commande de mouvement ni minuterie moteur.
- Tests hôtes de la politique étendus au cas où l'ouverture complète n'est pas vue, aux rapports ordinaires, à l'expiration, à l'inversion et au rebouclage de l'horloge. Compilation CI et réception matérielle rc.17 requises ; rc.16 conservée pour le retour arrière.

## [1.0.0-rc.16 — développement] — 2026-12-18

- Option native opt-in `gate_auto_close_followup: 60s` pour portail de sous-type 58, classe gate, sans état optimiste. Fenêtre de 15 à 120 s, sondage en lecture seule au plus toutes les 5 s à l'arrêt, sans doubler le suivi de mouvement existant.
- L'ouverture complète et la fermeture sont dérivées des rapports de position fiables du registre, jamais d'un accusé de commande ou d'un arrêt supposé après expiration. Pas de nouvel envoi de mouvement, pas de minuterie de fermeture créée par la passerelle, pas de changement des protections constructeur.
- Essais locaux du prototype YAML sur un Axovia 3S io avec temporisation moteur de 10 s ; la RC.16 native reste à valider physiquement. Tests C++ de la politique et validation des réglages dans la CI Heltec ESPHome 2026.12.1. La RC.15 reste disponible pour retour arrière.

## [1.0.0-rc.15 — développement] — 2026-12-16

- Serveur de simulation HTTP/SSE en boucle locale, données entièrement synthétiques, aucune commande vers une installation réelle.
- Tests Playwright Chromium et Firefox du vrai module web : navigation, groupes, accès, éligibilité, refus, reconnexion, suivi, DOM, affichage mobile et charge.
- Protocole matériel complet, endurance sept jours, sécurité Axovia, sauvegarde et retour arrière. Aucun essai physique exécuté.
- Les 28 jobs du dernier commit rc.14 ont réussi. Base du composant inchangée. CI rc.15 et alertes CodeQL à vérifier ; pas de publication stable.

## [1.0.0-rc.14 — développement] — 2026-12-16

- Réconciliation des cartes visibles, conservation des éléments inchangés, arrêt des rendus de pages cachées, horloge monotone et masquage des données périmées lors d'une déconnexion.
- OLED actualisé lors d'un changement ou d'un réveil, échantillonnage 2 s, aucune écriture périodique en veille.
- Compagnons enrichis des horodatages et compteurs réels du registre, âge des observations d'accès, journal borné des commandes HTTP et observations radio non corrélées. Pas d'accusé radio spécifique ni de retry automatique.
- Les 28 jobs rc.13 ont réussi, y compris les analyses CodeQL ; détail des alertes non consulté. CI rc.14 et essais navigateur/matériels à vérifier.

## [1.0.0-rc.13 — développement] — 2026-12-16

- Métadonnées cover v2, refus des mouvements non identifiés (arrêt individuel conservé), autorisation YAML explicite des groupes et charges, observations non optimistes des accès.
- Contrôles de sélection et d'envoi renforcés, import de noms/adresses plus strict, tests dédiés. Filtrage navigateur uniquement ; API native inchangée.
- cryptography épinglée, pip-audit, contrôles des profils et CodeQL candidat. CI rc.12 entièrement réussie ; rc.13 à vérifier.
- Suivi radio corrélé, stabilité et validation physique restent à faire.

## [1.0.0-rc.12 — développement] — 2026-12-16

- Assistant local scripts/install_io.py : création d'un dossier privé neuf hors du dépôt, profils séparés, choix OLED, identifiants aléatoires, saisie Wi-Fi masquée, aucun flash ni réseau.
- Modèle quotidien non actif, aucun remplacement des secrets existants ni migration automatique ; guide Windows/Linux et checklist de validation réelle.
- Contrôle étendu des formats de secrets avec refus des doublons, validation base64 et permissions POSIX ; tests Python dédiés.
- CI rc.11 : workflow PR complet réussi ; aucun changement du moteur radio. CI rc.12 et essais matériels restent nécessaires.

## [1.0.0-rc.11 — développement] — 2026-12-16

- Module OLED 128×64 local, six lignes, glyphes bitmap intégrés, version, IPv4, Wi-Fi/API, initialisation/défaut radio et compteur des adresses enregistrées.
- Veille après cinq minutes sans changement, réveil sur changement ou PRG (uniquement réveil). Aucun secret affiché, aucun nouveau trafic radio.
- Deux accès lecture seule au registre/état d'initialisation du hub ; aucun changement du protocole. Désactivation du redémarrage lié à l'absence de client API dans les profils.
- Tests C++ de formatage et limites de rendu, compilation des deux profils avec OLED. Les deux workflows rc.10 ont réussi. Validation physique et rc.11 CI à confirmer.

## [1.0.0-rc.10 — développement] — 2026-12-16

- Page Portails et accès, sans curseur, commandes individuelles et diagnostics réellement publiés. Axovia 3S io à valider ; ouverture piétonne et éclairage dédié non activés.
- Compagnon de classification issu du YAML avec cohérence du registre et premier contact ; aucun changement de protocole ou de trafic radio. Exclusion par défaut des groupes sauf volet roulant sous-type 0, classe shutter, metadata seen, association unique et cohérente, et confirmation du propriétaire.
- Vérification à chaque sélection et envoi, annulation de la suite si perte d'éligibilité, tests Node et fixture de compilation avec portail. Les deux workflows rc.9 ont réussi.
- CI rc.10, navigateur et validation matérielle restent requis ; pas de garantie contre une déclaration YAML physiquement erronée ni de restriction de l'API native.

## [1.0.0-rc.9 — développement] — 2026-12-16

- Réglage de position explicite des volets compatibles, commande Allumer/Éteindre avec autorisation de session des charges ordinaires, groupe temporaire de volets sélectionnés.
- Envois groupés séquentiels, confirmation, limite de 12, arrêt de la série en cas d'erreur ou déconnexion, pas de réessai ni de mouvement simultané garanti.
- Aucun changement radio ; les réponses HTTP ne confirment pas le mouvement. Tests Node des chemins/capacités, fixture ESPHome avec volet, lumière et interrupteur.
- Les deux workflows rc.8 ont réussi. CI rc.9, essais navigateur et matériels encore nécessaires. Écran OLED et assistant d'installation reportés.

## [1.0.0-rc.8 — développement] — 2026-12-16

- Nouvelle page Radio IO : association prudente des compagnons RSSI, Last Contact, Exchange Failures, Unconfirmed Exchanges, Active Issue et dernière commande aux entités publiées.
- Mesures manquantes ou ambiguës masquées, zéro préservé, valeurs masquées lors d'une déconnexion ; explication des refus d'authentification et protections.
- Pas de taux de réussite, de latence ou d'indisponibilité déduite sans mesure adéquate ; pas de trafic radio supplémentaire ni de changement du moteur.
- Tests Node de regroupement, validation des données et diagnostic ; guide d'essais physiques. La rc.7 a réussi ses tests Python/JS, compilation rc.7 à confirmer dans Actions.

## [1.0.0-rc.7 — développement] — 2026-12-16

- Version déclarée HIOC dans les deux profils ESPHome et dans la page Système, distincte de la version ESPHome et du module web.
- Manifeste de versions candidates et outil de comparaison hors ligne par défaut ; vérification GitHub HTTPS facultative sur ordinateur, aucun envoi de secrets, aucune mise à jour automatique.
- Guide de mise à jour OTA native et retour arrière manuel, sauvegarde préalable et révisions Git épinglées.
- Tests de classement des versions, validation du manifeste, cohérence des profils et simulation de la requête HTTPS. Les deux workflows rc.6 ont réussi.
- Base radio rc.3 inchangée. CI rc.7 et essais matériels nécessaires ; aucune publication stable.

## [1.0.0-rc.6 — développement] — 2026-12-15

- Outil local de sauvegarde/restauration de fichiers sélectionnés, format versionné .hioc, AES-256-GCM et scrypt, phrase secrète saisie sans écho.
- Vérification d'intégrité et restauration vers un dossier neuf, refus des écrasements, chemins non sûrs et liens symboliques de la source ; limites de taille.
- Documentation du remplacement de carte, des dépendances et des compteurs 1W à préserver séparément. Pas de sauvegarde des secrets via HTTP, de copie flash ni de restauration radio automatique.
- Job CI supplémentaire backup-restore avec données synthétiques ; les deux workflows rc.5 ont réussi. Validation physique et restauration réelle requises.

## [1.0.0-rc.5 — développement] — 2026-12-15

- Nouvelle page Configuration : import manuel du message expurgé Scan Paired Devices, distinction des appareils connus/nouveaux, affichage RSSI et sous-type, sélection et renommage avant export YAML.
- Génération groupée des volets, éclairages et interrupteurs avec conservation des options actives reconnues et refus des blocs ambigus, doublons et données sensibles potentielles.
- Pas de commande radio, de modification de fichiers, d'import de secrets ou de création dynamique d'entités. Validation ESPHome et reflash nécessaires.
- Tests Node de l'import/export et des exclusions. Les deux workflows rc.4 ont réussi, y compris les deux profils et les tests de secrets. Validation physique toujours requise.

## [1.0.0-rc.4 — développement] — 2026-12-15

- Assistant de migration manuel en sept étapes dans l'interface, aucune saisie de clé et aucune extraction déclenchée par le navigateur.
- Deux profils distincts : migration privée sans web ; fonctionnement quotidien avec options de récupération/découverte désactivées et logs INFO.
- Contrôle local des formats IO et des permissions POSIX sans affichage des secrets ; guide de sauvegarde protégée.
- Tests JavaScript et Python, compilation CI des deux profils avec identifiants fictifs. Validation matérielle et restauration encore à tester.
- Base radio rc.3 conservée. Les deux compilations rc.3 ont réussi (RAM statique 31,6 %, flash 65,7 %).

## [1.0.0-rc.3 — développement] — 2026-12-15

- Synchronisation intégrale des 10 commits amont depuis `0f3eb18` jusqu'à `7246a4c` (77 fichiers).
- Réception radio SX1262 : récupération de certaines trames avec défaut de cadrage lorsque le CRC est valide, correction ciblée d'un bit dans une réponse d'authentification attendue, reprise plus rapide après réponse endommagée.
- Nouveau pilote SX1276 logiciel optionnel ; identification des Calypso V2 et Split V2 et amélioration des suggestions YAML ; diagnostics chauffage et tests amont actualisés.
- Conservation de l'interface web, de la page Système, de la configuration et du workflow Heltec V3. Aucun conflit de fichiers.
- Fusion avec les deux historiques Git. CI de la rc.3 à vérifier ; essais physiques et validation de la migration TaHoma toujours requis.

Voir [Synchronisation amont](docs/fr/synchronisation-amont.md).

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
