// =============================================================
//  graphiques.js
//  Les graphiques en SVG (dessinés à la main, sans librairie) :
//    - la courbe d'évaluation de la partie
//    - le temps passé sur chaque coup
//    - la tendance de ta précision
// =============================================================

import { CATEGORIES, MARQUANTES } from './categories.js';
import { chancesBlancs } from './analyse.js';


// -------------------------------------------------------------
//  Courbe d'évaluation : la zone claire = avantage des Blancs
// -------------------------------------------------------------
export function grapheEval(evals, coups, plyCourant) {
    const largeur = 600;
    const hauteur = 130;
    const n = Math.max(1, evals.length - 1);

    function xDe(i) {
        return (i / n) * largeur;
    }
    function yDe(ev) {
        return hauteur - (chancesBlancs(ev) / 100) * hauteur;
    }

    // La zone blanche
    let chemin = 'M 0 ' + hauteur;
    for (let i = 0; i < evals.length; i++) {
        chemin = chemin + ' L ' + xDe(i).toFixed(1) + ' ' + yDe(evals[i]).toFixed(1);
    }
    chemin = chemin + ' L ' + largeur + ' ' + hauteur + ' Z';

    // La ligne du haut de la zone
    let ligne = '';
    for (let i = 0; i < evals.length; i++) {
        if (i === 0) {
            ligne = 'M ';
        } else {
            ligne = ligne + ' L ';
        }
        ligne = ligne + xDe(i).toFixed(1) + ' ' + yDe(evals[i]).toFixed(1);
    }

    // Les points des coups marquants
    let points = '';
    for (let i = 0; i < coups.length; i++) {
        const categorie = coups[i].categorie;
        if (MARQUANTES.indexOf(categorie) !== -1) {
            points = points + '<circle cx="' + xDe(i + 1).toFixed(1) + '" cy="' + yDe(evals[i + 1]).toFixed(1)
                + '" r="5" fill="' + CATEGORIES[categorie].couleur + '" stroke="#0b0e15" stroke-width="2" />';
        }
    }

    const xCurseur = xDe(plyCourant).toFixed(1);

    return '<svg class="graphe-eval" viewBox="0 0 ' + largeur + ' ' + hauteur + '" preserveAspectRatio="none" data-n="' + n + '">'
        + '<rect x="0" y="0" width="' + largeur + '" height="' + hauteur + '" fill="#1b2130" />'
        + '<path d="' + chemin + '" fill="#e9edf6" />'
        + '<path d="' + ligne + '" fill="none" stroke="#b9c3da" stroke-width="1.5" vector-effect="non-scaling-stroke" />'
        + '<line x1="0" y1="' + (hauteur / 2) + '" x2="' + largeur + '" y2="' + (hauteur / 2) + '" stroke="#7d879c" stroke-width="1" stroke-dasharray="4 4" vector-effect="non-scaling-stroke" />'
        + '<line x1="' + xCurseur + '" y1="0" x2="' + xCurseur + '" y2="' + hauteur + '" stroke="#8b7bff" stroke-width="2" vector-effect="non-scaling-stroke" />'
        + points
        + '</svg>';
}


// -------------------------------------------------------------
//  Temps par coup : tes barres en haut, l'adversaire en bas
// -------------------------------------------------------------
export function grapheTemps(coups, couleurJoueur) {
    const largeur = 600;
    const hauteur = 180;
    const milieu = hauteur / 2;

    let maximum = 1;
    let nbCoupsComplets = 0;
    for (let i = 0; i < coups.length; i++) {
        if (coups[i].temps !== null && coups[i].temps > maximum) {
            maximum = coups[i].temps;
        }
    }
    nbCoupsComplets = Math.ceil(coups.length / 2);

    const pas = largeur / Math.max(1, nbCoupsComplets);
    const largeurBarre = Math.max(2, pas * 0.7);
    let barres = '';

    for (let i = 0; i < coups.length; i++) {
        const coup = coups[i];
        if (coup.temps === null) {
            continue;
        }

        const numero = Math.floor(i / 2);
        const x = numero * pas + (pas - largeurBarre) / 2;
        const h = Math.max(1.5, (coup.temps / maximum) * (milieu - 6));

        if (coup.couleur === couleurJoueur) {
            const couleur = CATEGORIES[coup.categorie] ? CATEGORIES[coup.categorie].couleur : '#8b7bff';
            barres = barres + '<rect class="barre-temps" data-ply="' + (i + 1) + '" x="' + x.toFixed(1) + '" y="' + (milieu - h).toFixed(1)
                + '" width="' + largeurBarre.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="' + couleur + '"><title>'
                + coup.san + ' : ' + coup.temps + ' s</title></rect>';
        } else {
            barres = barres + '<rect class="barre-temps" data-ply="' + (i + 1) + '" x="' + x.toFixed(1) + '" y="' + milieu
                + '" width="' + largeurBarre.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="#4a5368"><title>'
                + coup.san + ' : ' + coup.temps + ' s</title></rect>';
        }
    }

    return '<svg class="graphe-temps" viewBox="0 0 ' + largeur + ' ' + hauteur + '" preserveAspectRatio="none">'
        + '<line x1="0" y1="' + milieu + '" x2="' + largeur + '" y2="' + milieu + '" stroke="#3a4255" stroke-width="1" vector-effect="non-scaling-stroke" />'
        + barres
        + '</svg>'
        + '<div class="legende-temps"><span>Toi ↑</span><span>max ' + formaterDuree(maximum) + '</span><span>Adversaire ↓</span></div>';
}


