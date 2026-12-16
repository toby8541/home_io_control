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

Page Portails et accès : ouverture, arrêt, fermeture individuels. Pas de curseur de pourcentage. Les commandes de mouvement sont confirmées et exigent un compagnon seen ; arrêt individuel disponible lorsque le flux local est actif. Les indications « Fermé » / « Non fermé » sont des états publiés, pas des preuves physiques ; état non confirmé si le serveur déclare assumed_state ou si le flux/companion manque. L'interface affiche les diagnostics associés quand présents. Ouverture piétonne et éclairage spécifique reportés jusqu'à vérification du modèle et de ses capacités. Pas de neutralisation des protections.

## Exclusion stricte des groupes

Seuls les covers dont le compagnon exact et unique indique roller_shutter, sous-type 0, classe shutter, seen et aucune contradiction peuvent être sélectionnés. Confirmation individuelle supplémentaire. Refus par défaut des inconnus, portes, portails, garages, fenêtres, volets de sous-type non autorisé, marqueurs absents ou incohérents. La vérification est répétée avant sélection, avant formation du groupe, sur mise à jour des états et avant chaque envoi. Une perte d'éligibilité annule la suite de la série. La reconnexion efface les sélections. Une commande déjà envoyée n'est pas annulée.

Ce filtrage appartient au tableau de bord, pas à l'API native ESPHome, qui reste accessible aux administrateurs autorisés. Un YAML qui classe physiquement mal un appareil peut tromper la classification ; vérifier l'installation avant toute commande collective. Aucun groupement ne doit commander un portail. Si le compagnon ne remonte pas dans le flux web, le groupe reste indisponible plutôt que de contourner cette vérification.

## Validation

Tests Node sur associations, refus, données manquantes, contradictions, revalidation et états. Les deux profils CI incluent un portail synthétique. Essais de navigateur et physiques requis : voir [feuille de route](feuille-de-route.md). Vérifier sur l'Axovia les retours d'état, les protections fabricant, les télécommandes physiques, le fonctionnement hors Internet et sans TaHoma, puis l'absence de mouvement lors d'une commande groupée de volets. Toujours effectuer les essais sous surveillance, zone dégagée ; conserver TaHoma et la commande physique comme recours. Aucune compatibilité Axovia déclarée à ce stade.

## Durcissement rc.13

Le compagnon v2 remplace v1, les groupes nécessitent web_group_verified: true dans le YAML d'un volet roulant de sous-type 0 vérifié physiquement. Les accès affichent la dernière observation du registre non optimiste, pas une preuve d'état actuel. Voir [sécurité rc.13](securite-rc13.md) pour les limites et la nouvelle procédure.
