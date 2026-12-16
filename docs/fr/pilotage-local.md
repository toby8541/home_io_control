# Pilotage local avancé — rc.9

La passerelle utilise le serveur web ESPHome local en mode quotidien. Elle ne dépend pas d'une instance Home Assistant en fonctionnement pour envoyer les commandes HTTP aux entités configurées. Aucun appel radio direct supplémentaire ni changement du moteur. Les automatisations hébergées par HA ne fonctionnent pas si HA est arrêté.

## Commandes individuelles

- Volets et stores : ouverture, fermeture et arrêt. Le curseur n'est disponible que lorsque le serveur publie explicitement un champ position numérique valide. La valeur générique value n'indique pas une capacité de position intermédiaire. 0 % = fermé, 100 % = ouvert selon la convention ESPHome. Le curseur prépare une cible et seul Appliquer envoie une commande, après confirmation. La position publiée peut être estimée ou optimiste ; vérifier le retour réel.
- Éclairages et interrupteurs : Allumer / Éteindre (pas toggle). Le propriétaire doit autoriser individuellement une charge ordinaire pour la session. Ne jamais autoriser un interrupteur technique, une protection, une fonction d'appairage ou une charge dangereuse. Les autorisations sont perdues à la reconnexion. L'interface ne sait pas certifier la nature d'un interrupteur. Aucun contrôle de variation lumineuse ajouté.
- Autres domaines : consultation uniquement. Ne pas exposer l'interface HTTP à Internet. Les restrictions UI ne sont pas un contrôle d'accès serveur.

## Groupe temporaire

**rc.10 :** seuls les volets roulants sous-type 0 dont le compagnon généré est unique, cohérent et vu par la radio peuvent être sélectionnés. Voir [portails et accès](portails.md). Les types non vérifiés sont refusés ; la classification YAML doit correspondre au matériel réel.

Sélectionner individuellement les volets dont le mouvement collectif est sûr, après vérification sur place. Ne pas sélectionner portail, garage ou fenêtre. Confirmer la liste entière avant envoi ; les appareils sélectionnés restent dans le groupe même si la recherche les masque. Maximum 12 appareils par série. La série envoie les requêtes une par une, espacées de 1,5 s après réponse, s'arrête au premier échec HTTP et ne réessaie pas automatiquement. Ce délai n'est pas une garantie de fin de transaction radio. Il n'y a pas de groupe persistant, de diffusion radio groupée ni de scénario autonome.

Interrompre la série empêche les envois suivants, sans annuler une requête déjà envoyée ni arrêter un moteur qui bouge. Utiliser son bouton Arrêter ou la commande physique si nécessaire. Une déconnexion annule la suite de la série ; aucun redémarrage automatique. Les sélections sont effacées à la reconnexion. Ne jamais utiliser un groupe pour un mouvement non surveillé avant validation physique.

## Contrats de l'API

ESPHome 2026.11.3 : POST /cover/<nom>/set?position=0.45, POST /light/<nom>/turn_on ou turn_off, POST /switch/<nom>/turn_on ou turn_off ; le nom et éventuel espace appareil sont encodés. Les contrôles existants open/close/stop sont conservés. Une réponse HTTP 200 signifie que la requête est acceptée par le serveur, pas que le moteur a effectué son mouvement. Les états viennent du flux SSE ; aucune réussite physique simulée.

## Validation

Tests Node pour les bornes, capacité explicite de position, autorisation locale, chemins et sélection groupée ; la fixture CI compile un volet, une lumière et un interrupteur fictifs. Essais de navigateur et matériel encore requis : curseur avec rafraîchissement SSE, commandes 0/50/100 %, charge on/off, interruption et déconnexion au milieu d'une série, réaction des protections, fonctionnement sans HA et sans Internet. Commencer avec un seul volet, puis deux, et mesurer la stabilité avant d'élargir le groupe.

## rc.13

Autorisation YAML explicite web_group_verified pour chaque volet admissible, web_load_verified pour chaque charge IO ordinaire, en plus du contrôle de session et du compagnon v2. Les équipements inconnus ne reçoivent plus de commande de mouvement dans le tableau de bord, sauf arrêt individuel. Voir [sécurité rc.13](securite-rc13.md). Les API natives ne sont pas restreintes par cette interface.

## rc.14

Journal de session borné à 32 requêtes. Les observations postérieures ne confirment pas individuellement l'exécution radio. Voir [suivi des commandes](performances-rc14.md).
