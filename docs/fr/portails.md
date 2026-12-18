# Portails et accès — rc.10

La page Portails et accès distingue les portails, portes de garage, portes et fenêtres du pilotage des volets. Premier appareil cible : Somfy Axovia 3S io. La documentation amont rapporte Elixo 3S io (gate_opener, sous-type 58), mais pas une validation de l'Axovia. Ne pas présumer que les appareils sont identiques.

## Identification et configuration

Suivre la migration privée et le scan existants, sans effacer TaHoma. Vérifier le type, sous-type, adresse et appareil physique. Exemple hypothétique, uniquement si le scan confirme ces valeurs :

```yaml
cover:
  - platform: home_io_control
    name: "Portail Axovia 3S io"
    io_device_id: "XXXXXX"  # remplacer par l'adresse réellement détectée
    io_device_type: "gate_opener"
    io_subtype: 58
    optimistic_state: false
```

Ne pas copier cet identifiant fictif. La rc.10 génère un compagnon texte `<Nom> HIOC Cover Kind` pour les covers 2W nommés (nom <= 95 octets) dont le type et sous-type sont explicitement déclarés. Le compagnon publie le type, sous-type et classe issus du YAML, et une indication pending, seen ou conflict selon la présence d'un premier contact et la cohérence du registre. Il n'émet aucune trame et ne publie ni clé ni adresse IO. Il ne prouve pas l'identité physique : le registre peut refléter la déclaration YAML plutôt qu'un type indépendant lu sur l'air. Vérifier la déclaration avec le scan et les essais physiques. Les noms doivent être uniques dans chaque espace appareil. L'interface rapproche l'identifiant exact du compagnon et du cover, pas son nom marketing ni une ressemblance. En l'absence de métadonnée cohérente, l'appareil est exclu des groupes. Les covers 1W et autres types restent hors groupes en rc.10.

## Commandes

Page Portails et accès : ouverture, arrêt, fermeture individuels. Pas de curseur de pourcentage. Les commandes de mouvement sont confirmées et exigent un compagnon seen ; arrêt individuel disponible lorsque le flux local est actif. Les indications « Fermé » / « Non fermé » sont des états publiés, pas des preuves physiques ; état non confirmé si le serveur déclare assumed_state ou si le flux/companion manque. L'interface affiche les diagnostics associés quand présents. Depuis rc.19, ouverture piétonne opt-in après vérification matérielle ; éclairage spécifique à vérifier indépendamment. Pas de neutralisation des protections.

## Exclusion stricte des groupes

Seuls les covers dont le compagnon exact et unique indique roller_shutter, sous-type 0, classe shutter, seen et aucune contradiction peuvent être sélectionnés. Confirmation individuelle supplémentaire. Refus par défaut des inconnus, portes, portails, garages, fenêtres, volets de sous-type non autorisé, marqueurs absents ou incohérents. La vérification est répétée avant sélection, avant formation du groupe, sur mise à jour des états et avant chaque envoi. Une perte d'éligibilité annule la suite de la série. La reconnexion efface les sélections. Une commande déjà envoyée n'est pas annulée.

Ce filtrage appartient au tableau de bord, pas à l'API native ESPHome, qui reste accessible aux administrateurs autorisés. Un YAML qui classe physiquement mal un appareil peut tromper la classification ; vérifier l'installation avant toute commande collective. Aucun groupement ne doit commander un portail. Si le compagnon ne remonte pas dans le flux web, le groupe reste indisponible plutôt que de contourner cette vérification.

## Validation

Tests Node sur associations, refus, données manquantes, contradictions, revalidation et états. Les deux profils CI incluent un portail synthétique. Essais de navigateur et physiques requis : voir [feuille de route](feuille-de-route.md). Vérifier sur l'Axovia les retours d'état, les protections fabricant, les télécommandes physiques, le fonctionnement hors Internet et sans TaHoma, puis l'absence de mouvement lors d'une commande groupée de volets. Toujours effectuer les essais sous surveillance, zone dégagée ; conserver TaHoma et la commande physique comme recours. Aucune compatibilité Axovia déclarée à ce stade.

## Durcissement rc.13

Le compagnon v2 remplace v1, les groupes nécessitent web_group_verified: true dans le YAML d'un volet roulant de sous-type 0 vérifié physiquement. Les accès affichent la dernière observation du registre non optimiste, pas une preuve d'état actuel. Voir [sécurité rc.13](securite-rc13.md) pour les limites et la nouvelle procédure.


## Suivi de fermeture automatique rc.16

Sur un Axovia 3S io du propriétaire, le scan a confirmé `gate_opener` / sous-type 58 et les commandes et retours de fin de course fonctionnaient avec rc.15. Le moteur est configuré pour se refermer automatiquement après 10 s. Un prototype YAML de lecture accélérée a montré une détection du mouvement de fermeture ; ce résultat n'est pas encore une validation de rc.16 native.

Dans l'entrée `cover:` **existante** du portail (ne pas en créer une seconde), ajouter :

```yaml
    optimistic_state: false
    status_refresh_interval: 1min
    gate_auto_close_followup: 60s
```

