# Durcissement de la candidate rc.13

## Pilotage et preuve limitée

Le protocole radio reste inchangé. Le compagnon v2 des covers publie le type, sous-type et classe déclarés, l'autorisation de groupe, la cohérence du registre et une observation de la position/mouvement à partir des champs non optimistes du registre. Un contact n'est pas une preuve indépendante du type physique, et l'observation peut être ancienne ; ne jamais s'en servir comme capteur de sécurité. Le statut discret assumed_state d'ESPHome ne masque plus une observation réelle. En l'absence de métadonnée v2 valide, ouvrir, fermer et positionner sont refusés par le tableau de bord ; arrêt individuel possible. Les covers 1W sans compagnon v2 restent en lecture seule pour les mouvements (hors arrêt). HA reste inchangé.

Seuls les volets roulants 2W de sous-type 0 et classe shutter, après vérification du type par scan ET essai physique par le propriétaire, peuvent recevoir dans leur YAML :

```yaml
    web_group_verified: true
```

Ajouter la ligne à l'entrée existante uniquement, pas aux autres appareils. Sans cette autorisation, le groupe est refusé. Ne jamais l'ajouter à un portail. Le validateur refuse ce réglage sur un type/classe/sous-type non admissible. Le navigateur exige aussi le compagnon seen et une confirmation de session, puis revalide avant chaque envoi. Le résultat HTTP indique uniquement l'acceptation de la requête ; un suivi corrélé des réponses radio reste à réaliser en rc.14.

Pour un éclairage IO ou interrupteur IO ordinaire dont la fonction a été vérifiée physiquement, ajouter à son entrée existante :

```yaml
    web_load_verified: true
```

Ce réglage est accepté seulement sur les plateformes light/switch de type explicite light/on_off_switch et sous-type déclaré, avec un nom non vide. Un compagnon read-only dédié permet d'identifier le type et le contact. Sans lui, consultation uniquement. Les interrupteurs techniques générés par le composant n'ont pas ce compagnon. La confirmation en session reste nécessaire. Éviter les noms dupliqués, réservés ou avec slash. Recompiler après changement.

## Frontière de sécurité

Ces restrictions renforcent le tableau de bord, pas le serveur REST natif ou l'API Home Assistant. Un administrateur disposant des identifiants peut toujours utiliser les API natives, et un YAML mal classé ou une métadonnée personnalisée peut induire le tableau de bord en erreur. Ne pas exposer HTTP sur Internet ; utiliser un LAN de confiance. Pour une séparation de rôles stricte, désactiver le module web et utiliser des contrôles HA autorisés, ou concevoir et auditer une API serveur dédiée. Le filtrage serveur complet, les essais de navigateur et la corrélation des résultats radio ne sont pas déclarés résolus. Aucun mouvement de portail automatisé ajouté.

## CI

- Tests de refus des métadonnées v1/absentes, autorisation explicite des groupes et charges, états observés, noms réservés, vérification avant envoi.
- Compilation des deux profils avec exemples synthétiques autorisés ; aucun firmware de CI ne doit être flashé.
- Audit pip-audit des exigences Python de nos outils, version cryptography épinglée. Les dépendances transitives et avis évoluent.
- Workflow CodeQL JS/Python/C++ (build hôte pour C++), contrôle de l'absence de fichiers de secrets suivis et contrôle des paramètres de sécurité des profils.
- Les nouveaux jobs doivent réussir ; ils ne certifient pas la sécurité du matériel. Tester sur une Heltec réelle, avec protections du portail intactes et commandes physiques disponibles.

## Suite

rc.14 : suivi corrélé des commandes, données périmées, performance navigateur et OLED ; rc.15 : navigateur et validation physique/retour arrière. Pas de version stable avant validation.
