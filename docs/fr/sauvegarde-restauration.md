# Sauvegarde et restauration locale — rc.6

La sauvegarde de la configuration de la passerelle permet de préparer le remplacement d'une carte. Ce n'est pas une copie de la mémoire flash ni une garantie de restauration radio. Ne jamais envoyer de clé IO, fichier de secrets ou archive sur GitHub, dans un chat ou dans l'interface web de la carte.

## Ce qui est sauvegardé

L'outil local `scripts/io_backup.py` archive obligatoirement `io-homecontrol.yaml` et `secrets.yaml`, et les fichiers supplémentaires explicitement sélectionnés. Les fichiers sont copiés à l'identique, pas interprétés. Ajouter tous les fichiers inclus et personnalisations nécessaires : module web YAML/JS, packages, en-têtes, etc. Les noms doivent être simples (ASCII, lettres/chiffres/tirets/points/soulignés), chemins relatifs, sans liens symboliques. Limites : 128 fichiers et 16 Mio de contenu. Il ne résout pas automatiquement les dépendances, ni les fichiers externes ou URL ; sauvegarder séparément le code épinglé, la version ESPHome, les dépendances et la configuration Home Assistant. Conserver un inventaire et, si utilisé, les compteurs 1W.

Format versionné `.hioc` : chiffrement authentifié AES-256-GCM via la bibliothèque cryptography, clé dérivée d'une phrase secrète avec scrypt (N=2^17, r=8, p=1), sel aléatoire 16 octets, nonce aléatoire 12 octets, métadonnées et noms chiffrés. L'en-tête est authentifié. Aucun stockage du mot de passe et aucun envoi réseau par l'outil. Un mot de passe perdu ne peut pas être récupéré. Choisir une longue phrase aléatoire (minimum technique 16 caractères). Les fichiers source et restaurés restent en clair : stockage et poste de confiance nécessaires. L'outil ne prétend pas effacer les secrets de la RAM. Conserver deux copies d'archive hors ligne et la phrase séparément.

## Créer et vérifier

Sur un ordinateur de confiance, avec Python 3.10+ et la dépendance indiquée dans `scripts/requirements-io-backup.txt`, installer dans un environnement virtuel. Une fois la dépendance installée, aucune connexion Internet n'est nécessaire pour l'outil. Exemple Linux, depuis un clone du dépôt :

```sh
python3 -m venv .venv-backup
. .venv-backup/bin/activate
python -m pip install -r scripts/requirements-io-backup.txt
python scripts/io_backup.py create /chemin/prive/esphome /chemin/prive/passerelle.hioc --file io-web-dashboard.yaml --file io-web-dashboard.mjs
python scripts/io_backup.py verify /chemin/prive/passerelle.hioc
```

Omettre les options --file si le profil n'utilise pas ces fichiers ; répéter --file pour chaque dépendance locale. Vérifier que les fichiers réellement utilisés sont tous présents dans la sélection avant création. Copier au préalable le dossier ESPHome depuis Home Assistant OS par un moyen local autorisé, dans un espace protégé. Ne pas modifier les fichiers pendant la sauvegarde. Sur Windows, activer le venv avec sa commande habituelle et vérifier les ACL. Saisir la phrase secrète au prompt masqué, jamais en argument, variable d'environnement, journal ou champ web. L'outil refuse l'écrasement d'une archive existante ; utiliser un nouveau nom daté.

## Restaurer et valider sur une carte neuve

```sh
python scripts/io_backup.py restore /chemin/prive/passerelle.hioc /chemin/prive/restauration-io
```

Le dossier de destination doit être absent et son parent privé doit exister. Une mauvaise phrase secrète ou une archive modifiée est refusée avant la création du dossier. Les chemins sont contrôlés, les fichiers existants ne sont pas écrasés et les nouveaux fichiers sont créés en mode 0600 sous POSIX. Sur Windows, contrôler les ACL ; utiliser un stockage protégé.

1. Comparer les fichiers restaurés à l'inventaire et au YAML attendu, vérifier les secrets localement avec check_io_secrets.py.
2. Restaurer les dépendances et versions épinglées ; valider et compiler avec ESPHome. Pour la compilation sans Internet, conserver aussi le code et les dépendances de compilation nécessaires (l'archive ne les télécharge ni ne les inclut automatiquement).
3. Éteindre l'ancienne passerelle et TaHoma avant d'activer une nouvelle carte portant la même identité radio. Ne jamais avoir deux cartes actives avec la même identité.
4. Si des identités 1W sont utilisées, le compteur persistant en flash n'est pas dans cette sauvegarde. Noter les derniers compteurs de chaque identité avant panne et suivre la [procédure amont](../configuration/actions.md#oneway_set_sequence) de restauration. Ne pas deviner ou diminuer le compteur et ne pas le faire déborder. Consulter le guide amont avant toute réinscription.
5. Tester chaque appareil, les télécommandes, les retours d'état, les automatismes HA et le fonctionnement sans Internet. Restaurer également HA si nécessaire. Conserver la box d'origine hors tension comme retour arrière tant que la procédure réelle n'a pas été validée.

## Validation

Tests de chiffrement/déchiffrement, refus d'une archive modifiée ou d'une mauvaise phrase, absence de contenu clair dans l'archive, absence d'écrasement, permissions POSIX, chemins interdits et doublons. Ces tests sont réalisés sur fichiers fictifs. Ils ne constituent pas un audit de sécurité ni un test physique de remplacement d'une carte. Pas de sauvegarde automatique des états flash, de Home Assistant, des compteurs 1W ou des dépendances de compilation. Aucun transfert de clé vers le serveur web.

Pour les profils rc.11 utilisant OLED, inclure également `--file io-oled-heltec-v3.yaml --file hioc-oled-render.h` dans la sauvegarde, en plus des autres fichiers réellement utilisés.
