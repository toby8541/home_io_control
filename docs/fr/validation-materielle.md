# Protocole de validation matérielle — rc.15

**Statut : non exécuté sur matériel réel.** Ne pas publier v1.0.0 stable sur la seule base de CI. Noter la version exacte, les écarts et les résultats dans une copie privée de cette checklist. Aucun identifiant IO, clé, mot de passe, journal de récupération ou archive de secrets dans un ticket GitHub.

## A. Préparation et point de retour

- [ ] Heltec WiFi LoRa 32 V3/V3.2/V3.4 SX1262 EU868 : révision réelle, antenne 868 MHz reliée avant alimentation, câble USB de données, alimentation stable.
- [ ] Relever les modèles et variantes IO réellement présents (volets, solaire, Axovia 3S io, commandes physiques, éclairages). Exclure RTS. Identifier la TaHoma réelle et vérifier la procédure amont adaptée.
- [ ] Sauvegarde Home Assistant et configuration ESPHome existante ; garder Overkiz et TaHoma fonctionnels, télécommandes physiques à portée, aucun reset moteur.
- [ ] Conserver le manifeste rc.15, le commit complet et ESPHome 2026.11.3 (cible CI) ; si version différente, recompiler et revalider. Ne jamais flasher la fixture CI.
- [ ] Préparer un dossier neuf via [assistant](assistant-installation.md), garder les secrets locaux hors Git et protégés. Examiner les résultats CI et alertes CodeQL ouvertes avant installation.

## B. Démarrage sans commande

