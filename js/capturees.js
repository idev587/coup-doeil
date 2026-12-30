// =============================================================
//  capturees.js
//  Les pièces capturées et l'avantage de matériel (« +1 », « +5 »),
//  comme sur chess.com : au-dessus et en dessous de l'échiquier.
//  Tout est calculé à partir de la position (le FEN), donc ça
//  marche partout : parties, fiches d'ouvertures, mode libre.
// =============================================================

import { imagePiece } from './echiquier.js';

// La valeur des pièces (pion = 1, cavalier = 3, fou = 3, tour = 5, dame = 9)
const VALEURS = { p: 1, n: 3, b: 3, r: 5, q: 9 };

// Combien de pièces de chaque sorte au début de la partie
const AU_DEPART = { p: 8, n: 2, b: 2, r: 2, q: 1 };

// L'ordre d'affichage : les pions d'abord, la dame à la fin
const ORDRE = ['p', 'n', 'b', 'r', 'q'];


// Compte les pièces de chaque couleur sur l'échiquier
function compterPieces(fen) {
    const compte = {
        w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
        b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }
    };
    const placement = fen.split(' ')[0];
    for (let i = 0; i < placement.length; i++) {
        const lettre = placement.charAt(i);
        const minuscule = lettre.toLowerCase();
        if (compte.w[minuscule] === undefined) {
            continue;       // un chiffre ou un « / »
        }
        if (lettre === minuscule) {
            compte.b[minuscule]++;
        } else {
            compte.w[minuscule]++;
        }
    }
    return compte;
}


// Les pièces qui manquent à une couleur (= capturées par l'autre)
function piecesManquantes(compte) {
    const manquantes = [];

    // Une pièce en trop (ex. 2 dames) vient d'un pion promu : ce pion n'a pas été capturé
    let promus = 0;
    for (let i = 1; i < ORDRE.length; i++) {
        const sorte = ORDRE[i];
        if (compte[sorte] > AU_DEPART[sorte]) {
            promus = promus + (compte[sorte] - AU_DEPART[sorte]);
        }
    }

    for (let i = 0; i < ORDRE.length; i++) {
        const sorte = ORDRE[i];
        let nombre = AU_DEPART[sorte] - compte[sorte];
        if (sorte === 'p') {
            nombre = nombre - promus;
        }
        for (let j = 0; j < nombre; j++) {
            manquantes.push(sorte);
        }
    }
    return manquantes;
}


// La valeur totale des pièces d'une couleur (sans le roi)
function valeurTotale(compte) {
    let total = 0;
    for (let i = 0; i < ORDRE.length; i++) {
        total = total + compte[ORDRE[i]] * VALEURS[ORDRE[i]];
    }
    return total;
}


// Renvoie :
//   prisesPar.w : les pièces noires capturées par les Blancs (ex. ['p', 'p', 'n'])
//   prisesPar.b : les pièces blanches capturées par les Noirs
//   avantage    : + = les Blancs ont plus de matériel, - = les Noirs
export function calculerCaptures(fen) {
    const compte = compterPieces(fen);
    return {
        prisesPar: {
            w: piecesManquantes(compte.b),
            b: piecesManquantes(compte.w)
        },
        avantage: valeurTotale(compte.w) - valeurTotale(compte.b)
    };
}


// Le HTML d'une rangée : les petites pièces capturées par « couleur »,
// puis « +N » si cette couleur a plus de matériel
export function htmlCaptures(fen, couleur) {
    const captures = calculerCaptures(fen);
    const prises = captures.prisesPar[couleur];

    // La couleur des pièces capturées = l'autre couleur
    let couleurPrises = 'b';
    if (couleur === 'b') {
        couleurPrises = 'w';
    }

    // Les pièces de même sorte se chevauchent (comme sur chess.com)
    let html = '<span class="captures">';
    let i = 0;
    while (i < prises.length) {
        const sorte = prises[i];
        html = html + '<span class="groupe-captures">';
        while (i < prises.length && prises[i] === sorte) {
            html = html + '<img class="piece-capturee" src="' + imagePiece(couleurPrises + sorte.toUpperCase()) + '" alt="" draggable="false">';
            i++;
        }
        html = html + '</span>';
    }

    // Le « +N » : seulement pour celui qui a plus de matériel
    let avantage = captures.avantage;
    if (couleur === 'b') {
        avantage = -avantage;
    }
    if (avantage > 0) {
        html = html + '<span class="avantage-materiel">+' + avantage + '</span>';
    }
    html = html + '</span>';
    return html;
}
