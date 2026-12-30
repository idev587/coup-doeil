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
    if (Math.abs(pions) < 0.05) {
        return '0.0';
    }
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

// Les petits mots pour parler des pièces
const LA_PIECE = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };
const SA_PIECE = { p: 'son pion', n: 'son cavalier', b: 'son fou', r: 'sa tour', q: 'sa dame', k: 'son roi' };
const PLURIEL = { p: 'pions', n: 'cavaliers', b: 'fous', r: 'tours', q: 'dames', k: 'rois' };


// La tour et la dame sont « elle », les autres pièces sont « il »
function estFeminin(type) {
    return type === 'r' || type === 'q';
}


// « protégé » ou « protégée » selon la pièce
function accorder(mot, type) {
    if (estFeminin(type)) {
        return mot + 'e';
    }
    return mot;
}


// « le » ou « la » (ex. « l'adversaire LE prend »)
function pronom(type) {
    if (estFeminin(type)) {
        return 'la';
    }
    return 'le';
}


function majuscule(texte) {
    return texte.charAt(0).toUpperCase() + texte.slice(1);
}


function minuscule(texte) {
    return texte.charAt(0).toLowerCase() + texte.slice(1);
}


// La pièce sur cette case est-elle protégée par une pièce de sa couleur ?
function estProtegee(jeu, nomCase) {
    const piece = jeu.get(nomCase);
    if (!piece) {
        return false;
    }
    return jeu.attackers(nomCase, piece.color).length > 0;
}


// Les cibles d'une fourchette : la pièce sur « depuis » attaque-t-elle
// au moins 2 cibles (le roi, une pièce qui vaut plus, ou une pièce pas protégée) ?
// Renvoie la liste des cibles en mots (ex. ['ta dame', 'ta tour en a1'])
function ciblesDeFourchette(jeu, depuis, couleurAttaquant, mots) {
    const attaquant = jeu.get(depuis);
    if (!attaquant) {
        return [];
    }
    let defenseur = 'w';
    if (couleurAttaquant === 'w') {
        defenseur = 'b';
    }
    const cibles = [];
    const cases = casesDesPieces(jeu, defenseur);
    for (let i = 0; i < cases.length; i++) {
        const nomCase = cases[i];
        if (jeu.attackers(nomCase, couleurAttaquant).indexOf(depuis) === -1) {
            continue;
        }
        const cible = jeu.get(nomCase);
        const pasProtegee = jeu.attackers(nomCase, defenseur).length === 0;
        if (cible.type === 'k') {
            cibles.unshift(mots.k);
        } else if (VALEURS[cible.type] > VALEURS[attaquant.type] || (pasProtegee && cible.type !== 'p')) {
            cibles.push(mots[cible.type] + ' en ' + nomCase);
        }
    }
    return cibles;
}