- [ ] Valider/ compiler le profil migration, flash USB ; vérifier boot, Wi-Fi 2,4 GHz, API chiffrée, version, aucune interface web en migration.
- [ ] OLED : IP et version correctes, état API conforme, radio initialisée sans défaut, compteur du registre cohérent (pas nombre d'entités). Vérifier extinction après 5 min sans changement, réveil PRG, réveil sur changement. Ne pas maintenir PRG au boot.
- [ ] Vérifier réception de télécommande IO et journaux privés ; pas de défaut radio au repos. Ne pas débrancher l'antenne sous tension.
- [ ] Si démarrage instable, radio absente, échauffement anormal ou resets, arrêter ici.

## C. Migration et premier appareil

- [ ] Suivre [migration privée](migration-tahoma.md) uniquement pour son installation autorisée. Désarmer récupération après usage, conserver la clé et identité en local. Ne pas effacer de produit réel.
- [ ] Scan des appareils, vérifier le type/sous-type réel, établir inventaire privé. Si type absent ou incohérent, configuration manuelle et documentation amont ; ne jamais deviner.
- [ ] Tester d'abord un seul volet 2W, zone dégagée : ouvrir/arrêter/fermer, position intermédiaire si réellement supportée, état après télécommande physique. Vérifier la réaction aux refus sans relance automatique.
- [ ] Vérifier chaque volet séparément et les solaires selon modèle. Autoriser web_group_verified seulement sur volet roulant sous-type 0 réellement vérifié. Autoriser web_load_verified seulement sur charge ordinaire vérifiée. Ne pas activer ces options sur les accès ou commandes techniques.
- [ ] Sauvegarder la configuration réelle puis passer en quotidien (INFO, récupération/découverte/scan désactivés). Ne pas écraser le YAML rempli avec le modèle. Vérifier que seules les fonctions voulues sont visibles et que la clé n'est pas affichée.

## D. Axovia 3S io — essais individuels sous surveillance

Le type gate_opener sous-type 58 est une hypothèse tant que le scan ne l'a pas confirmé. Ne pas désactiver cellules, sécurités anti-obstacle, paramètres constructeur ou commandes physiques. Faire contrôler les protections conformément à la notice du fabricant par une personne qualifiée si nécessaire. Ne pas utiliser une personne ou un obstacle improvisé comme test.

- [ ] Portail dans la page Portails et accès, sans curseur ni checkbox de groupe. Identité confirmée, état inconnu en absence de données, âge du statut visible. Ne pas assimiler HTTP accepté à une fermeture.
- [ ] Zone dégagée et supervision directe : ouverture, arrêt, fermeture, retours d'état à l'arrêt et pendant les mouvements, commande physique toujours opérationnelle. Tester ouverture piétonne et éclairage seulement si pris en charge/validés par une procédure distincte (non activés dans l'interface rc.15).
- [ ] Surveiller physiquement le portail lors d'une commande groupée de volets vérifiés : aucun mouvement de portail. Vérifier exclusions également pour garage/fenêtre si présents. Ne pas provoquer une situation dangereuse.
- [ ] Vérifier que les observations radio et les refus correspondent aux journaux privés ; le journal web ne corrèle pas une transaction radio à une requête HTTP. Aucun essai de protections via le tableau de bord.
- [ ] Si un mouvement inattendu survient, arrêter avec le moyen physique sûr, interrompre les essais, mettre la passerelle hors service lorsque sûr et revenir à la configuration d'origine.

## E. Autonomie et reprise

Procéder au repos, une modification à la fois, sans désactiver les protections physiques ni utiliser les coupures pour tester un mouvement dangereux.

- [ ] Couper Internet seulement (LAN/Wi-Fi et alimentation conservés) ; tester accès local, HA et commandes physiques. Rétablir Internet.
- [ ] Arrêter HA puis vérifier le tableau de bord local et OLED ; vérifier reprise API après redémarrage HA.
- [ ] Couper temporairement Wi-Fi/LAN au repos, vérifier blocage interface, aucune répétition d'anciennes commandes après reconnexion, sélection des groupes effacée. Vérifier le retour à l'état attendu.
- [ ] Éteindre la TaHoma sans l'effacer, vérifier tous les équipements autorisés, télécommandes et automatismes locaux. Deux passerelles ayant la même identité peuvent perturber les remontées ; n'en conserver qu'une en fonctionnement quotidien.
- [ ] Redémarrage de la Heltec au repos, puis redémarrage électrique contrôlé. Vérifier états, version, aucune commande spontanée, reconnexion. Vérifier que les états anciens ne sont pas interprétés comme une position actuelle.

## F. Endurance et mesures

Relever au démarrage puis à H1, H24, H72 et J7 au minimum. Comparer à charge comparable (nombre d'appareils/clients, versions). Les seuils ci-dessous sont des critères de projet, non des garanties fabricant.

| Mesure | H0 | H1 | H24 | H72 | J7 |
|---|---|---|---|---|---|
| RAM libre / minimum / plus grand bloc | | | | | |
| Fragmentation du tas | | | | | |
| Temps de boucle publié | | | | | |
| Uptime / raison du dernier reset | | | | | |
| Wi-Fi RSSI / IO RSSI par appareil | | | | | |
| Compteurs sans réponse / non confirmés | | | | | |
| Navigation iPhone/tablette, fluidité | | | | | |

- [ ] Aucun reset inexpliqué, blocage ou commande spontanée durant 7 jours ; aucune tendance persistante à la baisse de RAM libre ou plus grand bloc à charge comparable. Si RAM/fragmentation se dégrade, prolonger l'analyse et ne pas promouvoir.
- [ ] Vérifier les délais observés des commandes individuelles, relever médiane et maximum sur une série d'essais normaux et espacés, sans dépasser les cycles de service moteur. Les résultats HTTP ne mesurent pas la durée réelle du mouvement.
- [ ] Examiner la progression des compteurs radio sans calculer un taux de réussite non supporté. Détecter les refus récurrents ; ne pas relancer en boucle.
- [ ] Vérifier le tableau de bord sur iPhone et tablette (Safari/WebKit n'est pas couvert par Chromium/Firefox), mode clair/sombre et navigation sans débordement.

## G. Sauvegarde, restauration et retour arrière

- [ ] Créer et vérifier une archive chiffrée de la configuration **réelle** avec tous les fichiers utilisés, y compris OLED et web ; conserver séparément HA, dépendances épinglées et compteurs 1W si utilisés.
- [ ] Restaurer dans un dossier neuf privé, comparer les fichiers et valider/ compiler sans écraser l'original. Tester restauration physique sur carte de secours uniquement si disponible, ancienne carte et TaHoma éteintes avant l'activation d'une identité dupliquée.
- [ ] Retour arrière : arrêter la Heltec, réactiver TaHoma, restaurer les automatismes Overkiz si modifiés, vérifier toutes les commandes physiques. Ne pas réinitialiser les moteurs.
- [ ] Relever les résultats avec état OK / KO / non testé / non applicable, preuves expurgées et correctifs nécessaires.

## Décision de publication

CI (y compris les deux navigateurs et CodeQL) réussie pour le commit exact, alertes pertinentes examinées, aucun défaut bloquant, migration validée sur matériel, essais de sécurité des accès et d'exclusion réussis, autonomie et endurance validées, sauvegarde et retour arrière vérifiés. Tout KO critique ou test obligatoire non effectué bloque la promotion stable. Les appareils non testés ne sont pas déclarés compatibles. Le contrôle côté navigateur ne remplace pas un contrôle d'accès serveur. Ne pas supprimer TaHoma ni ses configurations à ce stade.
