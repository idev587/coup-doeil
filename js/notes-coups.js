// =============================================================
//  notes-coups.js
//  Les explications écrites à la main, coup par coup.
//  Pour chaque ouverture : des lignes de coups, et pour chaque
//  coup [coup, explication] (null = l'explication automatique).
//  « Tu » = la couleur de la fiche (Noirs pour la Caro-Kann…).
//  Le premier texte écrit pour une position est celui qu'on garde.
// =============================================================

export const NOTES_COUPS = {};

function ajouter(ouverture, ligne) {
    if (!NOTES_COUPS[ouverture]) {
        NOTES_COUPS[ouverture] = {};
    }
    const coups = [];
    for (let i = 0; i < ligne.length; i++) {
        coups.push(ligne[i][0]);
        const note = ligne[i][1];
        const cle = coups.join(' ');
        if (note && !NOTES_COUPS[ouverture][cle]) {
            NOTES_COUPS[ouverture][cle] = note;
        }
    }
}


// =============================================================
//  CARO-KANN (tu as les Noirs)
// =============================================================

// La ligne de base (variante classique)
ajouter('caro-kann', [
    ['e4', "L'adversaire prend le centre avec son pion e. Ça libère aussi sa dame et son fou f1."],
    ['c6', "Le coup de la Caro-Kann. Le pion c6 va soutenir ...d5 au prochain coup, et il ne bouche pas ton fou c8 (contrairement à ...e6 dans la française)."],
    ['d4', "Il prend tout le centre avec deux pions : d4 et e4."],
    ['d5', "Tu attaques le pion e4 tout de suite. Si les Blancs prennent en d5, tu reprends avec le pion c6 et tu gardes un pion au centre."],
    ['Nc3', "La variante classique : son cavalier se développe et défend e4."],
    ['dxe4', "Tu prends en e4. Le centre s'ouvre, et la diagonale de ton fou c8 aussi."],
    ['Nxe4', "Il reprend. Son cavalier est beau au centre, mais tu vas le chasser en développant ton fou."],
    ['Bf5', "LA règle de la Caro-Kann ! Ton fou sort AVANT ...e6, et en plus il attaque le cavalier e4 : tu gagnes du temps."],
    ['Ng3', "Le cavalier recule et attaque ton fou f5 : il doit bouger."],
    ['Bg6', "Ton fou recule mais reste sur la bonne diagonale. Il surveille e4 et, plus tard, le roque blanc."],
    ['Nf3', "Développement normal. Il vise la case e5 (Ne5 attaquerait ton fou g6)."],
    ['Nd7', "Ce cavalier contrôle e5 (pas de Ne5 tranquille) et laisse la case f6 à l'autre cavalier."],
    ['Bd3', "Il propose d'échanger les fous des cases blanches."],
    ['Bxd3', "Tu échanges. Ton fou a fait son travail : sorti avant ...e6, puis échangé. Plus de « mauvais fou » pour toi."],
    ['Qxd3', "Sa dame reprend et se développe en même temps."],
    ['e6', "Maintenant seulement, ...e6 : ton fou est déjà sorti. Ce coup ouvre la route au fou f8."],
    ['O-O', "Il roque côté roi. Son roi est de ce côté : tes pions de l'aile roi ne bougent pas, ton attaque viendra de l'aile dame."],
    ['Ngf6', "Ta « maison » est prête : pions c6 et e6, cavaliers d7 et f6. Ensuite : fou en e7 ou d6, roque, puis ...c5 ou ...Qc7."]
]);

// La variante classique avec h4-h5
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['Nc3', null], ['dxe4', null], ['Nxe4', null], ['Bf5', null], ['Ng3', null], ['Bg6', null],
    ['h4', "Il menace h5 pour chasser ton fou de g6, et même l'enfermer."],
    ['h6', "Tu prépares une case de retraite en h7 pour ton fou. Ne laisse jamais le pion h piéger ton fou."],
    ['Nf3', "Développement."],
    ['Nd7', "Ce cavalier contrôle e5 pour empêcher Ne5."],
    ['h5', "Le pion chasse ton fou de g6."],
    ['Bh7', "Ton fou recule en h7, toujours sur la bonne diagonale."],
    ['Bd3', "Il propose l'échange des fous."],
    ['Bxd3', "Tu échanges : plus de souci pour ton fou."],
    ['Qxd3', "Sa dame reprend."],
    ['e6', "Maintenant ...e6, puis ...Ngf6 et ...Qc7. Ici, les Blancs roquent souvent côté dame : choisis ton roque selon le sien."]
]);

// La variante d'avance
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null],
    ['e5', "La variante d'avance : il gagne de l'espace et enlève la case f6 à ton cavalier. Sa chaîne de pions d4-e5 pointe vers ton aile roi."],
    ['Bf5', "Ton fou sort AVANT ...e6, sinon il serait enfermé derrière tes pions."],
    ['Nf3', "Développement calme (la variante « courte »)."],
    ['e6', "Ton fou est dehors, donc ...e6 est parfait : il ferme ta maison et ouvre le fou f8."],
    ['Be2', "Il prépare le roque."],
    ['c5', "La cassure ! Tu attaques d4, la base de sa chaîne de pions. Retiens : on attaque une chaîne par sa base."],
    ['Be3', "Il défend d4 avec son fou."],
    ['cxd4', "Tu échanges pour ouvrir la colonne c à ta tour."],
    ['Nxd4', "Il reprend avec le cavalier, bien placé au centre."],
    ['Ne7', "Ton cavalier sort par e7 (la case f6 est contrôlée par le pion e5). Il ira en c6 ou g6."]
]);

// L'avance avec 4.Bd3 (punir)
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['e5', null], ['Bf5', null],
    ['Bd3', "Il propose d'échanger les fous. Mauvaise idée pour lui : c'est ton fou qui risquait d'être gênant, pas le sien."],
    ['Bxd3', "Tu prends ! Sans ce fou, les Blancs ont du mal à contrôler les cases blanches."],
    ['Qxd3', "Sa dame reprend."],
    ['e6', "Ta maison est parfaite : pions c6-d5-e6 et plus de mauvais fou. Ensuite : ...c5, ...Nc6, ...Qb6 contre d4."]
]);

// L'avance avec 4.g4 (punir)
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['e5', null], ['Bf5', null],
    ['g4', "Il chasse ton fou avec un pion. C'est agressif, mais ça affaiblit son propre roi."],
    ['Be4', "Ton fou reste actif au centre. S'il est chassé, il ira en g6."],
    ['f3', "Il chasse encore ton fou, mais ses pions avancés (f3, g4) laissent des trous devant son roi."],
    ['Bg6', "Ton fou recule en g6, bien à l'abri."],
    ['h4', "Il menace h5 pour piéger ton fou."],
    ['h5', "Le bon coup ! Tu bloques son pion h et tu attaques g4. Ses pions de l'aile roi deviennent des cibles."]
]);

// La variante d'échange
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null],
    ['exd5', "La variante d'échange : il échange les pions du centre."],
    ['cxd5', "Tu reprends avec le pion c : tu gardes un pion en d5, et la colonne c s'ouvre pour ta tour."],
    ['Bd3', "Son fou vise h7 et contrôle f5, pour empêcher ton fou d'y aller."],
    ['Nc6', "Développement : le cavalier surveille d4 et e5."],
    ['c3', "Il soutient d4 : structure très solide."],
    ['Nf6', "Développement."],
    ['Bf4', "Son fou sort avant e3."],
    ['Bg4', "Ton fou sort quand même (en g4, puisque f5 est surveillé), et il attaque sa dame en d1 !"],
    ['Qb3', "Sa dame se sauve et attaque b7 (ton fou n'est plus là pour le défendre)."],
    ['Qd7', "Tu défends b7 avec la dame. Position égale et solide."]
]);

// L'attaque Panov
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['exd5', null], ['cxd5', null],
    ['c4', "L'attaque Panov : il attaque d5. Il va souvent se retrouver avec un pion isolé en d4."],
    ['Nf6', "Tu défends d5 en développant."],
    ['Nc3', "Il attaque d5 encore une fois."],
    ['e6', "Tu soutiens d5. Ici ...e6 est normal : ton fou c8 sortira plus tard (en b7 ou d7)."],
    ['Nf3', "Développement."],
    ['Be7', "Tu prépares le roque. Plan : bloquer son pion d4 avec un cavalier en d5."]
]);

