# RC.19 — ouverture piétonne d'un portail vérifié

Le propriétaire de l'Axovia 3S io (sous-type 58) a confirmé l'essai de la commande Pedestrian Position déjà présente en RC.18 : un seul vantail, fermeture automatique et retour fermé. La RC.19 ne change aucun octet du protocole radio, ni la minuterie de la motorisation, ni les protections. Ce résultat n'est pas généralisé aux autres motorisations.

## Activation volontaire

Sauvegarder le YAML et le module web RC.18. Remplacer io-web-dashboard.mjs par celui de la RC.19. Modifier hioc_release à "1.0.0-rc.19" et le ref du composant externe au commit `f4bf5a6fea1999e0f292678c64f8a8b99a8264db`.

Ajouter sous le bloc du portail déjà vérifié :

```yaml
    gate_pedestrian_verified: true
```

Conserver le type gate_opener, sous-type 58, classe gate (valeur par défaut pour ce type), optimistic_state: false et les paramètres de suivi déjà validés. L'option est fausse par défaut. Ne pas l'activer pour un modèle non testé ; le bouton expérimental existant garde son comportement historique lorsqu'elle est absente.

Le bouton Home Assistant garde son nom et son identifiant Pedestrian Position ; pour une nouvelle installation, il n'est plus désactivé par défaut quand le propriétaire a opté pour cette fonction. Une éventuelle désactivation manuelle antérieure dans HA est conservée par HA.

## Interface web

La page Portails et accès présente « Ouvrir en mode piéton » pour le modèle vérifié. Snapshot authentifié, classification cohérente, indication de fermeture reçue dans les 120 dernières secondes, confirmation manuelle et vérification renouvelée juste avant le POST vers le bouton natif de ce même portail ; aucune commande de bouton générique, aucun groupe. Un clic récent est bloqué si l'observation de fermeture reste inchangée. Aucun réessai automatique. L'arrêt individuel reste accessible et les commandes d'ouverture totale et fermeture sont inchangées.

Le rafraîchissement HTTP des métadonnées n'ajoute pas de sondage radio. Le réglage status_refresh_interval déjà validé à 1min facilite la disponibilité du bouton. Un état fermé publié est une observation, pas une preuve de position physique. La page n'est pas un système de sécurité ; les protections moteur restent indispensables. HA/API natives ne sont pas filtrées par ces restrictions web. La position intermédiaire exacte et le nombre de vantaux ouverts ne sont pas déduits : l'état reste fermé/non fermé/mouvement, et la fermeture suit la programmation Somfy existante.

## Vérification

Attendre la réussite de la CI ; compiler et installer depuis ESPHome 2026.12.1, pas à partir d'un binaire CI générique. Rester devant le portail avec la zone dégagée ; tester l'ouverture piétonne locale une fois depuis l'état fermé, observer le vantail et le cycle automatique. Contrôler ensuite les commandes d'ouverture totale et fermeture, les volets, le store et les retours Home Assistant. L'éclairage D439A6 reste un problème distinct non corrigé par RC.19.

Pour revenir à RC.18, restaurer ensemble le YAML et le module web précédents, retirer gate_pedestrian_verified, puis recompiler et installer en OTA.