// -------------------------------------------------------------
//  Ce que fait un coup, en mots (sans le sujet) :
//  ex. « capture le cavalier en c6, qui n'était pas protégé : une pièce gratuite ! »
//  On s'en sert pour « Ce coup … » (ton coup ou le meilleur coup).
//  Renvoie { sorte, texte } ou null.
// -------------------------------------------------------------
function decrireAction(fenAvant, uci, couleur, contexte) {
    const avant = new Chess(fenAvant);
    const apres = new Chess(fenAvant);
    let m;
    try {
        m = apres.move(uciVersObjet(uci));
    } catch (erreur) {
        return null;
    }
    let adversaire = 'w';
    if (couleur === 'w') {
        adversaire = 'b';
    }

    // 1) Échec et mat
    if (apres.isCheckmate()) {
        return { sorte: 'mat', texte: 'fait échec et mat !' };
    }

    // 2) Une prise
    if (m.captured) {
        // a) L'adversaire venait de prendre sur cette case : on reprend
        if (contexte.precedent && contexte.precedent.prise && contexte.precedent.a === m.to) {
            return { sorte: 'reprise', texte: 'termine l\'échange : tu reprends ' + LA_PIECE[m.captured] + ' en ' + m.to + '.' };
        }
        // b) La pièce prise n'était pas protégée
        if (!estProtegee(avant, m.to)) {
            if (m.captured === 'p') {
                return { sorte: 'gratuit', texte: 'prend le pion en ' + m.to + ', qui n\'était pas protégé : un pion gratuit !' };
            }
            return { sorte: 'gratuit', texte: 'capture ' + LA_PIECE[m.captured] + ' en ' + m.to + ', qui n\'était pas ' + accorder('protégé', m.captured) + ' : une pièce gratuite !' };
        }
        // c) On prend une pièce qui vaut plus que la nôtre
        if (m.piece !== 'k' && VALEURS[m.captured] > VALEURS[m.piece]) {
            return { sorte: 'gain', texte: 'prend ' + LA_PIECE[m.captured] + ' en ' + m.to + ' avec ' + TA_PIECE[m.piece] + ' : tu gagnes du matériel.' };
        }
        // d) Un échange de pièces de même valeur
        if (VALEURS[m.captured] === VALEURS[m.piece]) {
            if (m.captured === m.piece) {
                return { sorte: 'echange', texte: 'lance un échange de ' + PLURIEL[m.piece] + '.' };
            }
            return { sorte: 'echange', texte: 'échange ' + TA_PIECE[m.piece] + ' contre ' + SA_PIECE[m.captured] + '.' };
        }
    }

    // 3) Une promotion
    if (m.promotion) {
        if (m.promotion === 'n') {
            return { sorte: 'promotion', texte: 'fait un nouveau cavalier !' };
        }
        return { sorte: 'promotion', texte: 'fait une nouvelle ' + NOMS_PIECES[m.promotion] + ' !' };
    }

    // 4) Une fourchette : la pièce attaque 2 cibles en même temps (et elle est en sécurité)
    const cibles = ciblesDeFourchette(apres, m.to, couleur, SA_PIECE);
    if (cibles.length >= 2 && !estEnDanger(apres, m.to)) {
        return { sorte: 'fourchette', texte: 'fait une fourchette : ' + TA_PIECE[m.piece] + ' attaque ' + cibles[0] + ' et ' + cibles[1] + ' en même temps.' };
    }

    // 5) On met à l'abri une pièce qui était attaquée
    if (m.piece !== 'k' && estEnDanger(avant, m.from) && !estEnDanger(apres, m.to)) {
        return { sorte: 'sauve', texte: 'met ' + TA_PIECE[m.piece] + ' à l\'abri : ' + (estFeminin(m.piece) ? 'elle' : 'il') + ' était ' + accorder('attaqué', m.piece) + ' en ' + m.from + '.' };
    }

    // 6) On protège une autre pièce qui était en danger (la plus précieuse)
    const mesCases = casesDesPieces(avant, couleur);
    let protegee = null;
    for (let i = 0; i < mesCases.length; i++) {
        const nomCase = mesCases[i];
        if (nomCase === m.from) {
            continue;
        }
        if (estEnDanger(avant, nomCase) && apres.get(nomCase) && !estEnDanger(apres, nomCase)) {
            if (protegee === null || VALEURS[avant.get(nomCase).type] > VALEURS[avant.get(protegee).type]) {
                protegee = nomCase;
            }
        }
    }
    if (protegee !== null) {
        const type = avant.get(protegee).type;
        return { sorte: 'protege', texte: 'protège ' + TA_PIECE[type] + ' en ' + protegee + ', qui était en danger.' };
    }

    // 7) On menace une pièce adverse mal protégée
    const casesAdverses = casesDesPieces(apres, adversaire);
    for (let i = 0; i < casesAdverses.length; i++) {
        const nomCase = casesAdverses[i];
        const cible = apres.get(nomCase);
        if (cible.type !== 'p' && cible.type !== 'k' && estEnDanger(apres, nomCase) && !estEnDanger(avant, nomCase)) {
            return { sorte: 'menace', texte: 'menace ' + LA_PIECE[cible.type] + ' en ' + nomCase + ', qui n\'est pas assez ' + accorder('protégé', cible.type) + '.' };
        }
    }

    // 8) Un échec
    if (apres.inCheck()) {
        return { sorte: 'echec', texte: 'met le roi adverse en échec et force sa réponse.' };
    }

    // 9) Le roque
    if (m.san === 'O-O' || m.san === 'O-O-O') {
        return { sorte: 'roque', texte: 'met ton roi en sécurité en roquant.' };
    }

    // 10) Les idées d'ouverture : développer, prendre le centre
    const numeroCoup = parseInt(fenAvant.split(' ')[5]);
    if (numeroCoup <= 12) {
        let rangeeDepart = '8';
        if (couleur === 'w') {
            rangeeDepart = '1';
        }
        if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === rangeeDepart) {
            return { sorte: 'developpe', texte: 'développe ' + TA_PIECE[m.piece] + ' vers une case active.' };
        }
        if (m.piece === 'p' && (m.to[0] === 'd' || m.to[0] === 'e')) {
            return { sorte: 'centre', texte: 'prend de la place au centre.' };
        }
    }

    // 11) Un pion qui avance vers la promotion
    if (m.piece === 'p') {
        const rangee = parseInt(m.to[1]);
        if ((couleur === 'w' && rangee >= 6) || (couleur === 'b' && rangee <= 3)) {
            return { sorte: 'pion', texte: 'pousse ton pion vers la promotion.' };
        }
    }

    // 12) Sinon : selon la position
    const chances = contexte.chances;
    if (chances >= 70) {
        return { sorte: 'defaut', texte: 'garde ton avantage.' };
    }
    if (chances >= 40) {
        return { sorte: 'defaut', texte: 'garde l\'équilibre.' };
    }
    return { sorte: 'defaut', texte: 'limite les dégâts dans une position difficile.' };
}