// Les deux cavaliers
ajouter('caro-kann', [
    ['e4', null], ['c6', null],
    ['Nc3', "Il défend e4 avant de jouer d4."],
    ['d5', "Tu attaques e4 quand même."],
    ['Nf3', "La variante des deux cavaliers : il garde son pion d pour plus tard."],
    ['Bg4', "Ton fou sort tout de suite et cloue le cavalier f3 sur sa dame."],
    ['h3', "Il demande à ton fou de choisir."],
    ['Bxf3', "Tu échanges ton fou contre son cavalier : ton pion d5 reste bien défendu."],
    ['Qxf3', "Sa dame reprend."],
    ['e6', "Maintenant ...e6 : ton fou est déjà échangé, donc rien n'est enfermé."],
    ['d4', "Il prend le centre."],
    ['Nf6', "Développement, et tu attaques e4 encore une fois."]
]);

// Contre 2.d3
ajouter('caro-kann', [
    ['e4', null], ['c6', null],
    ['d3', "Un coup calme : il prépare un schéma lent (g3, Bg2, roque)."],
    ['d5', "Tu prends ta part du centre."],
    ['Nd2', "Il soutient e4."],
    ['e5', "Avec ...c6, ...d5 et ...e5, tu as un beau centre de pions."],
    ['Ngf3', "Il attaque ton pion e5."],
    ['Bd6', "Tu défends e5."],
    ['g3', "Il prépare Bg2."],
    ['Nf6', "Développement."],
    ['Bg2', "Son fou se place sur la grande diagonale."],
    ['O-O', "Tu roques côté roi."],
    ['O-O', "Il roque aussi côté roi : tu peux pousser tes pions de l'aile dame (...a5, ...b5) pour attaquer."]
]);

// Contre 1.d4 : la slave
ajouter('caro-kann', [
    ['d4', "Ce n'est plus une Caro-Kann : tu vas jouer sa « cousine », la défense slave."],
    ['d5', "Tu prends ta part du centre."],
    ['c4', "Le gambit dame : il attaque ton pion d5."],
    ['c6', "La défense slave : comme dans la Caro-Kann, le pion c6 soutient d5, et ton fou c8 reste libre."],
    ['Nf3', null],
    ['Nf6', null],
    ['Nc3', "Il attaque d5 encore une fois."],
    ['dxc4', "Tu prends le pion c4. Pas pour le garder : pour pouvoir sortir ton fou en f5."],
    ['a4', "Il empêche ...b5 (qui garderait le pion c4)."],
    ['Bf5', "Ton fou sort, comme dans la Caro-Kann. Les Blancs reprendront c4, et tu joueras ...e6."]
]);

// Contre le Londres
ajouter('caro-kann', [
    ['d4', null], ['d5', null],
    ['Bf4', "Le système de Londres : son fou sort avant e3."],
    ['Nf6', null],
    ['e3', null],
    ['Bf5', "Ton fou sort tout de suite, comme dans la Caro-Kann."],
    ['Nf3', null],
    ['e6', "Ton fou est dehors, donc ...e6 est parfait."],
    ['c4', "Il attaque d5."],
    ['c6', "Tu soutiens d5 : la même maison que dans la Caro-Kann (c6, d5, e6)."]
]);

// Contre 1.c4
ajouter('caro-kann', [
    ['c4', "L'anglaise : il attaque la case d5 de loin."],
    ['c6', "Tu prépares ...d5 avec le soutien du pion c6, comme dans la Caro-Kann."],
    ['Nf3', null],
    ['d5', "Voilà tes pions c6-d5."],
    ['e3', null],
    ['Nf6', null],
    ['Nc3', null],
    ['e6', "Solide, comme une slave. Ton fou c8 sortira plus tard (en b7 ou d7)."]
]);

// Contre 1.Nf3
ajouter('caro-kann', [
    ['Nf3', "Un coup flexible : il ne montre pas encore son plan."],
    ['d5', "Tu prends le centre."],
    ['g3', "Il prépare Bg2 (le « fianchetto »)."],
    ['Nf6', null],
    ['Bg2', "Son fou se place sur la grande diagonale."],
    ['c6', "Tu solidifies d5 et tu bloques la diagonale de son fou g2."],
    ['O-O', null],
    ['Bg4', "Ton fou sort avant ...e6 : la règle de la Caro !"]
]);

// Punir 2.Bc4
ajouter('caro-kann', [
    ['e4', null], ['c6', null],
    ['Bc4', "Son fou sort trop tôt : il va se faire attaquer par ...d5."],
    ['d5', "Le bon coup ! Tu attaques le fou c4 et le pion e4 en même temps."],
    ['exd5', null],
    ['cxd5', "Tu reprends, et ton pion d5 attaque encore le fou c4 : gain de temps !"],
    ['Bb3', "Le fou doit reculer : l'adversaire a perdu du temps."],
    ['Nf6', "Développement, et tu as un beau pion au centre."],
    ['d4', null],
    ['Nc6', "Tu as le centre et un développement facile : position agréable pour toi."]
]);

// Punir 2.Qh5
ajouter('caro-kann', [
    ['e4', null], ['c6', null],
    ['Qh5', "Sa dame sort très tôt. Elle ne menace rien de grave, mais elle va se faire chasser."],
    ['d5', "Tu prends le centre."],
    ['exd5', null],
    ['Nf6', "Le bon coup ! Tu développes en attaquant la dame : elle doit encore bouger."],
    ['Qe2', "La dame recule, et en plus elle bloque son propre fou f1."],
    ['cxd5', "Tu reprends ton pion. Tu es mieux : beau centre et développement rapide."]
]);

// Le piège du mat étouffé (à éviter)
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['Nc3', null], ['dxe4', null], ['Nxe4', null],
    ['Nd7', "Une autre façon de jouer (la variante Karpov) : le cavalier prépare ...Ngf6."],
    ['Qe2', "Un piège ! Sa dame se met sur la colonne e : ton pion e7 est maintenant cloué sur ton roi (il ne peut plus bouger)."],
    ['Ngf6', "La gaffe : avec ce cavalier en f6, ton roi n'a plus de case, et le pion e7 (cloué) ne protège plus d6."],
    ['Nd6#', "Mat étouffé ! Le cavalier saute en d6. Ton pion e7 ne peut pas le prendre (il est cloué) et ton roi est entouré de ses propres pièces."]
]);
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['Nc3', null], ['dxe4', null], ['Nxe4', null], ['Nd7', null], ['Qe2', null],
    ['Ndf6', "Le bon coup ! Tu attaques le cavalier e4 avec l'autre cavalier, et la case d7 reste libre pour ton roi. Plus de mat en d6."]
]);

// ...e6 trop tôt (à éviter)
ajouter('caro-kann', [
    ['e4', null], ['c6', null], ['d4', null], ['d5', null], ['e5', null],
    ['e6', "Une erreur de plan : ton fou c8 est maintenant enfermé derrière tes pions, comme dans une mauvaise française. Il fallait ...Bf5 d'abord."]
]);


// =============================================================
//  FRANÇAISE (tu as les Noirs)
// =============================================================

ajouter('francaise', [
    ['e4', "L'adversaire prend le centre avec son pion e."],
    ['e6', "Le coup de la française. Tu prépares ...d5 : le pion e6 le soutiendra. Le prix : ton fou c8 est un peu enfermé."],
    ['d4', "Il prend tout le centre avec deux pions."],
    ['d5', "Tu attaques le pion e4. Grâce à e6, si d5 est pris, tu reprends avec le pion e."],
    ['e5', "La variante d'avance : il gagne de l'espace. Sa chaîne de pions d4-e5 pointe vers ton aile roi."],
    ['c5', "La cassure clé ! Tu attaques d4, la base de sa chaîne. Retiens : on attaque toujours une chaîne de pions par sa base."],
    ['c3', "Il soutient d4 avec un pion."],
    ['Nc6', "Tu attaques d4 une deuxième fois."],
    ['Nf3', "Il défend d4 une deuxième fois."],
    ['Qb6', "Ta dame attaque d4 une troisième fois, et le pion b2 aussi. Toute ta pression est sur d4."],
    ['a3', "Il prépare b4 pour gagner de l'espace à l'aile dame."],
    ['c4', "Tu fermes l'aile dame : ton pion c4 bloque ses pions. Ton cavalier visera la case b3."],
    ['Nbd2', null],
    ['Na5', "Ton cavalier vise b3, un trou dans son camp."]
]);

