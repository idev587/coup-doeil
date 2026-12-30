# Coup d'Œil ♟️

Le bilan de tes parties **chess.com**, analysées **gratuitement** par **Stockfish 19**, directement dans ton navigateur.

🔗 **Site : https://idev587.github.io/coup-doeil/**

---

## Ce que ça fait

- **Analyse automatique** : à chaque visite, tes nouvelles parties sont analysées toutes seules
- **Tes stats par cadence** : précision moyenne, victoires, gaffes et erreurs par partie, qui suivent le filtre (Rapide, Blitz…) et le choix « 10, 20, 50, 100 dernières parties ou toutes »; un lien charge tout ton historique chess.com
- **Catalogue d'ouvertures** : 8 ouvertures (avec les Blancs : italienne et sicilienne Alapin si tu joues 1.e4, Londres et gambit dame si tu joues 1.d4; avec les Noirs : française, Caro-Kann, 1...e5, gambit dame refusé), avec **toutes les variantes nommées** (≈ 2122, base lichess CC0, prolongées par la ligne du catalogue ou par Stockfish), recherche, et un **entraînement variante par variante** (3 fois sans faute = maîtrisée)
- **Comprendre** (théorie pratique de chaque ouverture) : la base à retenir, quoi faire si l'adversaire commence autrement, le plan du milieu de partie, comment l'adapter à ton style (roquer d'un côté, pousser les pions de l'autre), les erreurs adverses à punir et les pièges à éviter, chaque ligne à voir sur l'échiquier ou à pratiquer (lignes vérifiées avec Stockfish)
- **Explication de chaque coup** : dans Comprendre et Variantes, une bulle (sous l'échiquier sur téléphone, en haut du panneau sur ordinateur) explique chaque coup joué : ≈ 600 explications écrites à la main pour les coups clés, et une explication automatique pour les autres (développement, centre, prise, échec, roque, pièce attaquée)
- **Mode libre** dans les fiches d'ouvertures (et à l'entraînement) : joue un autre coup que la variante, pour les deux camps ; Stockfish classe chaque coup, la flèche jaune montre le meilleur coup (bouton « Jouer X » ou Espace), « Annuler » revient en arrière et « Variante » ramène à la variante. Barre d'évaluation à côté de l'échiquier.
- **Coach comme chess.com** : phrases précises (« Ce coup laisse ton cavalier sans défense », « Ce coup termine l'échange », pièce gratuite, fourchette, mat raté…), régénérées aussi pour les parties déjà analysées ; figurines dans les coups ; liste des coups avec icônes et couleurs ; graphique en bas
- **Voix du coach** (gratuite) : le coach lit ses explications avec la voix française du navigateur (Web Speech API), bouton haut-parleur sous le hibou, choix de la voix dans les Réglages
- **Pièces Tatiana** par défaut (aussi Gioco)
- **Pièces capturées** avec l'avantage de matériel (« +1 », « +5 ») au-dessus et en dessous de l'échiquier (fiches d'ouvertures et parties)
- **Fin de variante** : la flèche jaune montre le meilleur coup suivant de Stockfish, et « Jouer X » (ou Espace) continue la partie en mode libre
- **Guide des Noirs** : quoi jouer contre chaque ouverture des Blancs (1.e4, 1.d4, Londres, Colle, 1.c4, 1.Nf3, 1.f4, 1.b3, 1.g3)
- **Mes ouvertures** : par ouverture puis par variante, ton score, la **théorie suivie** (où tu en es sorti et le coup théorique) et ta précision sur tes 10 premiers coups; clic sur une variante = tes parties
- **Tout analyser** : un bouton sur l'accueil met toutes tes parties chargées dans la file d'analyse (avec la progression et un bouton Arrêter)
- **Coups classés** avec les mêmes noms que chess.com : Brillant, Excellent, Meilleur, Très bien, Bon, Théorique, Imprécision, Erreur, Occasion ratée, Gaffe
- **Un coach hibou** qui explique chaque coup dans une bulle, avec les boutons **Meilleur coup** et **Réessayer** (trouve toi-même un meilleur coup)
- **Mode variante** : bouge les pièces toi-même. La flèche bleue-verte montre ce que tu aurais dû jouer, la **flèche jaune** montre le prochain meilleur coup (pour l'adversaire, puis pour toi…), avec un bouton pour le jouer (ou la touche Espace)
- **Boutons qui ne bougent jamais** : Meilleur coup, Réessayer, Jouer et Suivant sont toujours au même endroit, en bas du panneau
- **Sons** des coups (pièce posée, prise, échec, roque, mat) fabriqués par le navigateur, et petites animations (pièce mangée, éclat sur les coups brillants)
- **Précision en %** pour toi et ton adversaire, calibrée sur 115 vraies parties chess.com (environ 4-5 points d'écart en moyenne avec la précision officielle de chess.com). Si tu as fait le bilan sur chess.com, sa précision est affichée à côté.
- **Explication simple** pour chaque coup (« ta tour en a1 peut être prise… »)
- **Meilleur coup** affiché avec une flèche, avec **pourquoi** il est meilleur (fourchette, pièce à l'abri, matériel gagné, mat…) et la suite prévue par Stockfish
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
js/hibou.js             le coach (dessin du hibou et ses humeurs)
js/sons.js              les sons des coups (Web Audio)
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
- Pièces : Tatiana, Gioco, Maestro, Staunty, Cardinal par sadsnake1 et California par Jerry S. (CC BY-NC-SA 4.0), Classique par Colin M.L. Burnett (GPLv2+), via lichess
- Chances de gain : formule publique de lichess. Précision : formule maison calibrée sur des parties chess.com publiques

Projet indépendant, non affilié à chess.com. Licence : GPL-3.0.
