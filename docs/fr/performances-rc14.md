# Performances et stabilité — rc.14

## Web

Le navigateur ne reconstruit plus les sections masquées. Les listes visibles utilisent une réconciliation par identifiant et signature : une carte inchangée conserve son élément DOM. Une carte dont l'état, les autorisations, le diagnostic ou la commande change est reconstruite ; les brouillons de position sont conservés dans la session, mais un contrôle modifié peut perdre le focus. Les contrôles sont toujours revérifiés avant envoi. Un contrôle ancien affiché ne permet pas de contourner le filtre rc.13. En cas de flux interrompu, les commandes sont bloquées et les valeurs des cartes ordinaires sont masquées. Le temps local monotone évite les effets d'une correction de l'horloge.

La page Portails distingue les observations anciennes (plus de 120 s) ou sans âge calculable des observations récentes. L'âge utilise l'uptime SSE et le dernier statut radio du registre, pas le dernier contact ni l'heure civile. À partir du débordement possible de millis() (environ 49,7 jours), l'âge est volontairement inconnu ; aucun statut n'est déclaré frais à tort. Une observation récente ne garantit jamais la sécurité du mouvement. Le seuil n'interdit pas les mouvements individuels ou les groupes déjà autorisés : il ne constitue pas un contrôle physique.

## Suivi des commandes

Les compagnons existants publient, après une première observation, une extension de télémétrie : dernier statut, dernier refus (horodatage/code) et compteurs d'échanges sans réponse ou sans confirmation. Aucun identifiant radio, secret, nouvelle commande ni sondage. Les marqueurs rc.13 sans extension sont compris, mais ne permettent pas le suivi. L'interface précédente refuse l'extension : utiliser ensemble les fichiers rc.14.

La page Commandes conserve les 32 dernières requêtes de cette session, sans stockage persistant. Avant chaque envoi individuel ou groupé, elle capture une référence du registre. Pendant 30 secondes, elle relève les nouvelles données du même équipement et de la même connexion. Un changement de compteur n'est pas nécessairement un incrément (reset/débordement). Les états HTTP accepté/non confirmé et les observations radio sont séparés. Une lecture périodique, une télécommande ou une autre commande peut produire les observations : elles ne sont PAS corrélées par identifiant de transaction. Aucune confirmation d'exécution ou de fermeture physique n'est déduite. Pas de réessai automatique, pas de nouveau déclenchement radio, aucune modification du moteur protocolaire. Un suivi clos ne signifie pas un échec radio. Les groupes restent séquentiels, interrompus à la première erreur HTTP, et ne concernent que les volets vérifiés.

## OLED

Les informations sont échantillonnées toutes les deux secondes, sans écriture I2C si elles ne changent pas. Le pilote SSD1306 est actualisé explicitement lors d'un changement ou d'un réveil PRG ; aucun rafraîchissement périodique de l'écran en veille. Le délai de veille reste de cinq minutes, Vext reste alimentée. Une actualisation du Wi-Fi, de l'API ou du registre peut réveiller l'écran. Aucun gain mesuré sur matériel à ce stade.

## Validation

Tests Node pour le format de télémétrie, les bornes, la fraîcheur, le changement de compteurs et les messages sans fausse confirmation. Les deux profils compilent avec le nouveau compagnon et l'écran. Les 28 jobs CI rc.13 ont réussi ; la liste détaillée des alertes CodeQL n'a pas été vérifiée. Le rendu navigateur, la consommation dynamique, le timing radio et les longues coupures restent à mesurer sur matériel. La rc.15 doit notamment tester la réconciliation DOM, le suivi en cas de reconnexion et les commandes de portail sur installation réelle.