Conserver le nom, l'ID IO, l'inversion et les autres options existantes. Ne laisser qu'une définition de chaque clé. L'option est facultative, acceptée de 15 à 120 s, et réservée aux `gate_opener` de sous-type 58, classe `gate`, avec `optimistic_state: false`. Elle ne change pas la temporisation de fermeture du moteur. Supprimer l'ancien suivi accéléré YAML expérimental si présent, pour éviter deux mécanismes de lecture.

Après observation radio d'une ouverture complète à l'arrêt, la passerelle ouvre une fenêtre de suivi. Elle peut demander un statut via la file normale au plus toutes les 5 s, en tenant compte des dernières réponses. Lors d'un mouvement observé, le suivi natif existant assure les lectures. La fenêtre expire à la durée configurée ou sur fermeture observée ; une ouverture continue n'arme pas indéfiniment de nouvelles fenêtres. Le délai de 5 s est une cadence de demande, pas une garantie de réception. Un portail ouvert en dehors de la fenêtre est toujours suivi par le rafraîchissement normal. La perte radio n'autorise jamais à supposer une fermeture.

### Essais de réception

1. Sauvegarder la configuration privée rc.15 et les fichiers associés ; garder les secrets hors du dépôt. Valider et compiler le candidat épinglé, puis installer via ESPHome après CI réussie.
2. Depuis HA, ouvrir sous surveillance, zone dégagée. Laisser le moteur effectuer sa fermeture automatique. Vérifier les journaux `automatic-close follow-up active`, les retours du mouvement, puis la fermeture observée et `follow-up ended (closed reported)`.
3. Répéter depuis la commande physique, sans dépasser le cycle de service du moteur. Vérifier dans HA et la page Portails et accès. Une réception trop tardive du premier état ouvert peut empêcher le suivi accéléré.
4. Si les conditions d'exploitation permettent un essai d'ouverture maintenue avec la commande prévue par le fabricant, vérifier l'expiration sans répétition des lectures accélérées ; ne pas neutraliser les protections. Sur perte de signal, contrôler les compteurs d'échanges et conserver la commande physique. Ne pas déclencher de mouvements sur la base de l'état seul.
5. Retour arrière : restaurer la configuration rc.15 sauvegardée et ses fichiers, puis valider/compiler/installer. Ne pas effacer l'appairage ni réinitialiser les moteurs.

La RC.16 ne change ni le classement web des accès, ni les commandes, ni l'appairage. L'intervalle de suivi n'est pas une fonction de sécurité.


## Suivi amélioré rc.17

Le test natif rc.16 sur l'Axovia a montré que l'arrêt complètement ouvert pouvait ne jamais être reçu avant la fermeture. La fenêtre de suivi n'était alors pas armée. L'originator `automatic_cycle(0xFE)` est apparu pendant la fermeture, avec position courante inconnue et cible fermée, sans direction affichée.

La configuration rc.16 reste inchangée (`gate_auto_close_followup: 60s`, `optimistic_state: false`, `status_refresh_interval: 1min`). La durée est désormais comptée à partir du premier rapport fiable d'ouverture en cours, d'ouverture complète ou, en l'absence de ces rapports, d'une fermeture en cours avec originator de cycle automatique. Un accusé de commande immédiat ou un arrêt synthétique ne constitue pas un tel rapport.

Pendant la fenêtre, une lecture supplémentaire peut être mise en file si aucun statut récent n'a été reçu depuis au moins 5 s ; les lectures natives de mouvement restent prioritaires. La fenêtre ne repart pas à chaque mouvement ou rapport et expire même si le portail ne se ferme pas. Une fermeture observée autorise un nouveau cycle. Les 5 s ne garantissent pas la réception (radio, interférences et réessais peuvent retarder une lecture).

Pour les portails explicitement configurés avec ce suivi, la direction de fermeture peut être affichée quand un même rapport fiable indique mouvement, cible fermée et originator de cycle automatique alors que la position actuelle est inconnue. Ce n'est pas un capteur de position supplémentaire. L'état fermé n'est pas déduit du temps écoulé ; conserver les protections et l'observation physique.

Essai sous surveillance : conserver la fermeture automatique moteur de 10 s, ouvrir depuis HA, laisser le moteur terminer son cycle, observer le début du suivi, les rapports de mouvement et la fermeture réellement reçue. Répéter depuis la télécommande. Vérifier les écarts entre les rapports et les compteurs d'échanges ; ne pas multiplier les cycles si la réception est mauvaise. L'interface locale et HA doivent rester cohérents. En cas d'anomalie revenir à la configuration privée rc.16 sauvegardée. Aucun appairage ou changement de clé nécessaire.


## Métadonnées locales (rc.18)

La rc.18 conserve le suivi automatique rc.17 sans changer les sondages radio. Les marqueurs techniques sont internes à ESPHome ; la page locale authentifiée lit leur snapshot toutes les 3 s lorsque visible. Voir [mise à jour conjointe](metadonnees-locales-rc18.md).

## Ouverture piétonne (rc.19)

Voir [activation et validation rc.19](ouverture-pietonne-rc19.md). La commande de déplacement partiel existante est conservée ; le retour d’état ne distingue pas nécessairement un vantail ouvert de deux vantaux ouverts.
