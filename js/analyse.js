// =============================================================
//  analyse.js
//  Le cœur du projet : analyse une partie coup par coup.
//
//  Le chemin, de A à Z :
//    1. Lire le PGN (les coups + les horloges)
//    2. Rejouer la partie avec chess.js pour avoir chaque position
//    3. Demander à Stockfish l'évaluation de chaque position
//    4. Pour chaque coup : comparer "avant" et "après" -> catégorie
//    5. Calculer la précision (%) de chaque joueur
//    6. Écrire une explication simple pour chaque coup
// =============================================================

import { Chess } from '../vendor/chess.js';
import { lirePgn, lireCadence } from './pgn.js';
import { chercherPosition } from './livre.js';
import { decouperOuverture, traduireVariante } from './ouvertures-fr.js';


export const VERSION_ANALYSE = 4;

const VALEURS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NOMS_PIECES = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' };
const TA_PIECE = { p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' };


// -------------------------------------------------------------
//  1) Outils pour les évaluations
//  Une évaluation est toujours du point de vue des Blancs :
//     { t: 'cp',  v: 35 }   -> +0.35 pion pour les Blancs
//     { t: 'mat', v: 3 }    -> les Blancs font mat en 3
//     { t: 'mat', v: -2 }   -> les Noirs font mat en 2
//     { t: 'mat', v: 0, g: 'w' } -> c'est mat, les Blancs ont gagné
// -------------------------------------------------------------

// Chances de gain des Blancs, de 0 à 100 (formule publique de lichess)
export function chancesBlancs(ev) {
    if (ev.t === 'mat') {
        if (ev.v > 0) {
            return 100;
        }
        if (ev.v < 0) {
            return 0;
        }
        if (ev.g === 'w') {
            return 100;
        }
        return 0;
    }

    const cp = Math.max(-1500, Math.min(1500, ev.v));
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}


// Chances de gain pour une couleur ('w' ou 'b')
function chancesPour(ev, couleur) {
    const blancs = chancesBlancs(ev);

    if (couleur === 'w') {
        return blancs;
    }
    return 100 - blancs;
}


// Stockfish donne le score du point de vue de celui qui joue.
// On le remet du point de vue des Blancs.
function versBlancs(ligne, trait) {
    let signe = 1;
    if (trait === 'b') {
        signe = -1;
    }

    if (ligne.type === 'mate') {
        return { t: 'mat', v: ligne.valeur * signe };
    }
    return { t: 'cp', v: ligne.valeur * signe };
}


// Texte de l'évaluation : "+1.2", "-0.4", "M3", "-M2", "1-0"
export function texteEval(ev) {
    if (ev.t === 'mat') {
        if (ev.v === 0) {
            if (ev.g === 'w') {
                return '1-0';
            }
            return '0-1';
        }
        if (ev.v > 0) {
            return 'M' + ev.v;
        }
        return '-M' + (-ev.v);
    }

    const pions = ev.v / 100;
    if (pions > 0) {
        return '+' + pions.toFixed(1);
    }
    return pions.toFixed(1);
}


// Même chose, mais du point de vue du joueur (pour les explications)
function texteEvalPour(ev, couleur) {
    if (couleur === 'w') {
        return texteEval(ev);
    }
    const inverse = { t: ev.t, v: -ev.v };
    if (ev.g === 'w') {
        inverse.g = 'b';
    }
    if (ev.g === 'b') {
        inverse.g = 'w';
    }
    return texteEval(inverse);
}


// Nombre de coups avant le mat pour "couleur" (null s'il n'y en a pas)
function matPour(ev, couleur) {
    if (ev.t !== 'mat' || ev.v === 0) {
        return null;
    }
    if (couleur === 'w' && ev.v > 0) {
        return ev.v;
    }
    if (couleur === 'b' && ev.v < 0) {
        return -ev.v;
    }
    return null;
}


// -------------------------------------------------------------
//  2) Outils pour le matériel
// -------------------------------------------------------------

// Matériel de "couleur" moins celui de l'adversaire (en pions)
function bilanMateriel(jeu, couleur) {
    const plateau = jeu.board();
    let total = 0;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = plateau[r][c];
            if (piece) {
                if (piece.color === couleur) {
                    total = total + VALEURS[piece.type];
                } else {
                    total = total - VALEURS[piece.type];
                }
            }
        }
    }

    return total;
}


// Rejoue une ligne du moteur (pv) et donne le bilan après chaque demi-coup
function bilansDeLigne(fen, pv, couleur, maximum) {
    const jeu = new Chess(fen);
    const bilans = [];

    for (let k = 0; k < pv.length && k < maximum; k++) {
        try {
            jeu.move(uciVersObjet(pv[k]));
        } catch (erreur) {
            break;
        }
        bilans.push(bilanMateriel(jeu, couleur));
    }

    return bilans;
}


function uciVersObjet(uci) {
    const objet = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
    if (uci.length > 4) {
        objet.promotion = uci[4];
    }
    return objet;
}


// "g1f3" -> "Nf3" dans la position donnée
export function uciVersSan(fen, uci) {
    if (!uci) {
        return '';
    }
    try {
        const jeu = new Chess(fen);
        return jeu.move(uciVersObjet(uci)).san;
    } catch (erreur) {
        return uci;
    }
}


// Nombre de pièces (sans pions ni rois) : sert à savoir si on est en finale
function nbPieces(jeu) {
    const plateau = jeu.board();
    let total = 0;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = plateau[r][c];
            if (piece && piece.type !== 'p' && piece.type !== 'k') {
                total++;
            }
        }
    }

    return total;
}