// Le piège de l'avance (à éviter) et la bonne ligne
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null], ['e5', null], ['c5', null], ['c3', null], ['Nc6', null], ['Nf3', null], ['Qb6', null],
    ['Bd3', "Son fou sort en d3. Attention : un piège se prépare."],
    ['cxd4', "Tu échanges en d4."],
    ['cxd4', "Il reprend : le pion d4 n'est défendu que par le cavalier f3."],
    ['Nxd4', "Tu prends d4 avec le cavalier… ça a l'air gratuit, mais c'est le début du piège."],
    ['Nxd4', "Il prend ton cavalier."],
    ['Qxd4', "La gaffe : ta dame est maintenant sur la même colonne que sa dame d1, juste derrière son fou d3."],
    ['Bb5+', "Échec ! Le fou quitte d3 : sa dame d1 attaque maintenant ta dame d4. Tu dois parer l'échec et tu perds ta dame."]
]);
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null], ['e5', null], ['c5', null], ['c3', null], ['Nc6', null], ['Nf3', null], ['Qb6', null], ['Bd3', null], ['cxd4', null], ['cxd4', null],
    ['Bd7', "Le bon coup ! Ton fou sort et couvre la case b5 : plus de Bb5+. Ensuite, tu pourras prendre d4 sans risque."]
]);

// Variante classique
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null],
    ['Nc3', "Il défend e4 avec le cavalier."],
    ['Nf6', "Tu attaques e4 encore une fois (la variante classique)."],
    ['Bg5', "Il cloue ton cavalier f6 sur ta dame : il ne peut plus bouger tranquillement."],
    ['Be7', "Tu enlèves le clouage."],
    ['e5', "Il chasse ton cavalier f6."],
    ['Nfd7', "Le cavalier recule en d7. Il soutiendra tes cassures ...c5 et ...f6."],
    ['Bxe7', "Il échange les fous."],
    ['Qxe7', "Ta dame reprend. Elle surveille aussi l'aile dame."],
    ['f4', "Il soutient e5 avec le pion f : son centre est très solide et il pense attaquer à l'aile roi."],
    ['O-O', "Tu roques côté roi."],
    ['Nf3', null],
    ['c5', "La cassure ...c5 : tu attaques d4, la base de sa chaîne. Ton jeu, c'est l'aile dame."]
]);

// Variante Steinitz
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null], ['Nc3', null], ['Nf6', null],
    ['e5', "La variante Steinitz : il chasse ton cavalier tout de suite."],
    ['Nfd7', "Le cavalier recule et laisse passer ton pion c."],
    ['f4', "Il soutient e5 : gros centre de pions blancs."],
    ['c5', "Tu attaques d4."],
    ['Nf3', null],
    ['Nc6', null],
    ['Be3', "Il défend d4 avec le fou."],
    ['cxd4', "Tu ouvres la colonne c."],
    ['Nxd4', null],
    ['Bc5', "Ton fou se place en c5 et met la pression sur d4. Position active pour toi."]
]);

// Variante Tarrasch
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null],
    ['Nd2', "La variante Tarrasch : le cavalier défend e4 sans bloquer son pion c."],
    ['Nf6', "Tu attaques e4."],
    ['e5', "Il chasse ton cavalier."],
    ['Nfd7', null],
    ['Bd3', "Son fou vise h7, vers ton futur roque."],
    ['c5', "Tu attaques la base de sa chaîne (d4)."],
    ['c3', "Il soutient d4."],
    ['Nc6', "Encore une attaque sur d4."],
    ['Ne2', "Ce cavalier défend d4 (il ira en f3 ou f4)."],
    ['cxd4', null],
    ['cxd4', null],
    ['f6', "Tu attaques la pointe e5 : avec ...c5 et ...f6, tes deux cassures ouvrent le jeu pour tes pièces."]
]);

// Variante d'échange
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null],
    ['exd5', "La variante d'échange : il échange les pions du centre. Position calme et symétrique."],
    ['exd5', "Tu reprends avec le pion e. Bonne nouvelle : la diagonale de ton fou c8 est ouverte !"],
    ['Nf3', null], ['Nf6', null], ['Bd3', null], ['Bd6', null], ['O-O', null], ['O-O', null],
    ['Bg5', "Il cloue ton cavalier f6."],
    ['Bg4', "Tu fais pareil : ton fou cloue son cavalier f3. Position égale."]
]);

// Variante du cavalier (2.Nf3)
ajouter('francaise', [
    ['e4', null], ['e6', null],
    ['Nf3', "Il sort son cavalier avant de jouer d4."],
    ['d5', "Tu attaques e4."],
    ['Nc3', "Il défend e4."],
    ['Nf6', "Tu attaques e4 encore."],
    ['e5', "Il chasse ton cavalier."],
    ['Nfd7', null],
    ['d4', "Ça redevient une française normale."],
    ['c5', "Tu attaques d4."],
    ['dxc5', "Il prend en c5 au lieu de défendre d4."],
    ['Nc6', "Tu développes ; tu reprendras c5 avec le fou."],
    ['Bf4', "Il défend e5."],
    ['Bxc5', "Tu reprends ton pion avec le fou, qui devient très actif."],
    ['Bd3', null],
    ['f6', "Tu attaques la pointe e5 : ...c5 et ...f6 sont tes armes dans la française."]
]);

// 2.Nc3
ajouter('francaise', [
    ['e4', null], ['e6', null],
    ['Nc3', "Il défend e4 d'avance."],
    ['d5', "Tu attaques e4."],
    ['d4', "Ça redevient une française classique."],
    ['Nf6', "Tu attaques e4 encore une fois."],
    ['Bg5', "Il cloue ton cavalier f6 sur ta dame."],
    ['Be7', "Tu enlèves le clouage."],
    ['e5', "Il chasse ton cavalier."],
    ['Nfd7', "Le cavalier recule. Plan : ...c5 contre d4, et ...f6 contre e5."]
]);

// Attaque est-indienne
ajouter('francaise', [
    ['e4', null], ['e6', null],
    ['d3', "L'attaque est-indienne : un plan lent. Il prépare g3, Bg2 et une attaque à l'aile roi."],
    ['d5', "Tu prends le centre."],
    ['Nd2', "Il défend e4."],
    ['Nf6', null], ['Ngf3', null],
    ['c5', "Tu prends de l'espace à l'aile dame."],
    ['g3', null], ['Nc6', null], ['Bg2', null], ['Be7', null], ['O-O', null], ['O-O', null],
    ['Re1', "Sa tour soutient e4 et prépare e5."],
    ['b5', "Ton style ! Les deux roques sont côté roi, et tu pousses les pions de l'aile dame (...b5-b4) pour attaquer."]
]);

// Punir 4.dxc5
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null], ['e5', null], ['c5', null],
    ['dxc5', "Il prend en c5 : il abandonne la base de sa chaîne. Son pion e5 devient faible."],
    ['Nc6', "Tu développes et tu attaques e5."],
    ['Nf3', "Il défend e5."],
    ['Bxc5', "Tu reprends ton pion avec le fou, très actif. Ensuite : ...Qc7 ou ...Nge7 contre e5."]
]);

// Punir 4.Nf3 sans c3
ajouter('francaise', [
    ['e4', null], ['e6', null], ['d4', null], ['d5', null], ['e5', null], ['c5', null],
    ['Nf3', "Il ne soutient pas d4 avec c3 : erreur de plan."],
    ['cxd4', "Tu prends d4 : son centre disparaît."],
    ['Nxd4', null],
    ['Nc6', "Tu attaques le cavalier d4."],
    ['Nxc6', "Il échange."],
    ['bxc6', "Tu reprends vers le centre : tes pions c6-d5-e6 contrôlent tout le centre. Ensuite ...c5 ou ...Qc7 contre e5."]
]);

