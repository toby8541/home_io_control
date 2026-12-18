# RC.18 — Activité Home Assistant et métadonnées locales

## Principe

Les entités techniques générées HIOC Cover Kind et HIOC Load Kind sont internes à ESPHome : elles ne sont plus annoncées à Home Assistant via l'API native. Les entités cover, light, switch et les autres diagnostics ne changent pas. Les anciens événements peuvent rester dans l'historique HA selon sa rétention ; les anciennes entités peuvent apparaître indisponibles. Aucune modification du YAML Home Assistant, des automatisations ou de Recorder n'est requise.

Le tableau de bord lit les marqueurs par GET /hioc/metadata, via le serveur web ESP32 protégé par l'authentification ESPHome et ses contrôles d'origine. Le snapshot ne contient que les marqueurs techniques, pas de clés, de journaux ni l'ensemble des entités internes. Limite de 64 marqueurs ; un conflit d'identité ou un dépassement invalide le snapshot jusqu'au redémarrage. Le profil de migration sans serveur web n'expose pas cette route.

Le rafraîchissement est local HTTP toutes les trois secondes quand la page est visible ; aucun sondage radio additionnel. Les commandes de mouvement et de charge sont refusées sans métadonnées valides. Une série de groupe revérifie avant chaque envoi ; l'arrêt individuel reste disponible sur un flux natif connecté. Ce filtrage est celui du tableau de bord, pas une barrière d'accès à l'API native ni un système de sécurité moteur. Le suivi automatique du portail rc.17 est inchangé.

## Mise à jour de la rc.17

1. Sauvegarder les fichiers ESPHome existants et les secrets en privé.
2. Remplacer le fichier io-web-dashboard.mjs par celui de la rc.18 dans le dossier ESPHome. Ne pas mélanger le module web rc.17 et le firmware rc.18.
3. Dans le YAML principal io-homecontrol.yaml, mettre hioc_release à "1.0.0-rc.18" et le ref du composant externe au commit `a8692d2013df0fb20761f81b88f1fa77294755a9`. Conserver les équipements, clés, options du portail et réglages OTA existants.
4. Valider et compiler avec ESPHome 2026.12.1 ; vérifier la CI avant le flash OTA. Garder l'authentification digest et include_internal: false du package web.
5. Rafraîchir la page du navigateur. Tester les états et les commandes des volets et du store, puis le cycle du portail en gardant la zone dégagée. Vérifier l'activité HA après quelques minutes ; l'historique ancien n'est pas effacé.

## Retour arrière

Restaurer ensemble le YAML pointant vers le composant rc.17 et le module web rc.17 sauvegardé, puis valider et installer depuis ESPHome. Ne pas utiliser un binaire générique de CI.