function phaseDeLaPartie(fen) {
    const jeu = new Chess(fen);
    const numeroCoup = parseInt(fen.split(' ')[5]);

    if (nbPieces(jeu) <= 6) {
        return 'finale';
    }
    if (numeroCoup <= 12) {
        return 'ouverture';
    }
    return 'milieu';
}


// "ta dame", "un pion", "une pièce" selon la quantité perdue
function decrireMateriel(quantite, typePiece) {
    if (typePiece && VALEURS[typePiece] >= quantite - 1 && typePiece !== 'p') {
        if (typePiece === 'q') {
            return 'ta dame';
        }
        if (typePiece === 'r') {
            return 'une tour';
        }
        return 'un ' + NOMS_PIECES[typePiece];
    }
    if (quantite >= 9) {
        return "l'équivalent d'une dame";
    }
    if (quantite >= 5) {
        return "l'équivalent d'une tour";
    }
    if (quantite >= 3) {
        return 'une pièce';
    }
    if (quantite === 2) {
        return 'la qualité';
    }
    return 'un pion';
}


function decrireGain(quantite, typePiece) {
    if (typePiece === 'q' && quantite >= 7) {
        return 'gagner la dame';
    }
    if (typePiece === 'r' && quantite >= 4) {
        return 'gagner une tour';
    }
    if (quantite >= 3) {
        return 'gagner une pièce';
    }
    if (quantite === 2) {
        return 'gagner la qualité';
    }
    return 'gagner un pion';
}


// -------------------------------------------------------------
//  3) Précision (%)
//
//  La formule de chess.com est secrète. Celle-ci a été CALIBRÉE
//  sur 115 vraies parties chess.com (228 joueurs, de 100 à 1000 elo)
//  dont on connaît la précision officielle :
//     - erreur moyenne : environ 4,6 points (testé sur des parties
//       qui n'ont pas servi au calibrage)
//     - l'ancienne formule (celle de lichess) se trompait de ~10 points
//
//  Le calcul, en 2 étapes :
//    1. Chaque coup reçoit un score selon la perte L (en % de
//       chances de gagner) :  score = 100 × e^(-(L / 12,5)^2,1)
//          L = 0   -> 100      L = 5  -> 85
//          L = 10  -> 53       L = 20 -> 7
//    2. Précision de la partie = -69,16 + 1,6452 × (moyenne des scores)
//       bornée entre 0 et 100
// -------------------------------------------------------------

const PRECISION_TAU = 12.5;
const PRECISION_PUISSANCE = 2.1;
const PRECISION_A = -69.16;
const PRECISION_B = 1.6452;


// perte : de 0 à 1 (ex. 0.05 = 5 % de chances de gagner perdues)
function scoreDuCoup(perte) {
    const L = perte * 100;
    return 100 * Math.exp(-Math.pow(L / PRECISION_TAU, PRECISION_PUISSANCE));
}


function borner(valeur) {
    return Math.max(0, Math.min(100, valeur));
}


// Précision d'UN coup (pour l'afficher et pour les stats par phase)
function precisionCoup(perte) {
    return borner(PRECISION_A + PRECISION_B * scoreDuCoup(perte));
}


// Précision de chaque joueur pour toute la partie
function precisionDesJoueurs(coups) {
    const resultat = {};
    const couleurs = ['w', 'b'];

    for (let k = 0; k < couleurs.length; k++) {
        const couleur = couleurs[k];
        let somme = 0;
        let nombre = 0;

        for (let i = 0; i < coups.length; i++) {
            if (coups[i].couleur !== couleur) {
                continue;
            }
            somme = somme + scoreDuCoup(coups[i].perte);
            nombre++;
        }

        if (nombre === 0) {
            resultat[couleur] = null;
        } else {
            const moyenne = somme / nombre;
            resultat[couleur] = Math.round(borner(PRECISION_A + PRECISION_B * moyenne) * 10) / 10;
        }
    }

    return resultat;
}


// -------------------------------------------------------------
//  4) Les explications en mots
// -------------------------------------------------------------