// Punir 2.Bc4
ajouter('francaise', [
    ['e4', null], ['e6', null],
    ['Bc4', "Son fou sort trop tôt : il va se faire attaquer par ...d5."],
    ['d5', "Tu attaques le fou et le pion e4 en même temps."],
    ['exd5', null],
    ['exd5', "Tu reprends, et ton pion d5 attaque encore le fou c4. En plus, ton fou c8 est libéré !"],
    ['Bb3', "Le fou recule : l'adversaire a perdu du temps."],
    ['Nf6', "Développement, et tu as un beau pion au centre."]
]);

// Contre 1.d4, 1.c4, 1.Nf3
ajouter('francaise', [
    ['d4', "Avec ...e6, tu peux revenir à la française."],
    ['e6', "Flexible : si les Blancs jouent 2.e4, c'est une française."],
    ['e4', "Il accepte : on est dans une française."],
    ['d5', "Exactement la position de la française."]
]);
ajouter('francaise', [
    ['c4', "L'anglaise : il attaque la case d5 de loin."],
    ['e6', "Tu prépares ...d5."],
    ['Nc3', null],
    ['d5', "Tes pions e6-d5 sont en place."],
    ['d4', "Ça devient un gambit dame refusé : les mêmes pions que dans ta française."]
]);
ajouter('francaise', [
    ['Nf3', "Un coup flexible : il ne montre pas encore son plan."],
    ['d5', "Tu prends le centre."],
    ['g3', "Il prépare Bg2 (le « fianchetto »)."],
    ['Nf6', null], ['Bg2', null],
    ['e6', "Tu construis ta maison française : pions e6-d5."],
    ['O-O', null],
    ['Be7', "Tu prépares le roque, puis ...c5."]
]);


// =============================================================
//  1...e5 (tu as les Noirs)
// =============================================================

ajouter('e5-noirs', [
    ['e4', "L'adversaire prend le centre."],
    ['e5', "Tu fais pareil : un pion au centre, et la route est ouverte à ta dame et à ton fou f8."],
    ['Nf3', "Son cavalier attaque ton pion e5."],
    ['Nc6', "Tu défends e5 en développant une pièce."],
    ['Bc4', "La partie italienne : son fou vise f7, ton point faible (défendu seulement par ton roi)."],
    ['Bc5', "Tu fais pareil : ton fou vise f2, son point faible."],
    ['c3', "Il prépare d4 pour prendre le centre."],
    ['Nf6', "Tu attaques e4 : il doit le défendre."],
    ['d3', "Il défend e4 calmement (plan lent)."],
    ['d6', "Tu soutiens e5 et tu ouvres la route au fou c8."],
    ['O-O', null], ['O-O', null], ['Re1', null],
    ['a6', "Tu prépares une case de retraite en a7 pour ton fou c5, s'il est attaqué par d4 ou b4."]
]);

// Espagnole
ajouter('e5-noirs', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null],
    ['Bb5', "La partie espagnole : son fou attaque le cavalier qui défend e5."],
    ['a6', "Tu demandes au fou de choisir : reculer ou s'échanger."],
    ['Ba4', "Il recule : il garde la pression."],
    ['Nf6', "Tu développes et tu attaques e4."],
    ['O-O', "Il roque et laisse e4 : si tu le prends, il le récupère avec Re1."],
    ['Be7', "Tu prépares le roque (la défense fermée)."],
    ['Re1', "Sa tour défend e4."],
    ['b5', "Tu chasses le fou : c'est ton espace à l'aile dame."],
    ['Bb3', null],
    ['d6', "Tu soutiens e5."],
    ['c3', "Il prépare d4."],
    ['O-O', "Tu roques. Plan : ...Na5 contre le fou b3, puis ...c5 à l'aile dame."]
]);

// Écossaise
ajouter('e5-noirs', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null],
    ['d4', "La partie écossaise : il ouvre le centre tout de suite."],
    ['exd4', "Tu prends : e5 était attaqué deux fois."],
    ['Nxd4', null],
    ['Nf6', "Tu attaques e4."],
    ['Nxc6', "Il échange les cavaliers."],
    ['bxc6', "Tu reprends vers le centre : ton pion c6 contrôle d5."],
    ['e5', "Il chasse ton cavalier f6."],
    ['Qe7', "Ta dame attaque e5 et cloue le pion sur son roi."],
    ['Qe2', "Il défend e5."],
    ['Nd5', "Ton cavalier s'installe en d5, au centre. Position dynamique."]
]);

// Quatre cavaliers
ajouter('e5-noirs', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null],
    ['Nc3', "Les quatre cavaliers : un développement calme."],
    ['Nf6', null],
    ['Bb5', "Il attaque ton cavalier c6."],
    ['Bb4', "Tu copies : ton fou cloue son cavalier c3."],
    ['O-O', null], ['O-O', null], ['d3', null],
    ['d6', "Tu défends e5. Position symétrique et égale."]
]);

// Coup du berger (punir)
ajouter('e5-noirs', [
    ['e4', null], ['e5', null],
    ['Qh5', "Sa dame sort très tôt : elle attaque e5 et vise f7 (le coup du berger)."],
    ['Nc6', "Tu défends e5."],
    ['Bc4', "Danger ! La dame et le fou visent f7 : il menace Qxf7 mat."],
    ['g6', "Tu bloques la dame. Ce coup est obligatoire avant ...Nf6."],
    ['Qf3', "Il menace encore Qxf7 mat !"],
    ['Nf6', "Tu bloques avec le cavalier, qui se développe en même temps. Sa dame a déjà joué trois fois : tu as gagné du temps."],
    ['Ne2', null],
    ['Bg7', "Ton fou se place sur la grande diagonale. Tu es déjà mieux développé."]
]);

// Le mat du berger (à éviter)
ajouter('e5-noirs', [
    ['e4', null], ['e5', null], ['Qh5', null], ['Nc6', null], ['Bc4', null],
    ['Nf6', "La gaffe : ce cavalier attaque la dame, mais il ne défend pas f7 !"],
    ['Qxf7#', "Mat du berger ! La dame prend f7, soutenue par le fou c4 : ton roi ne peut ni s'échapper ni prendre la dame."]
]);

// Ouverture du fou
ajouter('e5-noirs', [
    ['e4', null], ['e5', null],
    ['Bc4', "L'ouverture du fou : il vise f7 tout de suite."],
    ['Nf6', "Tu attaques e4."],
    ['d3', null],
    ['c6', "Tu prépares ...d5 pour prendre le centre et chasser le fou."],
    ['Nf3', null],
    ['d5', "Tu prends le centre et tu attaques le fou c4."],
    ['Bb3', null],
    ['Bd6', "Tu défends e5. Tu as un beau centre."]
]);

// Viennoise
ajouter('e5-noirs', [
    ['e4', null], ['e5', null],
    ['Nc3', "La partie viennoise : il prépare f4."],
    ['Nf6', null],
    ['f4', "Il attaque ton pion e5 avec le pion f (style gambit)."],
    ['d5', "La meilleure réponse : tu contre-attaques au centre."],
    ['fxe5', null],
    ['Nxe4', "Ton cavalier prend e4 et s'installe au centre."],
    ['Nf3', null],
    ['Be7', "Tu prépares le roque. Position confortable."]
]);

// Ng5 (punir) et le foie frit (à éviter)
ajouter('e5-noirs', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null],
    ['Nf6', "La défense des deux cavaliers : tu attaques e4."],
    ['Ng5', "Il attaque f7 avec le cavalier et le fou."],
    ['d5', "Tu bloques la diagonale du fou c4 : f7 est moins attaqué."],
    ['exd5', "Il prend, et son pion d5 attaque ton cavalier c6."],
    ['Na5', "Le bon coup ! Ton cavalier attaque le fou c4. Tu donnes un pion, mais tu gagnes du temps et tu te développes vite."]
]);
ajouter('e5-noirs', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null], ['Nf6', null], ['Ng5', null], ['d5', null], ['exd5', null],
    ['Nxd5', "Tu reprends avec le cavalier ? Erreur : ça permet le sacrifice en f7 (le « foie frit »)."],
    ['Nxf7', "Le sacrifice ! Son cavalier prend f7 et attaque ta dame et ta tour."],
    ['Kxf7', "Tu prends le cavalier, mais ton roi est sorti de sa cachette."],
    ['Qf3+', "Échec ! Sa dame attaque aussi ton cavalier d5, cloué contre ton roi par le fou c4."],
    ['Ke6', "Ton roi doit défendre le cavalier d5. Il est au milieu du plateau, très exposé."],
    ['Nc3', "Il attaque encore d5 : les Noirs souffrent. Pour éviter tout ça : 5...Na5 au lieu de 5...Nxd5."]
]);

