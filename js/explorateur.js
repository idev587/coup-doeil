// =============================================================
//  explorateur.js
//  Quand tu bouges une pièce toi-même sur l'échiquier, ce fichier
//  demande à Stockfish si ton coup est bon, et le classe
//  (Brillant, Meilleur, Gaffe...) comme les coups de la partie.
//
//  Il a son propre Stockfish, pour ne pas attendre la fin de
//  l'analyse des parties qui tourne peut-être en même temps.
// =============================================================

import { Moteur } from './moteur.js';
import { evaluerPosition, classerCoup } from './analyse.js';
import { chercherPosition } from './livre.js';


const PROFONDEUR = 16;
const DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w';

let moteur = null;
let file = Promise.resolve();       // les coups sont analysés un après l'autre
const memoire = {};                 // position déjà évaluée -> résultat


async function evaluer(fen) {
    if (memoire[fen]) {
        return memoire[fen];
    }
    if (!moteur) {
        moteur = new Moteur();
    }
    const resultat = await evaluerPosition(moteur, fen, PROFONDEUR);
    memoire[fen] = resultat;
    return resultat;
}


// Évalue juste une position (ex. pour la flèche du meilleur coup)
export function evaluerSeule(fen, quandFini) {
    file = file.then(async function () {
        const resultat = await evaluer(fen);
        quandFini(resultat);
    }).catch(function (erreur) {
        console.error(erreur);
    });
}


// coup       : { san, uci, de, a, couleur, prise, nbLegaux, fenAvant, fenApres }
// precedent  : le coup d'avant (ou null)
// encoreUtile: fonction qui dit si ça vaut encore la peine (ex. variante abandonnée)
// quandFini  : fonction appelée quand le coup est classé
export function analyserCoupEssaye(coup, precedent, encoreUtile, quandFini) {
    file = file.then(async function () {
        if (!encoreUtile()) {
            coup.enCours = false;
            return;
        }

        const avant = await evaluer(coup.fenAvant);
        const apres = await evaluer(coup.fenApres);

        // Théorie : la position d'avant ET celle d'après sont connues
        const livreAvant = chercherPosition(coup.fenAvant);
        const livreApres = chercherPosition(coup.fenApres);
        const estDepart = coup.fenAvant.indexOf(DEPART) === 0;
        const estTheorie = livreApres !== null && (livreAvant !== null || estDepart);

        let ouverture = null;
        if (livreApres && livreApres.nom) {
            ouverture = livreApres.nom;
        }

        const resultat = classerCoup({
            coup: coup,
            fenAvant: coup.fenAvant,
            fenApres: coup.fenApres,
            avant: avant,
            apres: apres,
            precedent: precedent,
            estTheorie: estTheorie,
            ouverture: ouverture
        });

        for (const cle in resultat) {
            coup[cle] = resultat[cle];
        }
        coup.enCours = false;
        quandFini(coup);

    }).catch(function (erreur) {
        console.error('Coup essayé : analyse impossible', erreur);
        coup.enCours = false;
        coup.echec = true;
        if (moteur) {
            moteur.arreter();
            moteur = null;
        }
        quandFini(coup);
    });
}