function expliquerFaute(infos) {
    const coup = infos.coup;
    const meilleurSan = infos.meilleurSan;

    // a) Le coup permet à l'adversaire de faire mat
    if (infos.matSubi !== null && infos.matSubiAvant === null) {
        if (infos.matSubi === 1) {
            return {
                type: 'mat_permis',
                texte: "Ce coup laisse l'adversaire faire mat tout de suite avec " + infos.reponseSan + '.'
            };
        }
        return {
            type: 'mat_permis',
            texte: "Ce coup permet à l'adversaire de faire mat en " + infos.matSubi + ' (ça commence par ' + infos.reponseSan + ').'
        };
    }

    // b) On avait un mat et on l'a raté
    if (infos.matAvant !== null && infos.matApres === null) {
        if (infos.matAvant === 1) {
            return { type: 'mat_rate', texte: 'Tu avais un mat en 1 avec ' + meilleurSan + ' !' };
        }
        return { type: 'mat_rate', texte: 'Tu avais un mat en ' + infos.matAvant + ' qui commence par ' + meilleurSan + '.' };
    }

    // c) Le coup perd du matériel
    if (infos.perteMateriel >= 1 && infos.reponseEstPrise) {
        let debut = '';
        if (infos.categorie === 'rate') {
            debut = "L'adversaire venait de faire une erreur, mais ";
        }
        const quoi = decrireMateriel(infos.perteMateriel, infos.piecePrise);
        let texte = 'Après ' + infos.reponseSan + ', tu perds ' + quoi + '.';
        if (infos.piecePrise && infos.piecePrise !== 'p' && infos.caseprise) {
            let pris = 'pris';
            if (infos.piecePrise === 'r' || infos.piecePrise === 'q') {
                pris = 'prise';
            }
            const laPiece = TA_PIECE[infos.piecePrise];
            texte = laPiece.charAt(0).toUpperCase() + laPiece.slice(1) + ' en ' + infos.caseprise
                + ' peut être ' + pris + ' : après ' + infos.reponseSan + ', tu perds ' + quoi + '.';
        }
        if (debut !== '') {
            texte = debut + texte.charAt(0).toLowerCase() + texte.slice(1);
        }
        return { type: 'piece_en_prise', texte: texte + ' Le meilleur coup était ' + meilleurSan + '.' };
    }

    // d) On pouvait gagner du matériel
    if (infos.gainPossible >= 2 && infos.gainJoue < 1) {
        let texte = 'Tu pouvais ' + decrireGain(infos.gainPossible, infos.pieceGagnable) + ' avec ' + meilleurSan + '.';
        if (infos.categorie === 'rate') {
            texte = "L'adversaire venait de faire une erreur : tu pouvais "
                + decrireGain(infos.gainPossible, infos.pieceGagnable) + ' avec ' + meilleurSan + '.';
        }
        return { type: 'materiel_rate', texte: texte };
    }

    // e) Occasion ratée (sans matériel en jeu)
    if (infos.categorie === 'rate') {
        return {
            type: 'occasion',
            texte: "L'adversaire venait de faire une erreur et tu n'en as pas profité. " + meilleurSan
                + ' te donnait un gros avantage (' + infos.evalMeilleur + ' pour toi, au lieu de ' + infos.evalApres + ').'
        };
    }

    // f) Erreur de position (rien de concret à nommer)
    return {
        type: 'positionnel',
        texte: 'Le meilleur coup était ' + meilleurSan + '. Avec ton coup, l\'évaluation passe de '
            + infos.evalMeilleur + ' à ' + infos.evalApres + ' pour toi.'
    };
}


function expliquerBonCoup(infos) {
    const categorie = infos.categorie;

    if (infos.coup.san.indexOf('#') !== -1) {
        return 'Échec et mat !';
    }
    if (categorie === 'theorie') {
        if (infos.ouverture) {
            // Le nom de l'ouverture en français (ex. « Défense Caro-Kann, variante d'avance »)
            const nom = decouperOuverture(infos.ouverture);
            let texte = nom.famille;
            if (nom.variante) {
                const variante = traduireVariante(nom.variante);
                texte = texte + ', ' + variante.charAt(0).toLowerCase() + variante.slice(1);
            }
            return 'Coup de théorie : ' + texte + '.';
        }
        return 'Coup de théorie (ouverture connue).';
    }
    if (categorie === 'force') {
        return 'Le seul coup possible.';
    }
    if (categorie === 'brillant') {
        if (infos.matApres !== null) {
            return 'Sacrifice brillant ! Tu donnes du matériel, mais ça mène à un mat forcé en ' + infos.matApres + '.';
        }
        if (infos.coup.uci === infos.meilleurUci) {
            return 'Sacrifice brillant ! Tu donnes une pièce, mais c\'est le meilleur coup de la position.';
        }
        return 'Sacrifice brillant ! Tu donnes une pièce, et c\'est presque aussi fort que ' + infos.meilleurSan + '.';
    }
    if (categorie === 'genial') {
        return 'Le seul bon coup ici ! Les autres coups étaient beaucoup moins bons (' + infos.secondSan + ' donnait seulement ' + infos.evalSecond + ' pour toi).';
    }
    if (categorie === 'meilleur') {
        if (infos.matApres !== null) {
            return 'Le meilleur coup : mat en ' + infos.matApres + '.';
        }
        return 'Le meilleur coup de la position.';
    }
    if (categorie === 'excellent') {
        return 'Très bon coup, presque aussi bon que ' + infos.meilleurSan + '.';
    }
    return 'Bon coup, mais ' + infos.meilleurSan + ' était un peu mieux.';
}


// -------------------------------------------------------------
//  4 bis) Pourquoi le meilleur coup est le meilleur
//  (sans IA : on regarde ce que le coup fait concrètement)
// -------------------------------------------------------------

const LA_PIECE = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };


function valeurAttaquant(jeu, nomCase) {
    const piece = jeu.get(nomCase);
    if (!piece) {
        return 100;
    }
    if (piece.type === 'k') {
        return 100;      // le roi ne peut prendre que si la pièce n'est pas protégée
    }
    return VALEURS[piece.type];
}


// Une pièce est "en danger" si elle est attaquée et pas assez protégée
function estEnDanger(jeu, nomCase) {
    const piece = jeu.get(nomCase);
    if (!piece || piece.type === 'k') {
        return false;
    }
    let adversaire = 'w';
    if (piece.color === 'w') {
        adversaire = 'b';
    }

    const attaquants = jeu.attackers(nomCase, adversaire);
    if (attaquants.length === 0) {
        return false;
    }
    const defenseurs = jeu.attackers(nomCase, piece.color);
    if (defenseurs.length === 0) {
        return true;
    }

    let plusPetit = 100;
    for (let i = 0; i < attaquants.length; i++) {
        plusPetit = Math.min(plusPetit, valeurAttaquant(jeu, attaquants[i]));
    }
    return plusPetit < VALEURS[piece.type];
}


// Toutes les cases des pièces d'une couleur
function casesDesPieces(jeu, couleur) {
    const cases = [];
    const plateau = jeu.board();
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = plateau[r][c];
            if (piece && piece.color === couleur) {
                cases.push(piece.square);
            }
        }
    }
    return cases;
}


