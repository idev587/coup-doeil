// =============================================================
//  echiquier.js
//  Dessine l'échiquier : cases, pièces, coup joué en couleur,
//  flèche du meilleur coup, pastille de la catégorie,
//  case choisie et petits points des coups possibles.
// =============================================================

import { CATEGORIES, iconeCategorie } from './categories.js';
import { etat } from './etat.js';

const COLONNES = 'abcdefgh';


// Une case ("e4") -> sa position à l'écran (x, y de 0 à 7)
export function positionCase(nomCase, orientation) {
    const colonne = COLONNES.indexOf(nomCase[0]);
    const rangee = parseInt(nomCase[1]) - 1;

    if (orientation === 'w') {
        return { x: colonne, y: 7 - rangee };
    }
    return { x: 7 - colonne, y: rangee };
}


// Le contraire : un point de l'écran (ex. le doigt) -> le nom de la case
export function caseSousLePoint(plateau, clientX, clientY, orientation) {
    const zone = plateau.getBoundingClientRect();
    const x = Math.floor(((clientX - zone.left) / zone.width) * 8);
    const y = Math.floor(((clientY - zone.top) / zone.height) * 8);

    if (x < 0 || x > 7 || y < 0 || y > 7) {
        return null;
    }
    if (orientation === 'w') {
        return COLONNES[x] + (8 - y);
    }
    return COLONNES[7 - x] + (y + 1);
}


// L'adresse de l'image d'une pièce (ex. "wN" = cavalier blanc)
export function imagePiece(code) {
    return 'img/pieces/' + etat.reglages.pieces + '/' + code + '.svg';
}


// Lit la 1re partie du FEN et donne la liste des pièces
function piecesDuFen(fen) {
    const pieces = [];
    const rangees = fen.split(' ')[0].split('/');

    for (let r = 0; r < 8; r++) {
        let colonne = 0;
        const texte = rangees[r];

        for (let i = 0; i < texte.length; i++) {
            const c = texte[i];

            if (c >= '1' && c <= '8') {
                colonne = colonne + parseInt(c);
            } else {
                let couleur = 'b';
                if (c === c.toUpperCase()) {
                    couleur = 'w';
                }
                pieces.push({
                    nomCase: COLONNES[colonne] + (8 - r),
                    image: couleur + c.toUpperCase()
                });
                colonne++;
            }
        }
    }

    return pieces;
}


// Les couleurs des flèches
export const COULEUR_FLECHE_MEILLEUR = '#2fd6a3';
export const COULEUR_FLECHE_PROCHAIN = '#ffc53d';


// Une flèche en forme de polygone (coordonnées de 0 à 800)
function dessinerFleche(de, a, orientation, couleur) {
    const p1 = positionCase(de, orientation);
    const p2 = positionCase(a, orientation);

    const x1 = p1.x * 100 + 50;
    const y1 = p1.y * 100 + 50;
    const x2 = p2.x * 100 + 50;
    const y2 = p2.y * 100 + 50;

    const longueur = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
    const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;

    const corps = 13;       // demi-largeur du trait
    const tete = 30;        // demi-largeur de la pointe
    const longTete = 42;    // longueur de la pointe
    const debut = 18;       // on part un peu après le centre de la case
    const fin = longueur - 8;

    const points = [
        debut + ',' + (-corps),
        (fin - longTete) + ',' + (-corps),
        (fin - longTete) + ',' + (-tete),
        fin + ',0',
        (fin - longTete) + ',' + tete,
        (fin - longTete) + ',' + corps,
        debut + ',' + corps
    ].join(' ');

    return '<polygon class="fleche" points="' + points + '" fill="' + couleur + '" opacity="0.92" stroke="rgba(0,0,0,0.3)" stroke-width="3" stroke-linejoin="round" filter="url(#ombre-fleche)" '
        + 'transform="translate(' + x1 + ',' + y1 + ') rotate(' + angle + ')" />';
}