// -------------------------------------------------------------
//  4) Les explications en mots (comme le coach de chess.com)
// -------------------------------------------------------------

function expliquerFaute(infos, contexte) {
    const coup = infos.coup;
    const meilleurSan = infos.meilleurSan;
    let adversaire = 'w';
    if (coup.couleur === 'w') {
        adversaire = 'b';
    }

    // a) Le coup permet à l'adversaire de faire mat
    if (infos.matSubi !== null && infos.matSubiAvant === null) {
        if (infos.matSubi === 1) {
            return { type: 'mat_permis', texte: 'Ce coup permet à l\'adversaire de faire mat tout de suite avec ' + infos.reponseSan + ' !' };
        }
        return { type: 'mat_permis', texte: 'Ce coup permet à l\'adversaire de lancer un mat en ' + infos.matSubi + ' (ça commence par ' + infos.reponseSan + ').' };
    }

    // b) On avait un mat et on l'a raté
    if (infos.matAvant !== null && infos.matApres === null) {
        if (infos.matAvant === 1) {
            return { type: 'mat_rate', texte: 'Tu avais un mat en 1 avec ' + meilleurSan + ' !' };
        }
        return { type: 'mat_rate', texte: 'Tu as raté un mat en ' + infos.matAvant + ' qui commençait par ' + meilleurSan + '.' };
    }

    // Le début de la phrase si l'adversaire venait de se tromper
    let debut = '';
    if (infos.categorie === 'rate') {
        debut = 'L\'adversaire venait de se tromper, mais ';
    }

    // c) Le coup perd du matériel : on dit POURQUOI (sans défense, défense enlevée...)
    if (infos.perteMateriel >= 1 && infos.reponseEstPrise && infos.caseprise) {
        const jeuAvant = new Chess(contexte.fenAvant);
        const jeuApres = new Chess(contexte.fenApres);
        const nomCase = infos.caseprise;
        const type = infos.piecePrise;
        const piece = TA_PIECE[type];
        const reponse = infos.reponseSan;
        const protegeeApres = jeuApres.attackers(nomCase, coup.couleur).length > 0;
        let texte = '';

        if (nomCase === coup.a) {
            // La pièce qu'on vient de jouer
            if (!protegeeApres) {
                texte = 'Ce coup met ' + piece + ' en ' + nomCase + ' sans défense : l\'adversaire ' + pronom(type) + ' prend avec ' + reponse + '.';
            } else {
                texte = 'Ce coup met ' + piece + ' en ' + nomCase + ' là où une pièce qui vaut moins peut ' + pronom(type) + ' prendre : après ' + reponse + ', tu perds du matériel.';
            }
        } else {
            const protegeeAvant = jeuAvant.get(nomCase) !== null && jeuAvant.attackers(nomCase, coup.couleur).length > 0;
            if (protegeeAvant && !protegeeApres) {
                texte = 'Ce coup enlève la défense de ' + piece + ' en ' + nomCase + ' : l\'adversaire ' + pronom(type) + ' prend avec ' + reponse + '.';
            } else if (jeuAvant.get(nomCase) && estEnDanger(jeuAvant, nomCase)) {
                texte = majuscule(piece) + ' en ' + nomCase + ' était ' + accorder('attaqué', type) + ', et ce coup ne ' + pronom(type) + ' sauve pas : l\'adversaire ' + pronom(type) + ' prend avec ' + reponse + '.';
            } else if (!protegeeApres) {
                texte = 'Comme ' + piece + ' en ' + nomCase + ' est sans défense, ce coup te fait perdre du matériel (' + reponse + ').';
            } else {
                texte = 'Après ' + reponse + ', tu perds ' + decrireMateriel(infos.perteMateriel, type) + '.';
            }
        }

        // On perd plus que la pièce prise ? On le dit
        if (VALEURS[type] < infos.perteMateriel - 1) {
            texte = texte + ' Au total, tu perds ' + decrireMateriel(infos.perteMateriel, null) + '.';
        }
        if (debut !== '') {
            texte = debut + minuscule(texte);
        }
        return { type: 'piece_en_prise', texte: texte };
    }

    // d) Le coup permet une fourchette à l'adversaire
    if (contexte.pvAdversaire.length > 0 && !infos.reponseEstPrise) {
        const jeu = new Chess(contexte.fenApres);
        try {
            const r = jeu.move(uciVersObjet(contexte.pvAdversaire[0]));
            const cibles = ciblesDeFourchette(jeu, r.to, adversaire, TA_PIECE);
            if (cibles.length >= 2 && !estEnDanger(jeu, r.to)) {
                let texte = 'Ce coup permet une fourchette : après ' + infos.reponseSan + ', ' + SA_PIECE[r.piece] + ' attaque ' + cibles[0] + ' et ' + cibles[1] + ' en même temps.';
                if (debut !== '') {
                    texte = debut + minuscule(texte);
                }
                return { type: 'fourchette', texte: texte };
            }
        } catch (erreur) {
            // rien
        }
    }

    // e) On pouvait gagner du matériel
    if (infos.gainPossible - Math.max(0, infos.gainJoue) >= 2) {
        const action = decrireAction(contexte.fenAvant, infos.meilleurUci, coup.couleur, contexte);
        let texte;
        if (action && action.sorte === 'gratuit' && infos.pieceGagnable) {
            texte = 'Tu as raté l\'occasion de prendre ' + LA_PIECE[infos.pieceGagnable] + ' en ' + infos.meilleurUci.slice(2, 4) + ', qui n\'était pas ' + accorder('protégé', infos.pieceGagnable) + ', avec ' + meilleurSan + '.';
        } else {
            texte = 'Tu pouvais ' + decrireGain(infos.gainPossible, infos.pieceGagnable) + ' avec ' + meilleurSan + '.';
        }
        if (infos.categorie === 'rate') {
            texte = 'L\'adversaire venait de se tromper : ' + minuscule(texte);
        }
        return { type: 'materiel_rate', texte: texte };
    }

    // e bis) Le meilleur coup prenait une pièce gratuite (et tu ne l'as pas prise)
    const actionMeilleure = decrireAction(contexte.fenAvant, infos.meilleurUci, coup.couleur, contexte);
    if (actionMeilleure && actionMeilleure.sorte === 'gratuit' && infos.pieceGagnable && infos.pieceGagnable !== 'p' && coup.a !== infos.meilleurUci.slice(2, 4)) {
        let texte = 'Tu as raté l\'occasion de prendre ' + LA_PIECE[infos.pieceGagnable] + ' en ' + infos.meilleurUci.slice(2, 4)
            + ', qui n\'était pas ' + accorder('protégé', infos.pieceGagnable) + ', avec ' + meilleurSan + '.';
        if (infos.categorie === 'rate') {
            texte = 'L\'adversaire venait de se tromper : ' + minuscule(texte);
        }
        return { type: 'materiel_rate', texte: texte };
    }

    // f) Occasion ratée (sans matériel en jeu)
    if (infos.categorie === 'rate') {
        return {
            type: 'occasion',
            texte: 'L\'adversaire venait de se tromper, mais ce coup n\'en profite pas : ' + meilleurSan
                + ' te donnait un gros avantage (' + infos.evalMeilleur + ' au lieu de ' + infos.evalApres + ').'
        };
    }

    // g) Une faute de position (rien de concret à nommer)
    const chiffres = ' (' + infos.evalMeilleur + ' au lieu de ' + infos.evalApres + ' pour toi)';
    if (infos.categorie === 'imprecision') {
        return { type: 'positionnel', texte: 'Pas le coup le plus précis : ' + meilleurSan + ' gardait une meilleure position' + chiffres + '.' };
    }
    if (contexte.chancesApres >= 65) {
        return { type: 'positionnel', texte: 'Tu restes mieux, mais ' + meilleurSan + ' était bien plus fort' + chiffres + '.' };
    }
    if (contexte.chancesAvant >= 60 && contexte.chancesApres < 55) {
        return { type: 'positionnel', texte: 'Ce coup laisse filer ton avantage : ' + meilleurSan + ' était bien meilleur' + chiffres + '.' };
    }
    if (contexte.chancesApres < 40 && contexte.chancesAvant >= 45) {
        return { type: 'positionnel', texte: 'Ce coup donne l\'avantage à l\'adversaire : ' + meilleurSan + ' était bien meilleur' + chiffres + '.' };
    }
    return { type: 'positionnel', texte: 'Ce coup affaiblit ta position : ' + meilleurSan + ' était bien meilleur' + chiffres + '.' };
}


