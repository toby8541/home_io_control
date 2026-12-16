# Simulateur et tests navigateur — rc.15

Le serveur de test Node sert le vrai module web embarqué à un navigateur et reproduit le transport HTTP et Server-Sent Events ESPHome avec des données synthétiques. Il écoute exclusivement 127.0.0.1, sans proxy, accès radio, identifiant réel, fichier de secrets ni accès à HA. Une requête POST ne déclenche aucun mouvement, même fictif : les observations sont injectées explicitement dans les tests. Les navigateurs CI bloquent les requêtes vers toute autre origine. La simulation ne teste ni Digest sur le vrai ESP32, ni le protocole IO, ni la performance embarquée.

## Essayer localement

Depuis le dépôt avec Node.js 22 :

```sh
node tests/browser/mock-esphome.mjs
```

Ouvrir http://127.0.0.1:8765 sur le même ordinateur. Bandeau de simulation affiché ; Ctrl+C pour arrêter. Ne pas exposer le port sur le réseau. Aucune dépendance npm requise pour le simulateur.

Pour les tests automatisés :

```sh
cd tests/browser
npm install --ignore-scripts --no-package-lock
npx playwright install chromium firefox
node --test dashboard-browser.test.mjs
```

Par défaut Chromium ; définir HIOC_BROWSER=firefox pour Firefox (PowerShell : $env:HIOC_BROWSER="firefox"). Sous Linux installer les dépendances système Playwright si nécessaire. Le téléchargement des navigateurs nécessite Internet ; les tests n'utilisent ensuite que le serveur local. Playwright est épinglé à 1.66.0. Le fichier de verrouillage npm n'est pas fourni, les dépendances directes sont épinglées ; ne pas utiliser l'environnement de simulation comme firmware de production.

La CI exécute les tests indépendamment sur Chromium et Firefox : séparation des accès, éligibilité YAML, refus HTTP, retrait d'éligibilité pendant série, suivi non corrélé, déconnexion/reconnexion, conservation DOM, charge ordinaire, commande individuelle de portail, rendu mobile, données non exécutables et 40 capteurs supplémentaires. Les tests échouent sur une exception JavaScript ou requête externe inattendue. Aucun test de performance physique ni couverture Safari. Voir [validation matérielle](validation-materielle.md).
