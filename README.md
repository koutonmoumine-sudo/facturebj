# FactureBJ

Application web de facturation pour les clients après confirmation d’un paiement.

## Fonctionnalités

- Création et liste des clients
- Simulation d’un paiement réussi
- Génération automatique d’une facture numérotée
- Consultation des factures
- Téléchargement d’une facture HTML imprimable
- Stockage local des données dans un fichier JSON

Les paiements sont simulés : aucun service de paiement réel n’est connecté.

## Démarrage

Prérequis : Node.js 20 ou supérieur. Aucun paquet externe n’est requis.

```bash
npm start
```

Ouvrez ensuite [http://127.0.0.1:3000](http://127.0.0.1:3000).

Le serveur utilise `127.0.0.1:3000` par défaut. Les variables `HOST`, `PORT` et `DATA_FILE` permettent de configurer l’hôte, le port et le fichier de données.

## Tests

```bash
npm test
```

Les tests couvrent la persistance, la numérotation des factures, la validation des entrées, l’échappement HTML et le parcours HTTP complet.

## Utilisation

1. Ajoutez un client avec son nom et son adresse e-mail.
2. Sélectionnez ce client dans le formulaire de paiement.
3. Saisissez un montant et une devise.
4. Cliquez sur **Payer et générer la facture**.
5. Téléchargez la facture HTML et utilisez l’impression du navigateur pour l’enregistrer en PDF.

## Données

Les clients, paiements et factures sont enregistrés dans `data/facturebj.json`. Ce fichier est ignoré par Git et créé automatiquement au premier lancement.

## Déploiement

GitHub héberge le code source. L’exécution de l’API nécessite un hébergement Node.js 20 ou supérieur avec la commande `npm start` ; GitHub Pages seul ne suffit pas pour cette application.

Pour une utilisation en production, remplacez la route de paiement simulé par une intégration vérifiée d’un fournisseur comme Stripe ou PayPal, puis ajoutez l’authentification et une base de données adaptée.
