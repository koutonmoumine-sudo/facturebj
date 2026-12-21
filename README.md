# FactureBJ

Application web autonome de facturation pour les clients après confirmation d’un paiement simulé.

## Fichier unique

Ouvrez `index.html` dans un navigateur moderne. Le fichier contient toute l’interface, la logique de facturation, les styles et les scripts. Aucune installation, aucun serveur et aucune dépendance externe ne sont nécessaires.

## Fonctionnalités

- Création et liste des clients
- Simulation d’un paiement réussi
- Génération automatique d’une facture numérotée
- Consultation des factures
- Téléchargement d’une facture HTML
- Impression directe d’une facture
- Sauvegarde locale des données dans le navigateur

## Utilisation

1. Ouvrez `index.html` dans votre navigateur.
2. Ajoutez un client avec son nom et son adresse e-mail.
3. Sélectionnez ce client dans le formulaire de paiement.
4. Saisissez un montant et une devise.
5. Cliquez sur **Payer et générer la facture**.
6. Téléchargez la facture HTML ou cliquez sur **Imprimer**.

## Données

Les clients, paiements et factures sont enregistrés dans le `localStorage` du navigateur, sous la clé `facturebj-data-v1`. Effacer les données du site dans le navigateur supprime également ces informations.

Les paiements sont simulés : aucun service de paiement réel n’est connecté. Pour une utilisation en production, ajoutez une intégration vérifiée d’un fournisseur de paiement, une authentification et une base de données adaptée.
