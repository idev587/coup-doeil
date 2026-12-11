// =============================================================
//  echiquier.js
//  Dessine l'échiquier : cases, pièces, coup joué en couleur,
//  flèche du meilleur coup et pastille de la catégorie.
// =============================================================

import { CATEGORIES } from './categories.js';

const COLONNES = 'abcdefgh';


// Une case ("e4") -> sa position à l'écran (x, y de 0 à 7)
function positionCase(nomCase, orientation) {
    const colonne = COLONNES.indexOf(nomCase[0]);
    const rangee = parseInt(nomCase[1]) - 1;

    if (orientation === 'w') {
        return { x: colonne, y: 7 - rangee };
    }
    return { x: 7 - colonne, y: rangee };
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

    const corps = 11;       // demi-largeur du trait
    const tete = 26;        // demi-largeur de la pointe
    const longTete = 38;    // longueur de la pointe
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

    return '<polygon points="' + points + '" fill="' + couleur + '" opacity="0.85" '
        + 'transform="translate(' + x1 + ',' + y1 + ') rotate(' + angle + ')" />';
}


// options : { fen, orientation, de, a, categorie, fleche: { de, a } }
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
    let couleurCoup = 'rgba(255, 214, 102, 0.55)';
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

    // 3) Les pièces
    const pieces = piecesDuFen(options.fen);
    for (let i = 0; i < pieces.length; i++) {
        const p = positionCase(pieces[i].nomCase, orientation);
        html = html + '<img class="piece" alt="" draggable="false" src="img/pieces/' + pieces[i].image + '.svg" '
            + 'style="left:' + (p.x * 12.5) + '%;top:' + (p.y * 12.5) + '%">';
    }

    // 4) La flèche du meilleur coup
    if (options.fleche && options.fleche.de && options.fleche.a) {
        html = html + '<svg class="fleches" viewBox="0 0 800 800">'
            + dessinerFleche(options.fleche.de, options.fleche.a, orientation, '#2fd6a3')
            + '</svg>';
    }

    // 5) La pastille de la catégorie sur la case d'arrivée
    if (options.a && options.categorie && CATEGORIES[options.categorie]) {
        const info = CATEGORIES[options.categorie];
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
            + '%;background:' + info.couleur + ';--dx:' + decalageX + '%;--dy:' + decalageY + '%">' + info.symbole + '</span>';
    }

    conteneur.innerHTML = html;
}