// "15. Nf6 exd5 16. Nxd5" : la suite prévue par Stockfish
function texteSuite(fen, pv, maximum) {
    const jeu = new Chess(fen);
    let texte = '';

    for (let k = 0; k < pv.length && k < maximum; k++) {
        const numero = parseInt(jeu.fen().split(' ')[5]);
        const trait = jeu.turn();
        let m;
        try {
            m = jeu.move(uciVersObjet(pv[k]));
        } catch (erreur) {
            break;
        }
        if (trait === 'w') {
            texte = texte + numero + '. ';
        } else if (k === 0) {
            texte = texte + numero + '… ';
        }
        texte = texte + m.san + ' ';
    }

    return texte.trim();
}


function expliquerMeilleurCoup(fenAvant, pv, couleur, infos) {
    if (!pv || pv.length === 0) {
        return { texte: '', suite: '' };
    }

    let adversaire = 'w';
    if (couleur === 'w') {
        adversaire = 'b';
    }

    const avant = new Chess(fenAvant);
    const apres = new Chess(fenAvant);
    let coup;
    try {
        coup = apres.move(uciVersObjet(pv[0]));
    } catch (erreur) {
        return { texte: '', suite: '' };
    }

    const suite = texteSuite(fenAvant, pv, 6);
    const maPiece = TA_PIECE[coup.piece];

    // a) Un mat
    if (infos.matAvant !== null) {
        if (infos.matAvant === 1) {
            return { texte: 'C\'est échec et mat !', suite: suite };
        }
        return { texte: 'Il mène à un mat forcé en ' + infos.matAvant + ' coups.', suite: suite };
    }

    // a bis) Ton coup laissait un mat : le meilleur coup l'évite
    if (infos.matSubi !== null && infos.matSubiAvant === null) {
        return { texte: 'Il évite le mat : ton coup laissait l\'adversaire faire mat en ' + infos.matSubi + '.', suite: suite };
    }

    // b) Il gagne du matériel
    if (infos.gainPossible >= 1) {
        if (coup.captured && VALEURS[coup.captured] >= infos.gainPossible - 1 && coup.captured !== 'p') {
            return { texte: 'Il prend ' + LA_PIECE[coup.captured] + ' en ' + coup.to + ' sans rien perdre en retour.', suite: suite };
        }
        return { texte: 'Il permet de ' + decrireGain(infos.gainPossible, infos.pieceGagnable) + ' (regarde la suite).', suite: suite };
    }

    // c) Une fourchette : la pièce attaque 2 cibles en même temps
    const cibles = [];
    const casesAdverses = casesDesPieces(apres, adversaire);
    for (let i = 0; i < casesAdverses.length; i++) {
        const nomCase = casesAdverses[i];
        if (apres.attackers(nomCase, couleur).indexOf(coup.to) === -1) {
            continue;
        }
        const cible = apres.get(nomCase);
        const pasProtegee = apres.attackers(nomCase, adversaire).length === 0;
        if (cible.type === 'k' || VALEURS[cible.type] > VALEURS[coup.piece] || (pasProtegee && cible.type !== 'p')) {
            cibles.push(cible.type === 'k' ? 'le roi' : LA_PIECE[cible.type] + ' en ' + nomCase);
        }
    }
    if (cibles.length >= 2 && !estEnDanger(apres, coup.to)) {
        return { texte: 'Fourchette : ' + maPiece + ' attaque ' + cibles[0] + ' et ' + cibles[1] + ' en même temps.', suite: suite };
    }

    // d) Il sauve une pièce qui était attaquée
    if (coup.piece !== 'k' && estEnDanger(avant, coup.from) && !estEnDanger(apres, coup.to)) {
        let elle = 'il';
        if (coup.piece === 'r' || coup.piece === 'q') {
            elle = 'elle';
        }
        let attaquee = 'attaqué';
        if (elle === 'elle') {
            attaquee = 'attaquée';
        }
        return { texte: 'Il met ' + maPiece + ' à l\'abri : ' + elle + ' était ' + attaquee + ' en ' + coup.from + '.', suite: suite };
    }

    // e) Il protège une autre pièce (on parle de la plus précieuse)
    const mesCases = casesDesPieces(avant, couleur);
    let protegee = null;
    for (let i = 0; i < mesCases.length; i++) {
        const nomCase = mesCases[i];
        if (nomCase === coup.from) {
            continue;
        }
        if (estEnDanger(avant, nomCase) && apres.get(nomCase) && !estEnDanger(apres, nomCase)) {
            if (protegee === null || VALEURS[avant.get(nomCase).type] > VALEURS[avant.get(protegee).type]) {
                protegee = nomCase;
            }
        }
    }
    if (protegee !== null) {
        return { texte: 'Il protège ' + TA_PIECE[avant.get(protegee).type] + ' en ' + protegee + ', qui était en danger.', suite: suite };
    }

    // f) Il évite une perte de matériel (ton coup en perdait)
    if (infos.perteMateriel >= 1) {
        return { texte: 'Il évite de perdre ' + decrireMateriel(infos.perteMateriel, infos.piecePrise) + ' : avec lui, tout reste protégé.', suite: suite };
    }

    // g) Une promotion
    if (coup.promotion) {
        return { texte: 'Il fait une nouvelle ' + (coup.promotion === 'q' ? 'dame' : NOMS_PIECES[coup.promotion]) + '.', suite: suite };
    }

    // h) Il crée une menace
    for (let i = 0; i < casesAdverses.length; i++) {
        const nomCase = casesAdverses[i];
        const cible = apres.get(nomCase);
        if (cible.type !== 'p' && cible.type !== 'k' && estEnDanger(apres, nomCase) && !estEnDanger(avant, nomCase)) {
            return { texte: 'Il menace ' + LA_PIECE[cible.type] + ' en ' + nomCase + ', qui n\'est pas assez protégé' + (cible.type === 'r' || cible.type === 'q' ? 'e' : '') + '.', suite: suite };
        }
    }

    // i) Un échec qui force l'adversaire
    if (apres.inCheck()) {
        return { texte: 'Il met le roi adverse en échec et force sa réponse.', suite: suite };
    }

    // j) Les idées d'ouverture
    const numeroCoup = parseInt(fenAvant.split(' ')[5]);
    if (coup.san === 'O-O' || coup.san === 'O-O-O') {
        return { texte: 'Il met ton roi en sécurité en roquant.', suite: suite };
    }
    if (numeroCoup <= 12) {
        const rangeeDepart = couleur === 'w' ? '1' : '8';
        if ((coup.piece === 'n' || coup.piece === 'b') && coup.from[1] === rangeeDepart) {
            return { texte: 'Il développe ' + maPiece + ' vers une case active.', suite: suite };
        }
        if (coup.piece === 'p' && (coup.to[0] === 'd' || coup.to[0] === 'e')) {
            return { texte: 'Il prend de la place au centre.', suite: suite };
        }
    }

    // k) Sinon : il garde la meilleure position
    return { texte: 'Il garde la meilleure position (' + infos.evalMeilleur + ' pour toi au lieu de ' + infos.evalApres + ').', suite: suite };
}


