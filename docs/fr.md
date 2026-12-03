# BedJet

Climatisation de lit BedJet : chaud, froid, ventilation, programmes

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes, cherchez **BedJet** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Fermez l'appli BedJet (l'appareil n'accepte qu'une connexion Bluetooth à la fois), puis ouvrez l'onglet **Configuration** :

- **Adresse Bluetooth** de votre BedJet (ex. `AA:BB:CC:DD:EE:FF`) : l'appareil apparaît une fois renseignée ;
- **Intervalle de rafraîchissement** en secondes (une minute minimum).

## Appareils

L'appareil **BedJet** expose : marche/arrêt, mode (froid, chaud, sec), température cible (19–43 °C), ventilation (5–100 %), température de l'air et temps restant. Turbo et chaleur prolongée sont accessibles depuis les scènes et le widget.

## Scènes et tableaux de bord

- **Déclencheurs** : _Mode du BedJet changé_ (seulement pour les changements faits hors Gladys : télécommande, bouton, appli) et _BedJet injoignable_.
- **Actions** : _Régler le mode du BedJet_ (température, ventilation et durée facultatives), _Lancer une mémoire du BedJet_ (M1 à M3) et _Lire le BedJet_.
- **Widget** _BedJet_ : température de l'air et cible, mode actuel, boutons chaud / froid / turbo / arrêt.

## Limites

Le pilotage est local, en Bluetooth, sans cloud. Le conteneur Gladys doit atteindre un adaptateur Bluetooth : sans lui, l'intégration signale le BedJet injoignable. Les commandes Bluetooth suivent le protocole BedJet et restent à valider sur un vrai appareil.

## Aide

Une question, un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-bedjet/issues).