// Gambit du roi
ajouter('e5-noirs', [
    ['e4', null], ['e5', null],
    ['f4', "Le gambit du roi : il donne un pion pour ouvrir la colonne f."],
    ['d5', "Tu contre-attaques au centre tout de suite."],
    ['exd5', null],
    ['exf4', "Tu prends le pion f4 : son roi est un peu exposé."],
    ['Nf3', null],
    ['Nf6', "Tu développes et tu attaques d5. Position confortable."]
]);

// Contre 1.d4, 1.c4, 1.Nf3
ajouter('e5-noirs', [
    ['d4', "Contre 1.d4, tu joues 1...d5 (1...e5 n'existe que contre 1.e4)."],
    ['d5', "Tu bloques au centre."],
    ['c4', "Le gambit dame : il attaque ton pion d5."],
    ['e6', "Tu soutiens d5 : c'est le gambit dame refusé."]
]);
ajouter('e5-noirs', [
    ['c4', "L'anglaise : il attaque la case d5 de loin."],
    ['e5', "Tu prends le centre, comme contre 1.e4 (une sicilienne « à l'envers »)."]
]);
ajouter('e5-noirs', [
    ['Nf3', "Un coup flexible."],
    ['d5', "Tu prends le centre."],
    ['g3', "Il prépare Bg2."],
    ['Nf6', null], ['Bg2', null],
    ['e6', "Solide : tes pions e6-d5, puis développement et roque."]
]);


// =============================================================
//  GAMBIT DAME REFUSÉ (tu as les Noirs)
// =============================================================

ajouter('gambit-dame-refuse', [
    ['d4', "L'adversaire prend le centre avec le pion d."],
    ['d5', "Tu bloques : ton pion d5 l'empêche de jouer e4 facilement."],
    ['c4', "Le gambit dame : il offre le pion c4 pour attirer ton pion d5 hors du centre."],
    ['e6', "Tu refuses : le pion e6 soutient d5. Ton centre reste solide (mais ton fou c8 est un peu enfermé)."],
    ['Nc3', "Il attaque d5 encore une fois."],
    ['Nf6', "Tu défends d5 en développant."],
    ['Bg5', "Il cloue ton cavalier f6 sur ta dame."],
    ['Be7', "Tu enlèves le clouage."],
    ['e3', null],
    ['O-O', "Tu roques : ton roi est en sécurité."],
    ['Nf3', null],
    ['h6', "Tu demandes au fou g5 de choisir : reculer ou prendre."],
    ['Bh4', "Il garde le clouage."],
    ['b6', "Tu prépares ...Bb7 : ton fou c8 sort enfin, sur la grande diagonale."]
]);

// 3.Nf3 et 5.Bf4
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null], ['c4', null], ['e6', null], ['Nf3', null], ['Nf6', null], ['Nc3', null], ['Be7', null],
    ['Bf4', "Son fou sort en f4 au lieu de g5."],
    ['O-O', null], ['e3', null],
    ['c5', "La cassure ...c5 : tu attaques d4 et tu libères ton jeu."]
]);

// Variante d'échange
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null], ['c4', null], ['e6', null], ['Nc3', null], ['Nf6', null],
    ['cxd5', "La variante d'échange : il échange en d5."],
    ['exd5', "Tu reprends avec le pion e : ton fou c8 est libéré !"],
    ['Bg5', "Il cloue ton cavalier."],
    ['c6', "Tu soutiens d5 et tu prépares ...Bf5 ou ...Qc7."],
    ['e3', null], ['Be7', null], ['Bd3', null],
    ['O-O', "Tu roques. Attends-toi à son attaque à l'aile dame (b4-b5) : ta réponse, c'est l'aile roi (...Ne4, ...Nf8-g6)."]
]);

// Contre le Londres
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null],
    ['Bf4', "Le système de Londres : son fou sort avant e3."],
    ['c5', "Tu attaques d4 tout de suite."],
    ['e3', null], ['Nc6', null],
    ['c3', "Il soutient d4."],
    ['Qb6', "Ta dame attaque b2 : son fou c1 est parti en f4, donc b2 n'est plus bien défendu."],
    ['Qb3', "Il propose l'échange des dames pour défendre b2."],
    ['c4', "Tu chasses sa dame et tu gagnes de l'espace à l'aile dame."],
    ['Qc2', null],
    ['Bf5', "Ton fou sort et attaque sa dame !"],
    ['Qc1', "Sa dame recule encore : tu as gagné beaucoup de temps."],
    ['e6', "Tu fermes ta maison : ton fou est déjà dehors. Belle position."]
]);

// Contre le Colle
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null],
    ['Nf3', null], ['Nf6', null],
    ['e3', "Le système Colle : solide, il prépare e4 plus tard."],
    ['e6', null], ['Bd3', null],
    ['c5', "Tu prends de l'espace et tu attaques d4."],
    ['c3', null], ['Nc6', null], ['Nbd2', null], ['Bd6', null], ['O-O', null],
    ['O-O', "Tu roques. Surveille sa poussée e4 : garde ton cavalier en f6 et ton pion en d5."]
]);

// Le piège de l'éléphant (punir)
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null], ['c4', null], ['e6', null], ['Nc3', null], ['Nf6', null], ['Bg5', null],
    ['Nbd7', "Tu développes ton cavalier en d7. Ça tend un piège : le piège de l'éléphant."],
    ['cxd5', null],
    ['exd5', null],
    ['Nxd5', "Il prend le pion d5 : il croit que ton cavalier f6 est cloué. Erreur !"],
    ['Nxd5', "Tu prends son cavalier ! Ta dame est attaquée par le fou g5… mais regarde la suite."],
    ['Bxd8', "Il prend ta dame."],
    ['Bb4+', "Échec ! C'est le piège : il doit bloquer avec sa dame."],
    ['Qd2', "La seule défense : sa dame bloque en d2."],
    ['Bxd2+', "Tu prends sa dame avec échec."],
    ['Kxd2', "Il reprend avec le roi. Mais son fou en d8 est encore attaqué par ton roi !"],
    ['Kxd8', "Tu reprends le fou. Bilan : tu as gagné une pièce !"]
]);

// Garder le pion c4 (à éviter) et la bonne ligne
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null], ['c4', null],
    ['dxc4', "Tu acceptes le gambit : tu prends le pion c4."],
    ['e3', "Il prépare Bxc4 pour reprendre le pion."],
    ['b5', "Tu essaies de garder le pion c4 avec ...b5. C'est risqué."],
    ['a4', "Il attaque ta chaîne de pions."],
    ['c6', "Tu défends b5."],
    ['axb5', null],
    ['cxb5', "Tu reprends, mais la grande diagonale h1-a8 est maintenant ouverte jusqu'à ta tour a8 !"],
    ['Qf3', "Sa dame attaque ta tour a8 : tu vas perdre du matériel. Leçon : rends le pion c4 et développe-toi."]
]);
ajouter('gambit-dame-refuse', [
    ['d4', null], ['d5', null], ['c4', null], ['dxc4', null], ['e3', null],
    ['Nf6', "Le bon plan : tu développes au lieu de garder le pion."],
    ['Bxc4', "Il reprend son pion."],
    ['e6', "Tu ouvres ton fou f8, puis ...c5 contre son centre. Position égale."]
]);

// Contre 1.e4, 1.c4, 1.Nf3
ajouter('gambit-dame-refuse', [
    ['e4', "Contre 1.e4 : ta défense française."],
    ['e6', "Tu prépares ...d5."],
    ['d4', null],
    ['d5', "La française : même idée de pions (e6-d5) que dans le gambit dame refusé."]
]);
ajouter('gambit-dame-refuse', [
    ['c4', "L'anglaise."],
    ['e6', "Tu prépares ...d5."],
    ['Nc3', null],
    ['d5', null],
    ['d4', "Ça redevient un gambit dame refusé."]
]);
ajouter('gambit-dame-refuse', [
    ['Nf3', "Un coup flexible."],
    ['d5', "Tu prends le centre."],
    ['c4', null],
    ['e6', "Tu soutiens d5 : le même schéma."],
    ['d4', "Ça redevient un gambit dame refusé."]
]);