// L'adversaire (qui a le trait dans "jeu") peut-il prendre la pièce
// sur cette case et y gagner ? (coup légal, pièce pas protégée,
// ou prise par une pièce qui vaut moins)
function peutEtrePriseAvecGain(jeu, nomCase) {
    const cible = jeu.get(nomCase);
    if (!cible || cible.type === 'k') {
        return false;
    }

    const protegee = jeu.attackers(nomCase, cible.color).length > 0;
    const coups = jeu.moves({ verbose: true });

    for (let i = 0; i < coups.length; i++) {
        const m = coups[i];
        if (m.to !== nomCase) {
            continue;
        }
        if (!protegee) {
            return true;
        }
        if (m.piece !== 'k' && VALEURS[m.piece] < VALEURS[cible.type]) {
            return true;
        }
    }
    return false;
}


// Pour choisir qui prend en premier : la pièce la moins chère d'abord,
// le roi en dernier
function valeurPourPrendre(type) {
    if (type === 'k') {
        return 100;
    }
    return VALEURS[type];
}


// Échange sur une case.
// Le camp qui a le trait (dans "jeu") commence à prendre sur cette case,
// toujours avec sa pièce la moins chère, et l'autre camp reprend.
// Chaque camp peut s'arrêter quand ça ne vaut plus la peine.
// Renvoie ce que le camp qui a le trait GAGNE (0 = rien à gagner).
// Les coups sont des coups légaux : une pièce clouée ne prend pas,
// et si le roi est en échec, il faut d'abord parer l'échec.
function gainEchange(jeu, nomCase, niveau) {
    const cible = jeu.get(nomCase);
    if (!cible || niveau > 8) {
        return 0;
    }

    // La prise avec la pièce la moins chère
    const coups = jeu.moves({ verbose: true });
    let choix = null;
    for (let i = 0; i < coups.length; i++) {
        const m = coups[i];
        if (m.to !== nomCase || !m.captured) {
            continue;
        }
        if (choix === null || valeurPourPrendre(m.piece) < valeurPourPrendre(choix.piece)) {
            choix = m;
        }
    }
    if (choix === null) {
        return 0;
    }

    // On joue la prise, puis on regarde ce que l'autre camp regagne
    const copie = new Chess(jeu.fen());
    copie.move({ from: choix.from, to: choix.to, promotion: choix.promotion });

    let gain = VALEURS[cible.type] - gainEchange(copie, nomCase, niveau + 1);
    if (choix.promotion) {
        gain = gain + VALEURS[choix.promotion] - 1;
    }

    // Si prendre fait perdre du matériel, on ne prend pas : 0
    return Math.max(0, gain);
}


// La même position, mais c'est à "couleur" de jouer
// (pour savoir ce que l'adversaire pouvait prendre AVANT notre coup)
function positionAvecTrait(fen, couleur) {
    const morceaux = fen.split(' ');
    morceaux[1] = couleur;
    morceaux[3] = '-';
    try {
        return new Chess(morceaux.join(' '));
    } catch (e) {
        return null;
    }
}


// Le coup SACRIFIE-t-il une pièce (cavalier, fou, tour ou dame) ?
// = l'adversaire peut la prendre, et on y perd au moins 2 points de matériel.
// C'est la définition de chess.com : « un bon sacrifice de pièce ».
// Même si prendre est une mauvaise idée pour l'adversaire
// (ex. il prend le cavalier mais perd sa dame), ça compte comme sacrifice.
function sacrifiePiece(fenAvant, fenApres, coup) {
    const apres = new Chess(fenApres);

    // a) La pièce qu'on vient de jouer
    if (coup.piece !== 'p' && coup.piece !== 'k') {
        let valeurPrise = 0;
        if (coup.prise) {
            valeurPrise = VALEURS[coup.prise];
        }
        const perdu = gainEchange(apres, coup.a, 0);
        if (perdu - valeurPrise >= 2) {
            return true;
        }
    }

    // b) Une autre de nos pièces, qui était en sécurité AVANT le coup
    let adversaire = 'w';
    if (coup.couleur === 'w') {
        adversaire = 'b';
    }
    const avant = positionAvecTrait(fenAvant, adversaire);

    const cases = casesDesPieces(apres, coup.couleur);
    for (let i = 0; i < cases.length; i++) {
        const nomCase = cases[i];
        if (nomCase === coup.a) {
            continue;
        }
        const piece = apres.get(nomCase);
        if (VALEURS[piece.type] < 3) {
            continue;
        }
        if (gainEchange(apres, nomCase, 0) < 2) {
            continue;
        }
        // Elle était déjà en prise avant ? Alors ce n'est pas ce coup qui la sacrifie
        let dejaEnPrise = false;
        if (avant !== null) {
            dejaEnPrise = gainEchange(avant, nomCase, 0) >= 2;
        } else {
            dejaEnPrise = estEnDanger(new Chess(fenAvant), nomCase);
        }
        if (!dejaEnPrise) {
            return true;
        }
    }

    return false;
}


