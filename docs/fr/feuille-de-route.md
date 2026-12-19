# Feuille de route — Home IO Control (fork français)

Mise à jour : 2026-12-19. Objectif : remplacer TaHoma sur les équipements IO compatibles du propriétaire, sans dépendance quotidienne au cloud. Les numéros ci-dessous sont ceux du fork, pas du projet amont. Une compilation CI ne constitue pas une validation physique.

| Version | Objectif | État |
|---|---|---|
| 1.0.0-rc.1 à rc.8 | Fondation, web, moteur radio, migration, gestionnaire, sauvegarde, mises à jour, diagnostics | CI réussie, essais matériels à faire |
| 1.0.0-rc.9 | Pilotage local avancé | CI réussie, essais matériels à faire |
| 1.0.0-rc.10 | Portails : interface distincte et exclusion stricte des groupes de volets | CI réussie, essais matériels à faire |
| 1.0.0-rc.11 | Écran OLED Heltec V3 | CI PR réussie, essais matériels à faire |
| 1.0.0-rc.12 | Assistant d'installation simplifié et préparation de la validation | CI réussie |
| 1.0.0-rc.13 | Durcissement sécurité, pilotage et CI | CI réussie, alertes CodeQL à examiner |
| 1.0.0-rc.14 | Performances, données périmées et suivi radio | 28 jobs CI réussis |
| 1.0.0-rc.15 | Tests navigateur, restauration, validation physique | Simulateur et protocole développés, CI et essais à vérifier |
| 1.0.0-rc.16 | Suivi natif borné de la fermeture automatique Axovia | Prototype YAML testé ; CI et essais du composant natif requis |
| 1.0.0-rc.17 | Suivi dès le mouvement observé et direction de fermeture automatique | Tests de politique ; CI et essais matériels requis |
| 1.0.0-rc.18 | Métadonnées techniques internes, activité HA lisible et web authentifié | Tests hôtes, CI et essais matériels requis |
| 1.0.0-rc.19 | Ouverture piétonne opt-in, bouton HA et commande web dédiée | Essai RC.18 positif sur Axovia ; CI et validation RC.19 requises |
| 1.0.0-rc.20 | Assistant débutant pour l'ajout d'appareils IO | Compilations locales réussies ; CI et essais physiques requis |
| 1.0.0-rc.21 | Assistant graphique sans TaHoma, mode simple et outils avancés | CI et essais matériels requis |
| 1.0.0 | Version stable | Conditionnée aux essais réels, dont Axovia 3S io |

## rc.10 — Portails et accès

### Modèles et périmètre

- Premier appareil cible : Somfy Axovia 3S io (portail battant du propriétaire). Ce modèle précis n'est pas encore confirmé dans la documentation amont de la base radio actuelle.
- Référence de comparaison : Elixo 3S io ; ouverture, fermeture et arrêt rapportés, sous-type 58, ouverture piétonne non rapportée. Voir [documentation amont](../devices/somfy-garage-gate-openers.md). Ne pas assimiler automatiquement les deux modèles.
- Déterminer le type et sous-type réellement remontés par le scan de l'installation ; `gate_opener` et sous-type 58 sont une hypothèse à vérifier. Aucun appairage de force ni réinitialisation de la motorisation.
- Garder le protocole et les dispositifs de protection du fabricant intacts. RTS hors périmètre.

### Interface et règles d'éligibilité

- Rubrique « Portails » distincte de « Volets » ; carte dédiée avec nom, état réellement publié, ouvrir, arrêter, fermer. L'état inconnu/non confirmé reste explicite, sans simuler une position.
- Ouverture piétonne et éclairage seulement si la capacité et la commande correspondantes sont réellement disponibles, associées au bon appareil et validées ; ouverture piétonne expérimentale à ce stade. Pas de curseur de position pour un portail de sous-type 58. Ne pas déduire une capacité depuis une valeur générique ou le nom.
- Exclusion stricte des portails, portes de garage, fenêtres et appareils dont la classe n'est pas vérifiée des groupes de volets. La rc.9 repose encore sur une confirmation manuelle : cette confirmation seule ne suffit pas. S'appuyer sur le type IO configuré et vérifié ou un inventaire local explicite des identités autorisées de volets roulants, avec métadonnées cohérentes. Si les métadonnées nécessaires ne sont pas publiées, refuser par défaut, ne pas déduire depuis le nom ou la présence d'un curseur. Exclure les types contradictoires ou inconnus.
- Vérifier l'éligibilité à la sélection, à la constitution du groupe et de nouveau avant chaque envoi ; supprimer les sélections devenues inéligibles, y compris après reconnexion ou changement de configuration. Toute commande individuelle de mouvement reste confirmée (arrêt immédiatement accessible). Ne pas intégrer les portails dans les groupes automatiques.
- Présenter les diagnostics IO et refus réels (RSSI, dernier contact, erreurs) sans prétendre qu'ils prouvent la sécurité ou l'exécution d'un mouvement. Une réponse HTTP acceptée ne confirme pas le mouvement. Les restrictions d'interface ne constituent pas une barrière d'accès à l'API native ESPHome ; documenter cette limite.

### Critères d'acceptation logiciels

- Tests unitaires et si possible navigateur : portail, garage, fenêtre, type inconnu, métadonnées manquantes/contradictoires et nom trompeur ne peuvent jamais entrer dans un groupe de volets. Un volet explicitement admissible reste pilotable ; aucun contournement par recherche, sélection périmée ou reconnexion.
- Vérifier que les portails ne reçoivent aucun envoi groupé, y compris lorsqu'une série est en cours ; les commandes individuelles ne confondent pas ouverture piétonne et position intermédiaire.
- Compiler les deux profils Heltec avec un portail fictif de type gate_opener sous-type 58 et des volets. Les tests utilisent exclusivement des données synthétiques.
- Ne pas promouvoir une version stable en l'absence de validation sur matériel.

### Validation physique de l'Axovia

- Relever type/sous-type et identifier l'appareil réel sans effacer TaHoma ; inventorier les télécommandes et automatismes.
- Sous surveillance et zone de mouvement dégagée, vérifier les commandes individuelles ouvrir/arrêter/fermer et les retours d'état ; tester l'ouverture piétonne et l'éclairage uniquement si disponibles.
- Conserver cellules photoélectriques, sécurités anti-obstacle et réglages fabricant. Vérifier les protections conformément à la notice du fabricant, sans les neutraliser ; maintenir une commande physique accessible.
- Vérifier qu'une commande groupée de volets n'actionne jamais le portail. Tester la perte de connexion sans provoquer de mouvement imprévu.
- Vérifier le fonctionnement local sans Internet puis sans TaHoma, ainsi que le retour arrière, avant de déclarer l'Axovia compatible. Garder la box d'origine disponible tant que tous les tests ne sont pas réussis.

## Ensuite

OLED : informations locales sans secrets. Assistant d'installation : profils, configuration, sauvegarde et vérification. La version stable exige les essais de migration, radio, sécurité, restauration et fonctionnement hors ligne pour les équipements réellement utilisés.