// -------------------------------------------------------------
//  Tendance : une valeur par partie (ex. ta précision)
//  points : [{ valeur, etiquette, lien }]
// -------------------------------------------------------------
export function grapheTendance(points) {
    const largeur = 600;
    const hauteur = 170;
    const marge = 14;

    if (points.length === 0) {
        return '';
    }

    let mini = 100;
    let maxi = 0;
    for (let i = 0; i < points.length; i++) {
        mini = Math.min(mini, points[i].valeur);
        maxi = Math.max(maxi, points[i].valeur);
    }
    mini = Math.max(0, Math.floor((mini - 5) / 10) * 10);
    maxi = Math.min(100, Math.ceil((maxi + 5) / 10) * 10);
    if (maxi - mini < 20) {
        mini = Math.max(0, maxi - 20);
    }

    function xDe(i) {
        if (points.length === 1) {
            return largeur / 2;
        }
        return marge + (i / (points.length - 1)) * (largeur - 2 * marge);
    }
    function yDe(v) {
        return marge + (1 - (v - mini) / (maxi - mini)) * (hauteur - 2 * marge);
    }

    let ligne = '';
    let zone = 'M ' + xDe(0).toFixed(1) + ' ' + (hauteur - marge);
    let cercles = '';

    for (let i = 0; i < points.length; i++) {
        const x = xDe(i).toFixed(1);
        const y = yDe(points[i].valeur).toFixed(1);
        if (i === 0) {
            ligne = 'M ' + x + ' ' + y;
        } else {
            ligne = ligne + ' L ' + x + ' ' + y;
        }
        zone = zone + ' L ' + x + ' ' + y;
        cercles = cercles + '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="#0b0e15" stroke="#9d8cff" stroke-width="2.5"><title>'
            + points[i].etiquette + ' : ' + points[i].valeur + '</title></circle>';
    }
    zone = zone + ' L ' + xDe(points.length - 1).toFixed(1) + ' ' + (hauteur - marge) + ' Z';

    // Lignes de repère
    let reperes = '';
    for (let v = mini; v <= maxi; v = v + 10) {
        const y = yDe(v).toFixed(1);
        reperes = reperes + '<line x1="0" y1="' + y + '" x2="' + largeur + '" y2="' + y + '" stroke="#262d3d" stroke-width="1" vector-effect="non-scaling-stroke" />'
            + '<text x="2" y="' + (parseFloat(y) - 3) + '" fill="#6b7489" font-size="10">' + v + '</text>';
    }

    return '<svg class="graphe-tendance" viewBox="0 0 ' + largeur + ' ' + hauteur + '">'
        + '<defs><linearGradient id="degradeTendance" x1="0" y1="0" x2="0" y2="1">'
        + '<stop offset="0%" stop-color="#8b7bff" stop-opacity="0.45" />'
        + '<stop offset="100%" stop-color="#22d3ee" stop-opacity="0" />'
        + '</linearGradient></defs>'
        + reperes
        + '<path d="' + zone + '" fill="url(#degradeTendance)" />'
        + '<path d="' + ligne + '" fill="none" stroke="#9d8cff" stroke-width="2.5" stroke-linejoin="round" />'
        + cercles
        + '</svg>';
}


// -------------------------------------------------------------
//  Barres horizontales (HTML)
//  lignes : [{ nom, valeur, texte, couleur }]
// -------------------------------------------------------------
export function barresHorizontales(lignes) {
    let maximum = 0;
    for (let i = 0; i < lignes.length; i++) {
        maximum = Math.max(maximum, lignes[i].valeur);
    }
    if (maximum === 0) {
        maximum = 1;
    }

    let html = '<div class="barres">';
    for (let i = 0; i < lignes.length; i++) {
        const l = lignes[i];
        const pourcentage = (l.valeur / maximum) * 100;
        html = html + '<div class="barre-ligne">'
            + '<span class="barre-nom">' + l.nom + '</span>'
            + '<span class="barre-piste"><span class="barre-remplie" style="width:' + pourcentage.toFixed(1) + '%;background:' + (l.couleur || 'var(--degrade)') + '"></span></span>'
            + '<span class="barre-valeur">' + l.texte + '</span>'
            + '</div>';
    }
    html = html + '</div>';

    return html;
}


export function formaterDuree(secondes) {
    if (secondes === null || secondes === undefined) {
        return '–';
    }
    if (secondes < 60) {
        if (secondes < 10) {
            return secondes.toFixed(1) + ' s';
        }
        return Math.round(secondes) + ' s';
    }
    const minutes = Math.floor(secondes / 60);
    const reste = Math.round(secondes % 60);
    if (reste === 0) {
        return minutes + ' min';
    }
    return minutes + ' min ' + reste;
}


// Horloge "3:05" ou "0:09.4"
export function formaterHorloge(secondes) {
    if (secondes === null || secondes === undefined) {
        return '';
    }
    const minutes = Math.floor(secondes / 60);
    let reste = secondes - minutes * 60;
    if (minutes === 0 && reste < 20) {
        return '0:' + (reste < 10 ? '0' : '') + reste.toFixed(1);
    }
    reste = Math.floor(reste);
    return minutes + ':' + (reste < 10 ? '0' : '') + reste;
}
