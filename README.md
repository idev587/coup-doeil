# Coup d'Œil ♟️

Le bilan de tes parties **chess.com**, analysées **gratuitement** par **Stockfish 19**, directement dans ton navigateur.

🔗 **Site : https://idev587.github.io/coup-doeil/**

---

## Ce que ça fait

- **Analyse automatique** : à chaque visite, tes nouvelles parties sont analysées toutes seules
- **Coups classés** : Brillant, Génial, Meilleur, Excellent, Bon, Théorie, Imprécision, Erreur, Occasion ratée, Gaffe
- **Précision en %** pour toi et ton adversaire
- **Explication simple** pour chaque coup (« ta tour en a1 peut être prise… »)
- **Meilleur coup** affiché avec une flèche
- **Courbe d'évaluation** et **rejouer la partie** coup par coup
- **Bouge les pièces toi-même** (glisser ou cliquer) : essaie d'autres coups, pour toi et pour l'adversaire, et Stockfish te dit en direct si c'est bon
- **Choisis tes pièces et ton échiquier** dans les réglages (Maestro, Staunty, Cardinal, California, Classique · Vert, Bois, Glacier, Ardoise, Nuit)
- **Gestion du temps** : temps passé sur chaque coup + conseils
- **Stats d'ouvertures** : avec quoi tu gagnes et tu perds
- **Erreurs qui reviennent** : tes fautes les plus fréquentes sur toutes tes parties
- **Changer de compte** : n'importe quel pseudo chess.com

## Comment ça marche

1. Le site lit tes parties avec l'**API publique de chess.com** (gratuite, sans clé)
2. **Stockfish 19** (version WebAssembly) analyse chaque position **dans ton navigateur**
3. Les analyses sont gardées dans ton navigateur (**IndexedDB**) : rien n'est refait deux fois

Aucun serveur, aucun compte, 100 % gratuit.

## Structure du code

```
index.html              la page
css/style.css           le design
js/app.js               le point de départ (le "main")
js/api.js               lit les parties chez chess.com
js/pgn.js               lit le PGN (coups + horloges)
js/moteur.js            parle avec Stockfish
js/analyse.js           classe les coups, précision, explications
js/file-analyse.js      file d'attente des analyses
js/explorateur.js       classe en direct les coups que tu essaies
js/version.js           numéro de version + mise à jour automatique
js/livre.js             livre d'ouvertures (coups "Théorie")
js/echiquier.js         dessine l'échiquier
js/graphiques.js        graphiques en SVG
js/vues/                les pages (accueil, partie, ouvertures, erreurs)
engine/                 Stockfish 19 (WebAssembly)
data/book.json          ~8000 positions d'ouvertures
```

## Mettre à jour le site

Changer le numéro dans `version.json` **et** dans `js/version.js` (le même).
Les onglets déjà ouverts voient la nouvelle version et se rechargent.

## Lancer en local

```
python -m http.server 8000
```

Puis ouvrir http://localhost:8000

## Crédits

- [Stockfish](https://stockfishchess.org) et [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0)
- [chess.js](https://github.com/jhlywa/chess.js) (BSD-2)
- Ouvertures : [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- Pièces : Maestro, Staunty, Cardinal par sadsnake1 et California par Jerry S. (CC BY-NC-SA 4.0), Classique par Colin M.L. Burnett (GPLv2+), via lichess
- Formule de précision inspirée de celle, publique, de lichess

Projet indépendant, non affilié à chess.com. Licence : GPL-3.0.
