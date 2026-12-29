// =============================================================
//  explorateur.js
//  Quand tu bouges une pièce toi-même sur l'échiquier, ce fichier
//  demande à Stockfish si ton coup est bon, et le classe
//  (Brillant, Meilleur, Gaffe...) comme les coups de la partie.
//
//  Il a son propre Stockfish, pour ne pas attendre la fin de
//  l'analyse des parties qui tourne peut-être en même temps.
// =============================================================

import { Chess } from '../vendor/chess.js';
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


// Évalue la position AFFICHÉE (barre d'évaluation de la fiche).
// Si tu changes de position avant que ce soit fini, l'ancienne
// demande est oubliée : on ne calcule que la dernière.
let derniereDemande = null;

export function evaluerPourAffichage(fen, quandFini) {
    if (memoire[fen]) {
        quandFini(memoire[fen]);
        return;
    }
    derniereDemande = fen;
    file = file.then(async function () {
        if (derniereDemande !== fen && !memoire[fen]) {
            return;     // une autre position est demandée maintenant
        }
        const resultat = await evaluer(fen);
        quandFini(resultat);
    }).catch(function (erreur) {
        console.error('Barre d\'évaluation : analyse impossible', erreur);
        if (moteur) {
            moteur.arreter();
            moteur = null;
        }
    });
}


// Le meilleur coup dans une position déjà évaluée par Stockfish
// Renvoie { uci, san, de, a, couleur, suite } ou null (mat, pat...)
export function meilleurCoupDe(fen, evaluation) {
    return prochainCoup(fen, evaluation);
}


function prochainCoup(fen, evaluation) {
    if (!evaluation || !evaluation.lignes || evaluation.lignes.length === 0) {
        return null;
    }
    const pv = evaluation.lignes[0].pv;
    if (!pv || pv.length === 0) {
        return null;
    }

    const jeu = new Chess(fen);
    const couleur = jeu.turn();
    let premier = null;
    const suite = [];

    // On traduit les premiers coups de la suite en notation normale (Nf3...)
    for (let i = 0; i < pv.length && i < 5; i++) {
        const uci = pv[i];
        let m = null;
        try {
            m = jeu.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4, 5) || undefined });
        } catch (erreur) {
            break;
        }
        if (i === 0) {
            premier = m;
        } else {
            suite.push(m.san);
        }
    }

    if (premier === null) {
        return null;
    }
    return {
        uci: pv[0],
        san: premier.san,
        de: premier.from,
        a: premier.to,
        couleur: couleur,
        suite: suite
    };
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

        // Le prochain meilleur coup (la flèche jaune) :
        // ce que le camp qui a le trait devrait jouer maintenant
        coup.prochain = prochainCoup(coup.fenApres, apres);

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