// options : {
//   fen, orientation,
//   de, a, categorie       -> le dernier coup joué
//   fleche: { de, a }      -> la flèche verte du meilleur coup
//   flecheProchain: { de, a } -> la flèche jaune du prochain meilleur coup
//   selection              -> la case choisie (ex. "e2")
//   cibles: [{ nomCase, prise }]  -> les coups possibles de la pièce choisie
//   animer: { de, a }      -> fait glisser la pièce de "de" vers "a"
// }
export function dessinerEchiquier(conteneur, options) {
    const orientation = options.orientation || 'w';
    let html = '';

    // 1) Les 64 cases
    for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
            let classe = 'case';
            if ((x + y) % 2 === 0) {
                classe = classe + ' case-claire';
            } else {
                classe = classe + ' case-foncee';
            }

            // Coordonnées sur le bord (lettres en bas, chiffres à gauche)
            let etiquettes = '';
            let colonne = COLONNES[x];
            let rangee = 8 - y;
            if (orientation === 'b') {
                colonne = COLONNES[7 - x];
                rangee = y + 1;
            }
            if (x === 0) {
                etiquettes = etiquettes + '<span class="coord coord-rangee">' + rangee + '</span>';
            }
            if (y === 7) {
                etiquettes = etiquettes + '<span class="coord coord-colonne">' + colonne + '</span>';
            }

            html = html + '<div class="' + classe + '">' + etiquettes + '</div>';
        }
    }

    // 2) Le dernier coup joué, en couleur
    let couleurCoup = '#f6e35a';
    if (options.categorie && CATEGORIES[options.categorie]) {
        couleurCoup = CATEGORIES[options.categorie].couleur;
    }

    if (options.de && options.a) {
        const cases = [options.de, options.a];
        for (let i = 0; i < cases.length; i++) {
            const p = positionCase(cases[i], orientation);
            html = html + '<div class="surbrillance" style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5)
                + '%;background:' + couleurCoup + '"></div>';
        }
    }

    // 3) La case choisie
    if (options.selection) {
        const p = positionCase(options.selection, orientation);
        html = html + '<div class="case-choisie" style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5) + '%"></div>';
    }

    // 4) Les pièces (d'abord la pièce mangée, qui disparaît en douceur)
    if (options.animer && options.animer.prise && options.animer.a) {
        const p = positionCase(options.animer.a, orientation);
        html = html + '<img class="piece piece-mangee" alt="" draggable="false" src="' + imagePiece(options.animer.prise) + '" '
            + 'style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5) + '%">';
    }

    const pieces = piecesDuFen(options.fen);
    for (let i = 0; i < pieces.length; i++) {
        const p = positionCase(pieces[i].nomCase, orientation);
        let classe = 'piece';
        if (options.selection === pieces[i].nomCase && options.enTrainDeGlisser) {
            classe = classe + ' piece-fantome';
        }
        html = html + '<img class="' + classe + '" alt="" draggable="false" data-case="' + pieces[i].nomCase + '" '
            + 'src="' + imagePiece(pieces[i].image) + '" '
            + 'style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5) + '%">';
    }

    // 5) Les coups possibles (petits points)
    if (options.cibles) {
        for (let i = 0; i < options.cibles.length; i++) {
            const cible = options.cibles[i];
            const p = positionCase(cible.nomCase, orientation);
            let classe = 'cible';
            if (cible.prise) {
                classe = 'cible cible-prise';
            }
            html = html + '<div class="' + classe + '" style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5) + '%"></div>';
        }
    }

    // 6) Les flèches
    //    - bleue-verte : le meilleur coup qu'on aurait pu jouer
    //    - jaune       : le prochain meilleur coup (mode variante)
    const fleches = [];
    if (options.flecheProchain && options.flecheProchain.de && options.flecheProchain.a) {
        fleches.push({ de: options.flecheProchain.de, a: options.flecheProchain.a, couleur: COULEUR_FLECHE_PROCHAIN });
    }
    if (options.fleche && options.fleche.de && options.fleche.a) {
        fleches.push({ de: options.fleche.de, a: options.fleche.a, couleur: COULEUR_FLECHE_MEILLEUR });
    }
    if (fleches.length > 0) {
        html = html + '<svg class="fleches" viewBox="0 0 800 800">'
            + '<defs><filter id="ombre-fleche" x="-20%" y="-20%" width="140%" height="140%">'
            + '<feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity="0.35"/></filter></defs>';
        for (let i = 0; i < fleches.length; i++) {
            html = html + dessinerFleche(fleches[i].de, fleches[i].a, orientation, fleches[i].couleur);
        }
        html = html + '</svg>';
    }

    // 7) La pastille de la catégorie sur la case d'arrivée
    if (options.a && options.categorie && CATEGORIES[options.categorie]) {
        const p = positionCase(options.a, orientation);

        // Coin en haut à droite de la case, sans sortir de l'échiquier
        let decalageX = -60;
        let decalageY = -40;
        if (p.x === 7) {
            decalageX = -100;
        }
        if (p.y === 0) {
            decalageY = 0;
        }
        html = html + '<span class="pastille-plateau" style="left:' + ((p.x + 1) * 12.5) + '%;top:' + (p.y * 12.5)
            + '%;--dx:' + decalageX + '%;--dy:' + decalageY + '%">' + iconeCategorie(options.categorie, 40) + '</span>';
    }

    // 7 bis) Un petit éclat de lumière pour un coup brillant ou excellent
    if (options.animer && options.animer.eclat && options.a) {
        const p = positionCase(options.a, orientation);
        const couleur = CATEGORIES[options.animer.eclat].couleur;
        let rayons = '';
        for (let i = 0; i < 8; i++) {
            rayons = rayons + '<i style="--angle:' + (i * 45) + 'deg"></i>';
        }
        html = html + '<div class="eclat" style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5) + '%;--c:' + couleur + '">' + rayons + '</div>';
    }

    conteneur.innerHTML = html;

    // 8) Animation : la pièce part de sa case de départ et glisse
    if (options.animer && options.animer.de && options.animer.a) {
        const piece = conteneur.querySelector('img.piece[data-case="' + options.animer.a + '"]');
        if (piece) {
            const depart = positionCase(options.animer.de, orientation);
            const arrivee = positionCase(options.animer.a, orientation);
            const dx = (depart.x - arrivee.x) * 100;
            const dy = (depart.y - arrivee.y) * 100;

            piece.style.transition = 'none';
            piece.style.transform = 'translate(' + dx + '%, ' + dy + '%)';
            piece.getBoundingClientRect();     // force le navigateur à placer la pièce au départ
            piece.style.transition = 'transform 0.2s cubic-bezier(0.25, 0.8, 0.3, 1)';
            piece.style.transform = 'translate(0, 0)';
        }
    }
}