// =============================================================
//  PARTIE ITALIENNE (tu as les Blancs)
// =============================================================

ajouter('italienne', [
    ['e4', "Tu prends le centre et tu libères ta dame et ton fou f1."],
    ['e5', "Il fait pareil."],
    ['Nf3', "Ton cavalier attaque e5 et se développe."],
    ['Nc6', "Il défend e5."],
    ['Bc4', "La partie italienne : ton fou vise f7, son point faible (défendu seulement par son roi)."],
    ['Bc5', "Il fait pareil : son fou vise f2."],
    ['c3', "Tu prépares d4 pour prendre le centre (le pion c3 le soutiendra)."],
    ['Nf6', "Il attaque ton pion e4."],
    ['d3', "Tu défends e4 calmement : plan lent mais solide."],
    ['d6', null],
    ['O-O', "Tu roques : ton roi est à l'abri."],
    ['O-O', null],
    ['Re1', "Ta tour soutient e4 et prépare d4 plus tard."],
    ['a6', "Il prépare une case de retraite en a7 pour son fou."],
    ['Bb3', "Ton fou recule d'avance en b3 : il ne pourra pas être chassé par ...d5 ou ...b5 avec gain de temps."],
    ['Ba7', null],
    ['h3', "Tu empêches ...Bg4 (le clouage de ton cavalier f3). Ensuite : Nbd2-f1-g3, et d4 au bon moment."]
]);

// Deux cavaliers
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null],
    ['Nf6', "La défense des deux cavaliers : il attaque e4."],
    ['d3', "Tu défends e4 calmement (Ng5 est l'option agressive)."],
    ['Be7', null], ['O-O', null], ['O-O', null], ['Re1', null], ['d6', null],
    ['c3', "Tu prépares d4 : le même plan que dans le Giuoco piano."]
]);

// 3...Nd4
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null],
    ['Nd4', "Un coup piège ! Si tu prends e5 avec ton cavalier, tu tombes dans le piège Blackburne."],
    ['Nxd4', "Le bon coup : tu échanges son cavalier."],
    ['exd4', "Il reprend : son pion d4 est un peu avancé et isolé."],
    ['c3', "Tu attaques le pion d4 et tu prépares d4 pour toi."],
    ['Nf6', null],
    ['d3', "Tu défends e4. Tu as un développement facile et un meilleur centre."]
]);
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null], ['Nd4', null], ['Nxd4', null], ['exd4', null],
    ['O-O', "Tu roques. Ensuite c3 ou Re1 : tu es mieux développé."]
]);

// Le piège Blackburne (à éviter)
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null], ['Nd4', null],
    ['Nxe5', "Tu prends e5 ? C'est le piège : ton cavalier et ton pion g2 vont être attaqués."],
    ['Qg5', "Sa dame attaque ton cavalier e5 ET ton pion g2."],
    ['Nxf7', "Tu prends f7 en attaquant sa tour h8… mais tu oublies g2."],
    ['Qxg2', "Sa dame prend g2 et attaque ta tour h1."],
    ['Rf1', "Ta tour fuit."],
    ['Qxe4+', "Échec ! Sa dame prend e4."],
    ['Be2', "Tu bloques avec le fou."],
    ['Nf3#', "Mat ! Le cavalier d4 saute en f3 : ton roi est enfermé par ses propres pièces (le piège Blackburne)."]
]);

// Philidor et le mat de Légal
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null],
    ['d6', "La défense Philidor : il défend e5 avec un pion (solide, mais passif)."],
    ['d4', "Tu attaques e5 tout de suite : tu prends le centre."],
    ['Nf6', "Il attaque e4."],
    ['Nc3', "Tu défends e4."],
    ['Nbd7', "Il défend e5 avec le cavalier."],
    ['Bc4', "Ton fou vise f7."],
    ['Be7', null], ['O-O', null], ['O-O', null], ['Re1', null],
    ['c6', "Il prépare ...b5 ou ...d5."],
    ['a4', "Tu empêches ...b5 : ton fou c4 garde sa belle diagonale."]
]);
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null], ['d6', null],
    ['Bc4', "Ton fou vise f7."],
    ['Bg4', "Il cloue ton cavalier f3 sur ta dame."],
    ['Nc3', "Tu développes."],
    ['g6', "Une erreur : ça ne fait rien contre le piège qui arrive."],
    ['Nxe5', "Le sacrifice de Légal ! Tu prends e5 et tu laisses ta dame en prise."],
    ['Bxd1', "Il prend ta dame… et tombe dans le piège."],
    ['Bxf7+', "Échec ! Ton fou prend f7, protégé par le cavalier e5. Le roi doit aller en e7."],
    ['Ke7', "La seule case pour son roi."],
    ['Nd5#', "Mat ! Le cavalier d5 couvre les dernières cases : c'est le mat de Légal."]
]);

// Petrov
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null],
    ['Nf6', "La défense Petrov : au lieu de défendre e5, il attaque e4."],
    ['Nxe5', "Tu prends le pion e5."],
    ['d6', "Il chasse ton cavalier avant de reprendre e4."],
    ['Nf3', "Ton cavalier recule."],
    ['Nxe4', "Il reprend son pion : le matériel est égal."],
    ['d4', "Tu prends le centre."],
    ['d5', "Il soutient son cavalier e4."],
    ['Bd3', "Tu attaques le cavalier e4."],
    ['Be7', null],
    ['O-O', "Tu roques. Plan : c4 pour attaquer d5 et chasser le cavalier e4."]
]);

// Le foie frit (punir)
ajouter('italienne', [
    ['e4', null], ['e5', null], ['Nf3', null], ['Nc6', null], ['Bc4', null], ['Nf6', null],
    ['Ng5', "Ligne agressive : tu attaques f7 avec le cavalier et le fou."],
    ['d5', "Il bloque la diagonale de ton fou."],
    ['exd5', "Tu prends."],
    ['Nxd5', "Il reprend avec le cavalier… une erreur : le « foie frit » est possible !"],
    ['Nxf7', "Le sacrifice : ton cavalier prend f7 et attaque sa dame et sa tour."],
    ['Kxf7', "Il prend : son roi sort de sa cachette."],
    ['Qf3+', "Échec, et ta dame attaque aussi le cavalier d5 (cloué contre son roi par ton fou c4)."],
    ['Ke6', "Son roi doit défendre d5 : il est au milieu du plateau."],
    ['Nc3', "Tu attaques d5 encore une fois : grosse attaque pour toi."]
]);

// Si les Noirs ne jouent pas 1...e5
ajouter('italienne', [
    ['e4', null],
    ['e6', "La française : il prépare ...d5."],
    ['d4', "Tu prends tout le centre."],
    ['d5', "Il attaque e4."],
    ['e5', "La variante d'avance : tu gagnes de l'espace et tu enlèves la case f6 à son cavalier."],
    ['c5', "Il attaque la base de ta chaîne (d4)."],
    ['c3', "Tu soutiens d4."],
    ['Nc6', null],
    ['Nf3', "Tu défends d4 encore. Ta chaîne d4-e5 pointe vers son aile roi : c'est là que tu attaqueras."]
]);
ajouter('italienne', [
    ['e4', null],
    ['c6', "La Caro-Kann : il prépare ...d5."],
    ['d4', null], ['d5', null],
    ['e5', "La variante d'avance : tu gagnes de l'espace."],
    ['Bf5', "Il sort son fou avant ...e6."],
    ['Nf3', null], ['e6', null],
    ['Be2', "Tu prépares le roque. Plan : c3 et Nbd2, ou c4 pour gagner de l'espace."]
]);
ajouter('italienne', [
    ['e4', null],
    ['d5', "La scandinave : il attaque ton pion e4 tout de suite."],
    ['exd5', "Tu prends."],
    ['Qxd5', "Il reprend avec la dame, qui sort très tôt."],
    ['Nc3', "Tu développes en attaquant la dame : gain de temps !"],
    ['Qa5', "Sa dame recule en a5."],
    ['d4', "Tu prends le centre."],
    ['Nf6', null],
    ['Nf3', "Tu développes. Tu as plus d'espace, et sa dame pourra encore être chassée (Bd2, b4)."]
]);
ajouter('italienne', [
    ['e4', null],
    ['d6', "La défense Pirc : il te laisse le centre pour l'attaquer de loin."],
    ['d4', "Tu prends le centre avec deux pions."],
    ['Nf6', null],
    ['Nc3', "Tu défends e4."],
    ['g6', "Il prépare le fianchetto de son fou."],
    ['Nf3', null], ['Bg7', null],
    ['Be2', "Tu prépares le roque (système classique, solide)."],
    ['O-O', null],
    ['O-O', "Tu roques. Tu as un beau centre : garde-le."]
]);
ajouter('italienne', [
    ['e4', null],
    ['c5', "La sicilienne : ton Alapin (2.c3) arrive."],
    ['c3', "Tu prépares d4."],
    ['d5', null], ['exd5', null], ['Qxd5', null],
    ['d4', "Tu prends le centre."]
]);


