# Interface web locale — prototype français

Version candidate web (non validée sur matériel). Ce module optionnel utilise le serveur web ESPHome et son API locale : [configuration du serveur](https://esphome.io/components/web_server/) et [API](https://esphome.io/web-api/). Aucun changement du moteur radio.

## Installation

1. Installer et valider d'abord [la passerelle de base](installation.md) en mode privé sans web. Suivre [la migration](migration-tahoma.md), puis utiliser le profil quotidien avec récupération désactivée. Cible CI : ESPHome 2026.12.1.
2. Télécharger [io-web-dashboard.yaml](../../config/examples/io-web-dashboard.yaml) et [io-web-dashboard.mjs](../../config/examples/io-web-dashboard.mjs) depuis la même révision candidate que les profils utilisés. Copier les deux dans le dossier ESPHome à côté du YAML de la passerelle. Ne pas inclure les fichiers à partir d'une URL au moment de l'exécution.
3. Ajouter à secrets.yaml local, avec des valeurs uniques, jamais dans GitHub :

```yaml
io_web_user: "REMPLACER_PAR_UN_IDENTIFIANT"
io_web_password: "REMPLACER_PAR_UN_MOT_DE_PASSE_FORT"
```

4. Ajouter à io-homecontrol.yaml (fusionner avec un éventuel bloc packages existant) :

```yaml
packages:
  hioc_web: !include io-web-dashboard.yaml
```

Ne pas activer un second bloc web_server, ni un serveur OTA web. Le fichier utilise js_include, pas le mode local de l'interface standard : le JavaScript personnalisé est intégré au firmware. Conserver le SHA du composant épinglé dans le manifeste de la version utilisée, sans remplacer cette référence par une branche mouvante.

5. Valider, compiler puis installer en OTA native. Ouvrir http://io-homecontrol.local/ ou l'adresse IP de la carte, puis s'authentifier. Les ressources web sont intégrées, aucun CDN à joindre après installation.

## Ce qui est disponible

- Interface responsive en français, thème clair/sombre selon le navigateur.
- Flux SSE /events : états des entités publiées, connexion, durée de fonctionnement, recherche.
- Volets/stores : ouverture, arrêt, fermeture via API REST ; affichage de la position publiée (estimée en 1W, et parfois optimiste en 2W avant confirmation). Les requêtes HTTP ne prouvent pas que le moteur a exécuté la commande.
- Éclairages et interrupteurs : commande on/off après autorisation individuelle de session. Autres domaines et capteurs : consultation uniquement.
- Signal Wi-Fi et IP de la passerelle. RSSI IO, erreurs, dernier contact si les entités de diagnostic sont effectivement exposées par le firmware. Voir [diagnostics amont](https://github.com/laberning/home_io_control/blob/main/docs/diagnostic-entities.md).
- Navigation rc.21 : Accueil, Équipements, Ajouter un appareil, Première installation, Portails et accès ; mode Avancé pour les diagnostics, système, radio, commandes, configuration et rapport technique. Voir [le guide rc.21](demarrer-rc21.md). La page Système utilise les capteurs debug ESPHome (tas libre, minimum depuis démarrage, bloc libre maximal, fragmentation, temps de boucle), ainsi que version ESPHome, IP, Wi-Fi, motif de redémarrage et uptime SSE. Les valeurs sont absentes si non publiées ou si la connexion est perdue ; elles ne sont pas simulées. La RAM libre du tas n'est pas la RAM statique indiquée par le compilateur.
- Aucun appareil fictif. La liste montre les entités configurées/publiées, pas un scan radio brut.

- Page Migration : checklist manuelle, sans saisie de clé ni appel radio, sans persistance des confirmations. Voir [le guide](migration-tahoma.md).

- **Ajouter un appareil** : assistant débutant qui distingue un appareil neuf, un appareil déjà associé à la clé IO, un appareil encore rattaché à une autre box et un protocole inconnu. Il guide la préparation et la détection depuis ESPHome / Home Assistant, sans appel radio depuis le navigateur. Le résultat expurgé du scan peut ensuite être importé, nommé et exporté en YAML.

- Page Configuration : import manuel du message expurgé Scan Paired Devices, sélection/renommage des nouveaux appareils compatibles et brouillon YAML groupé. Voir [gestionnaire d'équipements](gestionnaire-equipements.md).

- Page Radio IO : regroupement des compagnons radio, mesures réelles publiées, ambiguïtés et valeurs manquantes explicites ; aucun sondage supplémentaire. Voir [diagnostics radio](diagnostics-radio.md).

- Pilotage rc.9 : curseur de position explicite, commandes on/off après autorisation de session, groupe temporaire de volets avec envoi séquentiel. Voir [pilotage local](pilotage-local.md) pour les limites et précautions.

- Page Portails et accès rc.10 : commandes individuelles, métadonnées générées par le composant, pas de pourcentage ni groupe. Voir [portails](portails.md).

## Sécurité et limites

HTTP local, non chiffré : Digest protège le mot de passe contre l'envoi en clair mais pas les données elles-mêmes. Ne jamais publier le port 80 sur Internet, ni via tunnel/reverse proxy public. Utiliser uniquement un réseau de confiance, limiter les accès au niveau du réseau. L'authentification web n'est pas une séparation de rôles ; le serveur ESPHome expose aussi son API pour les entités, même si ce tableau de bord masque certains contrôles. Désactiver les fonctions d'appairage et de récupération après migration. Pas de logs dans le web, pas d'OTA web ; conserver API chiffrée et OTA native protégée. Ne jamais partager de secrets.

Cette interface ne modifie pas le YAML, n'ajoute pas d'appareils à chaud, ne déclenche pas la récupération de clé et n'affiche pas les journaux. Les scan et appairage restent dans ESPHome/Home Assistant. Certains diagnostics sont désactivés par défaut ou absents selon le modèle ; ne pas confondre signal Wi-Fi et signal radio IO. Le serveur consomme de la RAM : vérifier la stabilité du hub avec/sans ce module.

## Tests

[Compilation CI et reproduction](compilation-ci.md). Tester en plus les nouveaux capteurs système, leur actualisation et la navigation sur la carte physique.

`node --test tests/web/dashboard.test.mjs` vérifie les fonctions de transformation (Node.js 18+). Cela ne remplace pas un test navigateur ou firmware.

- [ ] Compiler avec ESPHome et vérifier la place flash/RAM.
- [ ] Vérifier connexion Digest et absence de ressources externes (réseau du navigateur).
- [ ] Vérifier les états avec et sans Wi-Fi, reconnexion, mode clair/sombre, mobile.
- [ ] Tester ouverture/arrêt/fermeture d'un seul volet, vérifier le retour réel et HA.
- [ ] Vérifier que les logs et l'OTA web sont désactivés.
- [ ] Vérifier qu'une coupure Internet n'affecte pas l'interface.
- [ ] Vérifier la stabilité radio avant toute promotion vers dev/stable.

Retour arrière : retirer le package hioc_web du YAML puis reflasher via OTA native. La configuration IO et les appairages restent inchangés.

- rc.13 : autorisations explicites YAML des groupes et charges, observations des accès, refus par défaut. Voir [durcissement](securite-rc13.md). Pas de contrôle serveur supplémentaire pour les actions natives.

- rc.14 : suivi des commandes et optimisation des cartes, observations radio non corrélées, données périmées. Voir [performances](performances-rc14.md).