function expliquerBonCoup(infos, contexte) {
    const categorie = infos.categorie;

    if (infos.coup.san.indexOf('#') !== -1) {
        return 'Échec et mat ! Bien joué.';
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
        if (infos.matApres === 1) {
            return 'Sacrifice brillant ! Tu donnes du matériel, mais le mat arrive au prochain coup.';
        }
        if (infos.matApres !== null) {
            return 'Sacrifice brillant ! Tu donnes du matériel, mais ça mène à un mat forcé en ' + infos.matApres + '.';
        }
        return 'Sacrifice brillant ! Tu donnes du matériel, et c\'est ' + (infos.coup.uci === infos.meilleurUci ? 'le meilleur coup' : 'presque le meilleur coup') + ' de la position.';
    }

    // Ce que fait le coup, concrètement
    let phrase = '';
    if (infos.matApres === 1) {
        phrase = 'Ce coup prépare le mat au prochain coup.';
    } else if (infos.matApres !== null && infos.matApres > 0) {
        phrase = 'Ce coup lance un mat forcé en ' + infos.matApres + '.';
    } else {
        const action = decrireAction(contexte.fenAvant, infos.coup.uci, infos.coup.couleur, { precedent: contexte.precedent, chances: contexte.chancesApres });
        phrase = 'Ce coup ' + (action ? action.texte : 'garde une bonne position.');
    }

    if (categorie === 'genial') {
        let autres = '';
        if (infos.secondSan) {
            autres = ' Les autres coups étaient beaucoup moins bons (' + infos.secondSan + ' donnait seulement ' + infos.evalSecond + ').';
        }
        return 'Le seul bon coup ! ' + phrase + autres;
    }
    if (categorie === 'bon') {
        return phrase + ' Mais ' + infos.meilleurSan + ' était un peu mieux.';
    }
    return phrase;
}