// =============================================================
//  SICILIENNE ALAPIN (tu as les Blancs)
// =============================================================

ajouter('alapin', [
    ['e4', "Tu prends le centre."],
    ['c5', "La sicilienne : il attaque la case d4 de côté."],
    ['c3', "L'Alapin : tu prépares d4 pour avoir deux pions au centre."],
    ['d5', "Il attaque e4 tout de suite."],
    ['exd5', "Tu prends."],
    ['Qxd5', "Il reprend avec la dame."],
    ['d4', "Tu prends le centre. (Ici, Nc3 n'est pas possible : la case c3 est prise par ton pion.)"],
    ['Nf6', null], ['Nf3', null], ['e6', null],
    ['Be2', "Tu prépares le roque."],
    ['Nc6', null],
    ['O-O', "Tu roques. Plan : Be3, Na3 ou c4, et jouer contre sa dame qui est au centre."]
]);

// La dame noire sort tôt (punir)
ajouter('alapin', [
    ['e4', null], ['c5', null], ['c3', null], ['d5', null], ['exd5', null], ['Qxd5', null], ['d4', null],
    ['Nc6', null],
    ['Nf3', null],
    ['Bg4', "Il cloue ton cavalier f3 sur ta dame."],
    ['Be2', "Tu enlèves le clouage."],
    ['cxd4', null],
    ['cxd4', "Tu reprends : la case c3 est libre pour ton cavalier."],
    ['e6', null],
    ['Nc3', "Tu développes en attaquant sa dame : tu gagnes du temps."]
]);

// 2...Nf6
ajouter('alapin', [
    ['e4', null], ['c5', null], ['c3', null],
    ['Nf6', "Il attaque e4."],
    ['e5', "Tu chasses le cavalier tout de suite (c'est obligatoire : e4 était attaqué)."],
    ['Nd5', "Son cavalier se place en d5."],
    ['d4', "Tu prends le centre."],
    ['cxd4', null],
    ['Nf3', "Tu développes ; tu reprendras d4 avec le pion c."],
    ['Nc6', null],
    ['cxd4', "Tu reprends : tu as deux pions au centre (d4 et e5)."],
    ['d6', "Il attaque ton pion e5."],
    ['Bc4', "Ton fou attaque le cavalier d5."]
]);

// 2...e6, 2...Nc6, 2...d6
ajouter('alapin', [
    ['e4', null], ['c5', null], ['c3', null],
    ['e6', null],
    ['d4', "Tu prends le centre."],
    ['d5', "Il attaque e4."],
    ['e5', "Tu avances : ça ressemble à une française d'avance. Ton attaque sera à l'aile roi."],
    ['Nc6', null],
    ['Nf3', null]
]);
ajouter('alapin', [
    ['e4', null], ['c5', null], ['c3', null],
    ['Nc6', null],
    ['d4', "Tu prends le centre."],
    ['cxd4', null],
    ['cxd4', "Tu reprends : deux pions au centre."],
    ['d5', "Il attaque e4."],
    ['exd5', null], ['Qxd5', null], ['Nf3', null],
    ['e5', "Il attaque ton pion d4."],
    ['Nc3', "Tu développes en attaquant sa dame."],
    ['Bb4', "Il cloue ton cavalier c3."]
]);
ajouter('alapin', [
    ['e4', null], ['c5', null], ['c3', null],
    ['d6', null],
    ['d4', "Tu prends le centre."],
    ['Nf6', "Il attaque e4."],
    ['Bd3', "Tu défends e4 avec le fou."],
    ['Nc6', null], ['Nf3', null]
]);

// Si les Noirs ne jouent pas 1...c5
ajouter('alapin', [
    ['e4', null],
    ['e5', "Il joue 1...e5 : tu passes à ta partie italienne."],
    ['Nf3', null], ['Nc6', null],
    ['Bc4', "La partie italienne : ton fou vise f7."]
]);
ajouter('alapin', [
    ['e4', null],
    ['e6', "La française : il prépare ...d5."],
    ['d4', null], ['d5', null],
    ['e5', "La variante d'avance : tu gagnes de l'espace."],
    ['c5', "Il attaque d4."],
    ['c3', "Tu soutiens d4 : le même pion c3 que dans ton Alapin."]
]);


// =============================================================
//  SYSTÈME DE LONDRES (tu as les Blancs)
// =============================================================

ajouter('londres', [
    ['d4', "Tu prends le centre avec le pion d."],
    ['d5', null],
    ['Bf4', "Le système de Londres : ton fou sort AVANT e3 (sinon il serait enfermé)."],
    ['Nf6', null],
    ['e3', "Tu soutiens d4 et tu ouvres la route au fou f1."],
    ['e6', null], ['Nf3', null],
    ['c5', "Il attaque d4."],
    ['c3', "Tu soutiens d4 : ta pyramide c3-d4-e3 est très solide."],
    ['Nc6', null],
    ['Nbd2', "Ton cavalier va en d2 (la case c3 est prise par ton pion) : il soutient e4 et f3."],
    ['Bd6', "Il propose d'échanger les fous."],
    ['Bg3', "Tu gardes ton fou. S'il prend (...Bxg3), tu reprends hxg3 : ta colonne h s'ouvre pour attaquer."],
    ['O-O', null],
    ['Bd3', "Ton fou vise h7, vers son roque. Plan : Ne5, Qf3 ou Qe2, puis l'attaque à l'aile roi."]
]);

// ...c5 et ...Qb6
ajouter('londres', [
    ['d4', null], ['d5', null], ['Bf4', null],
    ['c5', "Il attaque d4 tout de suite."],
    ['e3', null], ['Nc6', null], ['c3', null],
    ['Qb6', "Sa dame attaque b2 : ton fou c1 est parti, donc b2 n'est plus défendu."],
    ['Qb3', "Tu défends b2 en proposant l'échange des dames."],
    ['c4', "Il chasse ta dame."],
    ['Qc2', null],
    ['Bf5', "Il attaque ta dame encore."],
    ['Qc1', "Ta dame recule, mais elle défend b2. Position solide : sois patient."]
]);

// 2...Qb6 trop tôt (punir)
ajouter('londres', [
    ['d4', null], ['d5', null], ['Bf4', null], ['c5', null], ['e3', null],
    ['Qb6', "Sa dame sort tôt et attaque b2."],
    ['Nc3', "Le bon coup ! Tu laisses b2 : si sa dame le prend, elle sera en danger."],
    ['Qxb2', "Sa dame prend b2…"],
    ['Nb5', "Ton cavalier menace Nc7+ (fourchette sur le roi et la tour a8), et Rb1 pour piéger la dame. Les Noirs sont en danger."]
]);

// ...Nh5 (le fou recule)
ajouter('londres', [
    ['d4', null], ['d5', null], ['Bf4', null], ['Nf6', null], ['e3', null], ['c5', null], ['c3', null], ['Nc6', null],
    ['Nd2', null],
    ['Nh5', "Son cavalier attaque ton fou f4 : il veut l'échanger."],
    ['Bg3', "Ton fou recule en g3. S'il prend (...Nxg3), tu reprends hxg3 : ta colonne h s'ouvre pour attaquer."]
]);