// -------------------------------------------------------------
//  5) Évaluer UNE position avec Stockfish
//     Renvoie { ev, lignes } (point de vue des Blancs)
// -------------------------------------------------------------
export async function evaluerPosition(moteur, fen, profondeur) {
    const position = new Chess(fen);
    const trait = position.turn();

    if (position.isCheckmate()) {
        let gagnant = 'w';
        if (trait === 'w') {
            gagnant = 'b';
        }
        return { ev: { t: 'mat', v: 0, g: gagnant }, lignes: [] };
    }

    if (position.isStalemate() || position.isInsufficientMaterial()) {
        return { ev: { t: 'cp', v: 0 }, lignes: [] };
    }

    const reponse = await moteur.analyser(fen, profondeur);
    const lignes = [];

    for (let k = 0; k < reponse.lignes.length; k++) {
        lignes.push({
            ev: versBlancs(reponse.lignes[k], trait),
            pv: reponse.lignes[k].pv
        });
    }

    let ev = { t: 'cp', v: 0 };
    if (lignes.length > 0) {
        ev = lignes[0].ev;
    }

    return { ev: ev, lignes: lignes };
}


// -------------------------------------------------------------
//  6) Classer UN coup (sert pour la partie ET pour les coups
//     que tu essaies toi-même sur l'échiquier)
//
//  p = {
//    coup        : { san, uci, de, a, couleur, prise, nbLegaux }
//    fenAvant    : la position avant le coup
//    fenApres    : la position après le coup
//    avant       : évaluation de fenAvant  { ev, lignes }
//    apres       : évaluation de fenApres  { ev, lignes }
//    precedent   : le coup d'avant (ou null), avec sa catégorie
//    estTheorie  : true si le coup est dans le livre d'ouvertures
//    ouverture   : nom de l'ouverture (ou null)
//  }
// -------------------------------------------------------------
export function classerCoup(p) {
    const coup = p.coup;
    const couleur = coup.couleur;
    let adversaire = 'w';
    if (couleur === 'w') {
        adversaire = 'b';
    }

    const avant = p.avant;
    const apres = p.apres;
    const fenAvant = p.fenAvant;
    const fenApres = p.fenApres;

    const chancesAvant = chancesPour(avant.ev, couleur);
    const chancesApres = chancesPour(apres.ev, couleur);

    let meilleurUci = null;
    if (avant.lignes.length > 0) {
        meilleurUci = avant.lignes[0].pv[0];
    }

    // Le coup joué est-il un des coups du moteur ?
    let estMeilleur = (coup.uci === meilleurUci);
    if (!estMeilleur && avant.lignes.length > 1 && avant.lignes[1].pv[0] === coup.uci) {
        // Le 2e coup du moteur, s'il est aussi bon que le 1er, compte comme "meilleur"
        const chancesSecond = chancesPour(avant.lignes[1].ev, couleur);
        if (chancesAvant - chancesSecond < 0.5) {
            estMeilleur = true;
        }
    }

    // La perte : combien de "chances de gain" le coup a fait perdre (0 à 1)
    let perte = Math.max(0, chancesAvant - chancesApres) / 100;
    if (estMeilleur) {
        perte = 0;
    }

    // --- Catégorie de base selon la perte ---
    let categorie;
    if (coup.nbLegaux === 1) {
        categorie = 'force';
    } else if (p.estTheorie) {
        categorie = 'theorie';
    } else if (estMeilleur) {
        categorie = 'meilleur';
    } else if (perte < 0.02) {
        categorie = 'excellent';
    } else if (perte < 0.05) {
        categorie = 'bon';
    } else if (perte < 0.10) {
        categorie = 'imprecision';
    } else if (perte < 0.20) {
        categorie = 'erreur';
    } else {
        categorie = 'gaffe';
    }

    // --- Infos sur les mats ---
    const matAvant = matPour(avant.ev, couleur);           // on avait un mat ?
    const matApres = matPour(apres.ev, couleur);           // on a encore un mat ?
    const matSubi = matPour(apres.ev, adversaire);         // l'adversaire a un mat ?
    const matSubiAvant = matPour(avant.ev, adversaire);

    // --- Occasion ratée : l'adversaire venait de se tromper ---
    let adversaireVientDeFauter = false;
    if (p.precedent) {
        const c = p.precedent.categorie;
        if (c === 'erreur' || c === 'gaffe' || c === 'rate') {
            adversaireVientDeFauter = true;
        }
    }

    if ((categorie === 'erreur' || categorie === 'gaffe') && chancesApres >= 35) {
        if (adversaireVientDeFauter || matAvant !== null) {
            categorie = 'rate';
        }
    }

    // --- Matériel : ce que le coup fait gagner ou perdre ---
    const bilanAvant = bilanMateriel(new Chess(fenAvant), couleur);

    let pvAdversaire = [];
    if (apres.lignes.length > 0) {
        pvAdversaire = apres.lignes[0].pv;
    }
    const bilansJoues = bilansDeLigne(fenApres, pvAdversaire, couleur, 2);

    // Le bilan après la réponse de l'adversaire ET notre réponse à nous
    // (comme ça, un simple échange de pièces ne compte pas comme une perte)
    let bilanFinal = bilanMateriel(new Chess(fenApres), couleur);
    if (bilansJoues.length >= 1) {
        bilanFinal = bilansJoues[bilansJoues.length - 1];
    }
    const perteMateriel = bilanAvant - bilanFinal;

    // --- Génial : le seul bon coup ---
    let secondSan = '';
    let evalSecond = '';
    if (categorie === 'meilleur' && avant.lignes.length > 1 && coup.nbLegaux > 1) {
        const chancesSecond = chancesPour(avant.lignes[1].ev, couleur);
        const ecart = chancesAvant - chancesSecond;
        let estReprise = false;
        if (p.precedent && p.precedent.prise && p.precedent.a === coup.a) {
            estReprise = true;
        }
        const enEchec = new Chess(fenAvant).inCheck();
        const critique = (chancesAvant >= 15 && chancesAvant <= 97);
        // Prendre une pièce laissée gratuitement, c'est facile : pas "Excellent"
        const priseFacile = coup.prise !== null && peutEtrePriseAvecGain(new Chess(fenAvant), coup.a);
        if (ecart >= 18 && critique && !estReprise && !priseFacile && !(enEchec && coup.nbLegaux <= 3)) {
            categorie = 'genial';
            secondSan = uciVersSan(fenAvant, avant.lignes[1].pv[0]);
            evalSecond = texteEvalPour(avant.lignes[1].ev, couleur);
        }
    }

    // --- Brillant : un bon sacrifice de pièce ---
    // Les règles de chess.com :
    //   1. c'est le meilleur coup, ou presque (Meilleur, Excellent, Très bien)
    //   2. tu sacrifies une pièce. 2 façons de le voir :
    //        a) l'adversaire PEUT prendre une de tes pièces et tu y perds
    //           (même si prendre est une mauvaise idée pour lui, ex. un mat après)
    //        b) dans la suite prévue par Stockfish, tu perds du matériel
    //   3. après le coup, ta position n'est pas mauvaise
    //   4. tu ne gagnais pas déjà facilement SANS ce coup
    //      (= l'autre bon coup gagnait aussi très facilement)
    const sacrifice = (perteMateriel >= 2 || sacrifiePiece(fenAvant, fenApres, coup));
    const bonCoup = (categorie === 'meilleur' || categorie === 'genial' || categorie === 'excellent');

    let chancesSansCeCoup = chancesAvant;
    if (coup.uci === meilleurUci && avant.lignes.length > 1) {
        chancesSansCeCoup = chancesPour(avant.lignes[1].ev, couleur);
    }
    const gagnaitDeja = (chancesSansCeCoup >= 95 && matApres === null);

    if (bonCoup && sacrifice && chancesApres >= 45 && !gagnaitDeja) {
        categorie = 'brillant';
    }

    // --- Précision du coup ---
    const precision = precisionCoup(perte);

    const meilleurSan = uciVersSan(fenAvant, meilleurUci);

    // --- Explication ---
    const infos = {
        coup: coup,
        categorie: categorie,
        meilleurSan: meilleurSan,
        meilleurUci: meilleurUci,
        matAvant: matAvant,
        matApres: matApres,
        matSubi: matSubi,
        matSubiAvant: matSubiAvant,
        evalMeilleur: texteEvalPour(avant.ev, couleur),
        evalApres: texteEvalPour(apres.ev, couleur),
        secondSan: secondSan,
        evalSecond: evalSecond,
        ouverture: p.ouverture || null,
        perteMateriel: perteMateriel,
        reponseSan: '',
        reponseEstPrise: false,
        piecePrise: null,
        caseprise: null,
        gainPossible: 0,
        gainJoue: -perteMateriel,
        pieceGagnable: null
    };

    // La meilleure réponse de l'adversaire
    if (pvAdversaire.length > 0) {
        const positionApres = new Chess(fenApres);
        const caseVisee = pvAdversaire[0].slice(2, 4);
        const pieceSurCase = positionApres.get(caseVisee);
        infos.reponseSan = uciVersSan(fenApres, pvAdversaire[0]);
        if (pieceSurCase && pieceSurCase.color === couleur) {
            infos.reponseEstPrise = true;
            infos.piecePrise = pieceSurCase.type;
            infos.caseprise = caseVisee;
        }
    }

    // Ce qu'on aurait pu gagner avec le meilleur coup
    if (avant.lignes.length > 0) {
        const pvMeilleur = avant.lignes[0].pv;
        const bilansMeilleur = bilansDeLigne(fenAvant, pvMeilleur, couleur, 4);
        if (bilansMeilleur.length >= 2) {
            let indexFin = 1;
            if (bilansMeilleur.length >= 4) {
                indexFin = 3;
            }
            infos.gainPossible = bilansMeilleur[indexFin] - bilanAvant;
        }
        const caseMeilleure = pvMeilleur[0] ? pvMeilleur[0].slice(2, 4) : null;
        if (caseMeilleure) {
            const cible = new Chess(fenAvant).get(caseMeilleure);
            if (cible && cible.color !== couleur) {
                infos.pieceGagnable = cible.type;
            }
        }
    }

    // Pourquoi le meilleur coup est meilleur (seulement si tu ne l'as pas joué)
    let pourquoiMeilleur = '';
    let suiteMeilleure = '';
    let ligneMeilleure = [];
    if (avant.lignes.length > 0) {
        ligneMeilleure = avant.lignes[0].pv.slice(0, 8);
        const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
        if (bonnes.indexOf(categorie) === -1) {
            const raison = expliquerMeilleurCoup(fenAvant, avant.lignes[0].pv, couleur, infos);
            pourquoiMeilleur = raison.texte;
            suiteMeilleure = raison.suite;
        }
    }

    let explication;
    let typeFaute = null;
    if (categorie === 'imprecision' || categorie === 'erreur' || categorie === 'rate' || categorie === 'gaffe') {
        const resultat = expliquerFaute(infos);
        explication = resultat.texte;
        typeFaute = resultat.type;
    } else {
        explication = expliquerBonCoup(infos);
    }

    return {
        categorie: categorie,
        perte: Math.round(perte * 1000) / 1000,
        precision: Math.round(precision * 10) / 10,
        meilleurUci: meilleurUci,
        meilleurSan: meilleurSan,
        evalApres: apres.ev,
        phase: phaseDeLaPartie(fenAvant),
        explication: explication,
        typeFaute: typeFaute,
        pourquoiMeilleur: pourquoiMeilleur,
        suiteMeilleure: suiteMeilleure,
        ligneMeilleure: ligneMeilleure,
        chancesAvant: Math.round(chancesAvant * 10) / 10,
        chancesApres: Math.round(chancesApres * 10) / 10
    };
}