// -------------------------------------------------------------
//  4 bis) Pourquoi le meilleur coup est le meilleur
//  (sans IA : on regarde ce que le coup fait concrètement)
// -------------------------------------------------------------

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


// La phrase sous « Meilleur coup : X » (le coup que tu n'as pas joué)
function expliquerMeilleurCoup(fenAvant, pv, couleur, infos, contexte) {
    if (!pv || pv.length === 0) {
        return { texte: '', suite: '' };
    }
    const suite = texteSuite(fenAvant, pv, 6);

    // a) Un mat
    if (infos.matAvant !== null) {
        if (infos.matAvant === 1) {
            return { texte: 'Ce coup fait échec et mat !', suite: suite };
        }
        return { texte: 'Ce coup lance un mat forcé en ' + infos.matAvant + '.', suite: suite };
    }

    // b) Ton coup laissait un mat : le meilleur coup l'évite
    if (infos.matSubi !== null && infos.matSubiAvant === null) {
        return { texte: 'Ce coup évite le mat : ton coup laissait l\'adversaire faire mat en ' + infos.matSubi + '.', suite: suite };
    }

    const action = decrireAction(fenAvant, pv[0], couleur, { precedent: contexte.precedent, chances: contexte.chancesAvant });
    if (!action) {
        return { texte: '', suite: suite };
    }

    // c) Il gagne du matériel
    if (infos.gainPossible >= 2) {
        if (action.sorte === 'gratuit' || action.sorte === 'gain' || action.sorte === 'fourchette' || action.sorte === 'mat') {
            return { texte: 'Ce coup ' + action.texte, suite: suite };
        }
        return { texte: 'Ce coup permet de ' + decrireGain(infos.gainPossible, infos.pieceGagnable) + ' (regarde la suite).', suite: suite };
    }

    // d) Ton coup perdait du matériel : le meilleur coup garde tout protégé
    if (infos.perteMateriel >= 1 && (action.sorte === 'defaut' || action.sorte === 'centre' || action.sorte === 'developpe')) {
        return { texte: 'Ce coup évite de perdre ' + decrireMateriel(infos.perteMateriel, infos.piecePrise) + ' : avec lui, tout reste protégé.', suite: suite };
    }

    return { texte: 'Ce coup ' + action.texte, suite: suite };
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
// -------------------------------------------------------------
//  Les phrases d'un coup (explication + pourquoi le meilleur coup).
//  p : { coup, fenAvant, fenApres, avant, apres, precedent, ouverture }
//  Sert pendant l'analyse ET à l'affichage (pour les parties déjà
//  analysées : les phrases se mettent à jour sans tout réanalyser).
// -------------------------------------------------------------
function textesDuCoup(p, categorie, extra) {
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

    // Le matériel après la réponse de l'adversaire et notre réponse
    const bilanAvant = bilanMateriel(new Chess(fenAvant), couleur);
    let pvAdversaire = [];
    if (apres.lignes.length > 0) {
        pvAdversaire = apres.lignes[0].pv;
    }
    const bilansJoues = bilansDeLigne(fenApres, pvAdversaire, couleur, 2);
    let bilanFinal = bilanMateriel(new Chess(fenApres), couleur);
    if (bilansJoues.length >= 1) {
        bilanFinal = bilansJoues[bilansJoues.length - 1];
    }
    const perteMateriel = bilanAvant - bilanFinal;

    const infos = {
        coup: coup,
        categorie: categorie,
        meilleurSan: uciVersSan(fenAvant, meilleurUci),
        meilleurUci: meilleurUci,
        matAvant: matPour(avant.ev, couleur),
        matApres: matPour(apres.ev, couleur),
        matSubi: matPour(apres.ev, adversaire),
        matSubiAvant: matPour(avant.ev, adversaire),
        evalMeilleur: texteEvalPour(avant.ev, couleur),
        evalApres: texteEvalPour(apres.ev, couleur),
        secondSan: (extra && extra.secondSan) || '',
        evalSecond: (extra && extra.evalSecond) || '',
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

    const contexte = {
        fenAvant: fenAvant,
        fenApres: fenApres,
        precedent: p.precedent || null,
        pvAdversaire: pvAdversaire,
        chancesAvant: chancesAvant,
        chancesApres: chancesApres
    };

    // Pourquoi le meilleur coup est meilleur (seulement si tu ne l'as pas joué)
    let pourquoiMeilleur = '';
    let suiteMeilleure = '';
    const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
    if (avant.lignes.length > 0 && bonnes.indexOf(categorie) === -1) {
        const raison = expliquerMeilleurCoup(fenAvant, avant.lignes[0].pv, couleur, infos, contexte);
        pourquoiMeilleur = raison.texte;
        suiteMeilleure = raison.suite;
    }

    let explication;
    let typeFaute = null;
    if (categorie === 'imprecision' || categorie === 'erreur' || categorie === 'rate' || categorie === 'gaffe') {
        const resultat = expliquerFaute(infos, contexte);
        explication = resultat.texte;
        typeFaute = resultat.type;
    } else {
        explication = expliquerBonCoup(infos, contexte);
    }

    return {
        explication: explication,
        typeFaute: typeFaute,
        pourquoiMeilleur: pourquoiMeilleur,
        suiteMeilleure: suiteMeilleure
    };
}


// Les phrases d'un coup d'une partie DÉJÀ analysée, refaites avec les
// explications d'aujourd'hui (sans relancer Stockfish).
// On garde le résultat dans le coup, pour ne pas le refaire à chaque fois.
const VERSION_PHRASES = 4;


// Le nom de l'ouverture atteinte après le coup « index » (ex. après 1.e4 : « Ouverture du pion roi »)
function nomOuvertureA(analyse, index) {
    for (let i = index + 1; i >= 1; i--) {
        const info = chercherPosition(analyse.positions[i]);
        if (info && info.nom) {
            return info.nom;
        }
    }
    if (analyse.ouverture) {
        return analyse.ouverture.nom;
    }
    return null;
}

export function phrasesDuCoup(analyse, index) {
    const coup = analyse.coups[index];
    if (!coup) {
        return null;
    }
    if (coup.phrases && coup.phrases.version === VERSION_PHRASES) {
        return coup.phrases;
    }
    const anciennes = {
        explication: coup.explication,
        pourquoiMeilleur: coup.pourquoiMeilleur,
        suiteMeilleure: coup.suiteMeilleure,
        version: VERSION_PHRASES
    };
    // Pas de ligne du moteur enregistrée : on garde les anciennes phrases
    if (!coup.ligneMeilleure || coup.ligneMeilleure.length === 0 || !analyse.positions || !analyse.evals) {
        return anciennes;
    }
    // « Génial » parle du 2e meilleur coup, qui n'est pas enregistré : on garde l'ancienne phrase
    if (coup.categorie === 'genial') {
        coup.phrases = anciennes;
        return anciennes;
    }

    const suivant = analyse.coups[index + 1];
    let lignesApres = [];
    if (suivant && suivant.ligneMeilleure && suivant.ligneMeilleure.length > 0) {
        lignesApres = [{ pv: suivant.ligneMeilleure, ev: analyse.evals[index + 1] }];
    }
    let resultat = null;
    try {
        resultat = textesDuCoup({
            coup: coup,
            fenAvant: analyse.positions[index],
            fenApres: analyse.positions[index + 1],
            avant: { ev: analyse.evals[index], lignes: [{ pv: coup.ligneMeilleure, ev: analyse.evals[index] }] },
            apres: { ev: analyse.evals[index + 1], lignes: lignesApres },
            precedent: index > 0 ? analyse.coups[index - 1] : null,
            ouverture: nomOuvertureA(analyse, index)
        }, coup.categorie, null);
    } catch (erreur) {
        console.error('Phrases du coup', index, erreur);
    }
    if (!resultat) {
        return anciennes;
    }
    resultat.version = VERSION_PHRASES;
    coup.phrases = resultat;
    return resultat;
}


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

    // --- Les explications en mots ---
    const textes = textesDuCoup(p, categorie, { secondSan: secondSan, evalSecond: evalSecond });
    const explication = textes.explication;
    const typeFaute = textes.typeFaute;
    const pourquoiMeilleur = textes.pourquoiMeilleur;
    const suiteMeilleure = textes.suiteMeilleure;
    let ligneMeilleure = [];
    if (avant.lignes.length > 0) {
        ligneMeilleure = avant.lignes[0].pv.slice(0, 8);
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