// ...Bf5
ajouter('londres', [
    ['d4', null], ['d5', null], ['Bf4', null],
    ['Bf5', "Il copie ton fou."],
    ['e3', null], ['e6', null],
    ['c4', "Tu attaques d5. Quand il copie ton fou, vise son aile dame : le pion b7 n'est plus défendu par son fou."],
    ['Bb4+', null], ['Nc3', null], ['Nf6', null],
    ['Qb3', "Ta dame attaque b7 et le fou b4."]
]);

// ...Nf6 et ...g6
ajouter('londres', [
    ['d4', null],
    ['Nf6', null],
    ['Bf4', "Ton fou sort comme d'habitude."],
    ['g6', "Il prépare le fianchetto (comme une est-indienne)."],
    ['e3', null], ['Bg7', null], ['Nf3', null], ['O-O', null], ['Be2', null], ['d6', null],
    ['h3', "Tu donnes une case h2 à ton fou f4 et tu empêches ...Ng4 ou ...Bg4."],
    ['c5', null],
    ['c3', "Tu soutiens d4 : ta pyramide de pions tient le centre."]
]);

// ...Nf6 et ...e6
ajouter('londres', [
    ['d4', null], ['Nf6', null], ['Bf4', null],
    ['e6', null], ['e3', null],
    ['c5', "Il attaque d4."],
    ['c3', "Tu soutiens d4."],
    ['Nc6', null],
    ['Nd2', "Ton cavalier va en d2 (la case c3 est prise par ton pion)."],
    ['d5', null], ['Ngf3', null],
    ['Bd6', "Il propose l'échange des fous."],
    ['Bg3', "Tu gardes ton fou ; s'il prend, hxg3 ouvre ta colonne h."]
]);

// La hollandaise
ajouter('londres', [
    ['d4', null],
    ['f5', "La hollandaise : il contrôle e4 avec le pion f."],
    ['Bf4', "Ton fou sort comme d'habitude."],
    ['Nf6', null], ['e3', null], ['e6', null], ['Nf3', null],
    ['Be7', "Il prépare le roque. Même schéma pour toi : Be2 ou Bd3, Nbd2, roque, puis c4."]
]);


// =============================================================
//  GAMBIT DAME (tu as les Blancs)
// =============================================================

ajouter('gambit-dame', [
    ['d4', "Tu prends le centre avec le pion d."],
    ['d5', "Il bloque au centre."],
    ['c4', "Le gambit dame : tu offres le pion c4 pour attirer son pion d5 hors du centre."],
    ['e6', "Il refuse : son pion e6 soutient d5 (le gambit dame refusé)."],
    ['Nc3', "Tu attaques d5 encore une fois."],
    ['Nf6', "Il défend d5."],
    ['Bg5', "Tu cloues son cavalier f6 sur sa dame : il défend moins bien d5."],
    ['Be7', "Il enlève le clouage."],
    ['e3', "Tu ouvres la route à ton fou f1."],
    ['O-O', null],
    ['Nf3', "Tout est presque développé. Plan : Bd3 ou Rc1, le roque, et la pression sur d5."],
    ['h6', null],
    ['Bh4', "Tu gardes le clouage."],
    ['b6', "Il prépare ...Bb7 pour sortir son fou c8."]
]);

// Le piège de l'éléphant (à éviter) et la bonne ligne
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null], ['e6', null], ['Nc3', null], ['Nf6', null], ['Bg5', null],
    ['Nbd7', "Il développe en d7 : attention, c'est le piège de l'éléphant qui se prépare."],
    ['cxd5', "Tu échanges en d5."],
    ['exd5', "Il reprend."],
    ['Nxd5', "Tu prends d5 : la gaffe ! Son cavalier f6 n'est pas vraiment cloué."],
    ['Nxd5', "Il prend ton cavalier !"],
    ['Bxd8', "Tu prends sa dame…"],
    ['Bb4+', "Échec ! Ta dame doit bloquer."],
    ['Qd2', "La seule défense."],
    ['Bxd2+', "Il prend ta dame avec échec."],
    ['Kxd2', "Tu reprends avec le roi. Mais ton fou en d8 est encore attaqué par son roi."],
    ['Kxd8', "Il reprend ton fou. Bilan : tu as perdu une pièce."]
]);
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null], ['e6', null], ['Nc3', null], ['Nf6', null], ['Bg5', null], ['Nbd7', null], ['cxd5', null], ['exd5', null],
    ['e3', "Le bon coup : tu développes calmement, sans prendre d5."]
]);

// Gambit dame accepté
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null],
    ['dxc4', "Il accepte le gambit : il prend le pion c4. Pas de panique, tu vas le reprendre."],
    ['Nf3', "Tu développes ; ça empêche aussi ...e5."],
    ['Nf6', null],
    ['e3', "Tu prépares Bxc4."],
    ['e6', null],
    ['Bxc4', "Tu reprends ton pion : le matériel est égal et ton fou est actif."],
    ['c5', "Il attaque ton centre (d4)."],
    ['O-O', null],
    ['a6', "Il prépare ...b5 pour chasser ton fou."]
]);

// Punir ...b5 dans le gambit accepté
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null], ['dxc4', null],
    ['e3', "Tu prépares Bxc4."],
    ['b5', "Il essaie de garder le pion avec ...b5."],
    ['a4', "Tu attaques sa chaîne de pions."],
    ['c6', "Il défend b5."],
    ['axb5', null],
    ['cxb5', "Il reprend… mais la grande diagonale est ouverte jusqu'à sa tour a8 !"],
    ['Qf3', "Ta dame attaque la tour a8 : tu gagnes du matériel."]
]);

// Slave
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null],
    ['c6', "La défense slave : il soutient d5 avec le pion c, et son fou c8 reste libre."],
    ['Nf3', null], ['Nf6', null],
    ['Nc3', "Tu attaques d5 encore une fois."],
    ['dxc4', "Il prend c4."],
    ['a4', "Tu empêches ...b5 (qui garderait le pion)."],
    ['Bf5', null],
    ['e3', "Tu prépares Bxc4."],
    ['e6', null],
    ['Bxc4', "Tu reprends ton pion. Position égale, avec un bon centre pour toi."]
]);

// Contre-gambit Albin et le piège de Lasker
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null],
    ['e5', "Le contre-gambit Albin : il donne un pion pour attaquer."],
    ['dxe5', "Tu prends le pion."],
    ['d4', "Son pion avance en d4 : il gêne ton développement (Nc3 et e3 deviennent difficiles)."],
    ['Nf3', "Le bon coup : tu développes et tu protèges e5."],
    ['Nc6', null],
    ['g3', "Tu prépares Bg2. Tu as un pion de plus : développe-toi, et rends-le si besoin."]
]);
ajouter('gambit-dame', [
    ['d4', null], ['d5', null], ['c4', null], ['e5', null], ['dxe5', null], ['d4', null],
    ['e3', "Une erreur : tu attaques le pion d4, mais ça ouvre des lignes vers ton roi."],
    ['Bb4+', "Échec !"],
    ['Bd2', "Tu bloques avec le fou."],
    ['dxe3', "Son pion prend e3 : il attaque ton fou d2 et le pion f2."],
    ['Bxb4', "Tu prends son fou… la gaffe !"],
    ['exf2+', "Échec : son pion prend f2."],
    ['Ke2', "Ton roi doit bouger."],
    ['fxg1=N+', "Le pion prend g1 et devient un CAVALIER, avec échec (une dame serait prise par ta tour). Tu vas perdre encore du matériel : c'est le piège de Lasker."]
]);

// Autres réponses à 1.d4
ajouter('gambit-dame', [
    ['d4', null],
    ['Nf6', "Il ne joue pas ...d5 tout de suite."],
    ['c4', "Tu prends de l'espace : même idée que le gambit dame."],
    ['e6', null],
    ['Nc3', "Tu développes et tu prépares e4."]
]);
ajouter('gambit-dame', [
    ['d4', null],
    ['g6', "Il prépare le fianchetto de son fou."],
    ['c4', null], ['Bg7', null],
    ['Nc3', null], ['d6', null],
    ['e4', "Tu prends tout le centre : trois pions (c4, d4, e4)."]
]);