// -------------------------------------------------------------
//  7) L'analyse complète d'une partie
// -------------------------------------------------------------

// options : { profondeur, surProgression(fraction), controle: { annule } }
export async function analyserPartie(pgn, moteur, options) {
    const lecture = lirePgn(pgn);
    const entetes = lecture.entetes;

    // --- Étape A : rejouer la partie pour avoir toutes les positions ---
    let jeu = new Chess();
    if (entetes.SetUp === '1' && entetes.FEN) {
        jeu = new Chess(entetes.FEN);
    }

    const positions = [jeu.fen()];
    const coups = [];

    for (let i = 0; i < lecture.coups.length; i++) {
        const nbLegaux = jeu.moves().length;
        let m;

        try {
            m = jeu.move(lecture.coups[i].san);
        } catch (erreur) {
            break;
        }

        let uci = m.from + m.to;
        if (m.promotion) {
            uci = uci + m.promotion;
        }

        coups.push({
            san: m.san,
            uci: uci,
            de: m.from,
            a: m.to,
            couleur: m.color,
            piece: m.piece,
            prise: m.captured || null,
            nbLegaux: nbLegaux,
            horloge: lecture.coups[i].horloge
        });
        positions.push(jeu.fen());
    }

    // --- Étape B : Stockfish évalue chaque position ---
    await moteur.nouvellePartie();
    const evals = [];

    for (let i = 0; i < positions.length; i++) {
        if (options.controle && options.controle.annule) {
            throw new Error('annule');
        }

        evals.push(await evaluerPosition(moteur, positions[i], options.profondeur));

        if (options.surProgression) {
            options.surProgression((i + 1) / positions.length);
        }
    }

    // --- Étape C : le temps passé sur chaque coup ---
    const cadence = lireCadence(entetes.TimeControl);
    const derniereHorloge = { w: null, b: null };
    if (cadence) {
        derniereHorloge.w = cadence.base;
        derniereHorloge.b = cadence.base;
    }

    for (let i = 0; i < coups.length; i++) {
        const coup = coups[i];
        coup.temps = null;

        if (cadence && coup.horloge !== null && derniereHorloge[coup.couleur] !== null) {
            let temps = derniereHorloge[coup.couleur] - coup.horloge + cadence.increment;
            if (temps < 0) {
                temps = 0;
            }
            coup.temps = Math.round(temps * 10) / 10;
            derniereHorloge[coup.couleur] = coup.horloge;
        }
    }

    // --- Étape D : classer chaque coup ---
    let encoreEnTheorie = true;
    let ouverture = null;

    for (let i = 0; i < coups.length; i++) {
        // Théorie ? (seulement tant que tous les coups d'avant l'étaient)
        const infoLivre = chercherPosition(positions[i + 1]);
        let estTheorie = false;
        if (encoreEnTheorie && infoLivre !== null) {
            estTheorie = true;
            if (infoLivre.nom !== '') {
                ouverture = infoLivre;
            }
        } else {
            encoreEnTheorie = false;
        }

        let precedent = null;
        if (i > 0) {
            precedent = coups[i - 1];
        }

        const resultat = classerCoup({
            coup: coups[i],
            fenAvant: positions[i],
            fenApres: positions[i + 1],
            avant: evals[i],
            apres: evals[i + 1],
            precedent: precedent,
            estTheorie: estTheorie,
            ouverture: ouverture ? ouverture.nom : null
        });

        // On copie le résultat dans le coup
        for (const cle in resultat) {
            coups[i][cle] = resultat[cle];
        }
    }

    // --- Étape E : précision de chaque joueur ---
    const precision = precisionDesJoueurs(coups);

    // --- Étape F : compter les catégories ---
    const compte = { w: {}, b: {} };
    for (let i = 0; i < coups.length; i++) {
        const c = coups[i];
        compte[c.couleur][c.categorie] = (compte[c.couleur][c.categorie] || 0) + 1;
    }

    // On garde seulement ce qui sert à l'affichage
    const evalsCourtes = [];
    for (let i = 0; i < evals.length; i++) {
        evalsCourtes.push(evals[i].ev);
    }

    return {
        version: VERSION_ANALYSE,
        profondeur: options.profondeur,
        date: Date.now(),
        ouverture: ouverture,
        positions: positions,
        evals: evalsCourtes,
        coups: coups,
        precision: precision,
        compte: compte,
        cadence: cadence
    };
}
