# Khout Blouse — publication sur Netlify

Boutique de vêtements médicaux pour femmes et hommes. Le design initial, le logo, les photos, la palette et les comparaisons devant/dos et avant/après sont conservés. L'interface est en HTML, CSS et JavaScript natif. Le backend utilise aussi JavaScript, via Netlify Functions et Netlify Blobs.

## 1. Ouvrir la boutique

- Ouvrir `index.html` depuis le dossier (ou le fichier autonome `khoutblouse-preview.html`) pour consulter l'apparence. Le fichier autonome ne peut pas envoyer de commande. En ouvrant un fichier directement dans le navigateur, le bouton « Ouvrir la démo » donne accès à l’administration locale. La boutique publiée utilise les identifiants configurés dans Netlify.
- Pour publier et partager les articles et commandes entre appareils, utiliser **le dossier complet** extrait du ZIP, pas le fichier autonome. Une publication statique seule ne suffit pas.
- Pour développer en local : Node.js 22+, `npm install`, puis `npx netlify dev` avec un projet Netlify configuré. `npm test` vérifie le serveur avec un stockage et un transport substitués (aucun WhatsApp réel). `npm run build` crée le dossier `dist`.

## 2. Publication sur Netlify

1. Extraire le ZIP. Dans GitHub, créer un dépôt (privé conseillé) et y envoyer le **contenu du dossier khoutblouse**, avec `netlify.toml`, `package.json`, `build.mjs`, `server/`, `netlify/`, `assets/` et `index.html`.
2. Sur https://app.netlify.com/, sélectionner « Add new project » / « Import an existing project », puis connecter le dépôt GitHub. Le répertoire de base est la racine du dépôt (ou `khoutblouse` si le dossier est imbriqué). Le fichier `netlify.toml` prévoit `npm run build`, publication `dist`, fonctions dans `netlify/functions`. Ne pas utiliser le glisser-déposer du seul HTML.
3. Dans les paramètres Netlify, ajouter les variables d'environnement ci-dessous dans « Environment variables », avec accès aux Functions en production. Ne pas mettre de vrais secrets dans GitHub, le HTML, les JS publics ou un message de chat. Relancer le déploiement après configuration.

