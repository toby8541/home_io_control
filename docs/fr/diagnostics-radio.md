# Diagnostic radio IO — rc.8

La nouvelle page Radio IO regroupe les entités natives du moteur radio, sans modifier ce moteur ni déclencher de trafic supplémentaire. Les mesures proviennent du flux local ESPHome ; la page n'interroge pas les serveurs Somfy.

## Activation

Dans Home Assistant, ouvrir l'appareil ESPHome puis activer les entités de diagnostic désactivées souhaitées, lorsque disponibles. Les compagnons sont créés par le composant amont et nommés d'après l'entité principale ; voir [Diagnostic entities](../diagnostic-entities.md). Active Issue est activé par défaut ; les autres sont facultatifs. Activer une entité dans HA ne garantit pas sa publication par le serveur web ESPHome : vérifier le flux et les noms sur la vraie carte. La rc.8 n'active pas include_internal, les journaux web ni un nouvel endpoint.

| Entité native | Signification |
|---|---|
| RSSI | Signal radio IO lissé des trames reçues, en dBm ; pas le Wi-Fi |
| Last Contact | Âge depuis la dernière trame reçue (y compris une trame destinée à un autre contrôleur) ; actualisé environ une fois par minute entre trames |
| Exchange Failures | Total des échanges sortants sans réponse valide ; inclut lectures et commandes |
| Unconfirmed Exchanges | Total des échanges authentifiés sans réponse finale ; parfois normal selon le matériel |
| Active Issue | Dernier refus ou problème actif signalé ; une valeur vide publiée n'est pas une garantie d'absence de panne |
| Last Command Source | Source de la dernière commande connue |
| Last Commanded By | Identité radio du dernier contrôleur connue |

La page rapproche uniquement les noms normalisés (nom d'entité et identifiant, suffixe exact) au sein du même espace appareil ESPHome. Un conflit d'association n'est jamais résolu arbitrairement : les valeurs ambiguës sont masquées, les entités restent consultables dans Diagnostics. La normalisation n'est pas une preuve d'identité physique : utiliser des noms uniques et vérifier les correspondances. Les données absentes ou invalides restent « — » ; zéro est un vrai compteur. Si le flux se déconnecte, les valeurs radio sont masquées. Les valeurs sont celles publiées par le moteur, pas recalculées depuis une horloge du navigateur.

## Interpréter

- Un RSSI faible ou un nombre d'échecs croissant peut indiquer une liaison marginale, mais il n'existe pas de seuil universel garantissant la fiabilité. Comparer les relevés sur son installation.
- Un compteur sans confirmation finale croissant n'est pas nécessairement un mouvement raté. Certains moteurs ne renvoient jamais la réponse finale ; vérifier le mouvement réel.
- BAD_MAC signale un refus d'authentification. Contrôler sa configuration privée ; ne jamais publier une clé ni contourner les protections.
- Vent, pluie et température sont des protections du produit. Ne pas les désactiver pour tenter de corriger un échec.
- Un contact ancien n'implique pas que le moteur est hors ligne (veille, batterie, absence de trafic). Les compteurs cumulés peuvent se réinitialiser après redémarrage.
- Aucun dénominateur d'échanges total ni mesure de latence par commande n'est exposé par ces compagnons. La rc.8 ne fabrique ni pourcentage de réussite, ni temps de réponse, ni statut « hors ligne » à partir d'une simple absence de contact. Le test de disponibilité de la passerelle dans HA est distinct.

## Protocole d'essais matériels

Avant de retirer TaHoma, relever les valeurs sur chaque appareil et comparer commandes envoyées, mouvement réellement exécuté et retour d'état, y compris via les télécommandes. Tester une coupure Internet et un redémarrage, sans modifier les protections du moteur. Noter les différences de compteurs sur une même période sans redémarrage. Vérifier les moteurs solaires et les appareils à réponse tardive séparément. Ne pas lancer des commandes répétitives ou des scans en boucle ; conserver le retour arrière documenté.

La CI teste le regroupement, les ambiguïtés, les valeurs absentes, la distinction des erreurs et le masquage hors connexion, puis compile les deux profils. Aucun test de portée radio ni de mouvement réel n'a encore été réalisé.