| Variable | Valeur |
|---|---|
| ADMIN_USERNAME | Identifiant choisi, par exemple admin |
| ADMIN_PASSWORD | Mot de passe inédit, fort, au moins 12 caractères |
| ADMIN_SESSION_SECRET | Secret aléatoire, au moins 32 caractères (ex. créer avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`) |
| WA_ACCESS_TOKEN | Jeton serveur Meta autorisé à envoyer des messages |
| WA_PHONE_NUMBER_ID | ID du numéro **émetteur** de Meta (pas son numéro de téléphone) |
| WA_GRAPH_VERSION | Version affichée dans l'exemple API du tableau Meta, format vNN.0 |
| WA_TEMPLATE_NAME | khout_nouvelle_commande |
| WA_TEMPLATE_LANGUAGE | fr (doit correspondre à la langue approuvée) |
| WA_RECIPIENT | 212717474370 (réception sur 0717474370, Maroc) |

## 3. Activer WhatsApp Business Platform (Meta Cloud API)

Lien officiel : https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/

1. Connecte-toi sur https://developers.facebook.com/apps/ et crée une application associée à ton portefeuille professionnel Meta. Sélectionne la configuration/usage WhatsApp et ajoute le produit WhatsApp si nécessaire. Les intitulés peuvent varier.
2. Dans WhatsApp > API Setup, relève l'ID de numéro de téléphone et la version de Graph API. Le numéro d'envoi doit être un numéro enregistré avec la plateforme (le numéro de développement Meta peut servir aux vérifications initiales autorisées). Prévois idéalement un **numéro émetteur distinct** du 0717474370, lequel recevra les notifications admin. Ajoute et vérifie ton numéro de réception comme destinataire autorisé dans le mode de développement. Pour le numéro de production, suis les étapes Meta de vérification, enregistrement, paiement et conformité qui s'affichent. Assure-toi que le destinataire a consenti à recevoir les messages.
3. Pour la production, crée un jeton d'accès de serveur avec les autorisations requises, notamment `whatsapp_business_messaging` et l'accès au compte/numéro émetteur. Le jeton temporaire de démarrage expire ; ne pas le considérer comme une solution de production. Conserve le jeton seulement dans Netlify.
4. Dans WhatsApp Manager > Message templates, créer un modèle **Utility** (notification de commande), langue française, nom `khout_nouvelle_commande`, paramètres **positionnels**. Texte proposé :

```
Nouvelle demande de commande Khout Blouse.
Référence : {{1}}
Client : {{2}}
Téléphone : {{3}}
Livraison : {{4}}
Articles : {{5}}
Total des articles : {{6}} DH
Merci de contacter le client pour confirmer la disponibilité et la livraison.
```

Exemples à saisir pour les six paramètres : KB-EXEMPLE, Client exemple, 0612345678, Marrakech - Quartier exemple, Pyjama de Bloc / M × 1 (199 DH), 199. Utilise les exemples non personnels pour la demande d'approbation. Meta décide de la catégorie et de l'approbation. Attends l'approbation avant de mettre le service en ligne. Les valeurs envoyées par le serveur doivent correspondre exactement au modèle approuvé et à sa langue.
5. Ajoute les variables Netlify et redéploie. Vérifie l'accès admin, puis effectue une commande de vérification autorisée depuis la boutique publiée et vérifie la réception réelle sur le téléphone. L'acceptation d'une requête Meta n'est pas une preuve de livraison. Meta et Netlify appliquent leurs propres conditions, tarifs et limites.

## 4. Fonctionnement en ligne

Le client remplit son formulaire et clique une seule fois sur « Confirmer la commande ». Aucun WhatsApp ne s'ouvre chez lui. Le serveur valide le panier et les prix à partir du catalogue, enregistre la demande dans le stockage privé Netlify Blobs, puis appelle l'API WhatsApp avec le modèle approuvé. La page confirme la réception de la demande, pas la disponibilité ou le paiement. Tu contactes le client pour confirmer en utilisant son numéro.

Si la configuration de service manque, le client reçoit une erreur claire, son panier est conservé. Si la demande est enregistrée mais la notification échoue, elle reste accessible dans Administration > Commandes. « Transmis à Meta » signifie accepté par l'API, pas forcément livré. « Échec de notification » permet une relance manuelle. « Envoi incertain » nécessite une vérification sur le téléphone avant toute autre démarche, pour éviter les doublons. Il n'y a pas de suivi de livraison par webhook ni de paiement en ligne dans cette version. Les messages longs sont résumés dans WhatsApp ; les détails complets sont disponibles dans l'admin.

L'admin utilise une session serveur protégée (cookie HttpOnly, expiration 8 h). Les articles, images et commandes sont partagés via Netlify Blobs et non le stockage local d'un seul appareil. Chaque visiteur voit les nouveaux articles publiés au chargement ; les brouillons restent hors du catalogue public. Le dashboard présente le nombre d'articles, les demandes reçues, le total non encaissé, et un graphique sur les sept derniers jours. Le catalogue initial comprend neuf modèles ; seules les données publiées sont visibles aux clients. Les photos des articles peuvent être téléchargées en PNG/JPG/WebP, 3 Mo par photo. Les modifications de l'aperçu hors ligne ne sont pas transférées automatiquement au serveur.

**Avant ouverture au public :** vérifier les prix, le stock, les tailles, la conformité des photos aux produits réels, les informations de livraison et de retour, ajouter une information de confidentialité conforme aux pratiques réelles (collecte des coordonnées pour la livraison, transfert à Meta et stockage Netlify, durée de conservation, contact pour les droits), et valider un vrai envoi. Le prototype a été vérifié localement sans compte Meta ni déploiement réel.

## 5. Personnaliser le design et les coordonnées

- `assets/js/config.js` centralise les informations publiques (téléphone affiché, e-mail, Marrakech, GitHub, livraison, retours). Pour changer le vrai destinataire des commandes, modifier **aussi** `WA_RECIPIENT` dans Netlify.
- Le footer est dans `index.html`, section FOOTER. Les couleurs et animations sont dans `assets/css/styles.css`, `collection.css` et `admin.css`.
- `assets/js/catalogue.js` : neuf modèles de départ ; les modifications en ligne sont faites depuis l'admin.
- `assets/js/hero.js` : carousel accueil, toutes les 4,5 secondes, avec flèches, points, pause et reprise. Les articles best-sellers sont affichés en premier.
- `assets/js/collection.js` : collection flottante, automatique toutes les 6 secondes ; une interaction d'achat laisse 12 secondes d'inactivité puis reprend. Pause manuelle et préférence de mouvement réduit respectées.
- `assets/js/app.js` : affichage, panier, navigation, formulaire et catalogue ; `storage.js` : client API ; `admin.js` : espace admin.
- `server/shop.mjs` : authentification, catalogue, commandes, images, notification Meta ; `netlify/functions/shop.mjs` : liaison Netlify Blobs.
