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


export const VERSION_ANALYSE = 1;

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
//  3) Précision (même idée que lichess, formule publique)
// -------------------------------------------------------------

function precisionCoup(avant, apres) {
    if (apres >= avant) {
        return 100;
    }

    const difference = avant - apres;
    const brut = 103.1668100711649 * Math.exp(-0.04354415386753951 * difference) - 3.166924740191411;

    return Math.max(0, Math.min(100, brut + 1));
}


function ecartType(valeurs) {
    let somme = 0;
    for (let i = 0; i < valeurs.length; i++) {
        somme = somme + valeurs[i];
    }
    const moyenne = somme / valeurs.length;

    let sommeCarres = 0;
    for (let i = 0; i < valeurs.length; i++) {
        sommeCarres = sommeCarres + (valeurs[i] - moyenne) * (valeurs[i] - moyenne);
    }

    return Math.sqrt(sommeCarres / valeurs.length);
}


// chancesListe : chances des Blancs pour chaque position (coups + 1 valeurs)
// coups : la liste des coups avec leur précision et leur couleur
function precisionDesJoueurs(chancesListe, coups) {
    const nbCoups = coups.length;
    const poids = [];

    // Le poids d'un coup = à quel point la position "bouge" autour de lui
    let taille = Math.floor(nbCoups / 10);
    taille = Math.max(2, Math.min(8, taille));

    if (chancesListe.length <= taille) {
        for (let i = 0; i < nbCoups; i++) {
            poids.push(1);
        }
    } else {
        const fenetres = [];
        for (let i = 0; i < taille - 2; i++) {
            fenetres.push(chancesListe.slice(0, taille));
        }
        for (let i = 0; i + taille <= chancesListe.length; i++) {
            fenetres.push(chancesListe.slice(i, i + taille));
        }
        for (let i = 0; i < nbCoups; i++) {
            const fenetre = fenetres[Math.min(i, fenetres.length - 1)];
            poids.push(Math.max(0.5, Math.min(12, ecartType(fenetre))));
        }
    }

    const resultat = {};
    const couleurs = ['w', 'b'];

    for (let k = 0; k < couleurs.length; k++) {
        const couleur = couleurs[k];
        let sommePonderee = 0;
        let sommePoids = 0;
        let sommeInverses = 0;
        let nombre = 0;

        for (let i = 0; i < nbCoups; i++) {
            if (coups[i].couleur !== couleur) {
                continue;
            }
            const p = coups[i].precision;
            sommePonderee = sommePonderee + p * poids[i];
            sommePoids = sommePoids + poids[i];
            sommeInverses = sommeInverses + 1 / Math.max(1, p);
            nombre++;
        }

        if (nombre === 0) {
            resultat[couleur] = null;
        } else {
            const moyennePonderee = sommePonderee / sommePoids;
            const moyenneHarmonique = nombre / sommeInverses;
            resultat[couleur] = Math.round(((moyennePonderee + moyenneHarmonique) / 2) * 10) / 10;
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
            return 'Coup de théorie : ' + infos.ouverture + '.';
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
        return 'Sacrifice brillant ! Tu donnes du matériel, mais c\'est le meilleur coup de la position.';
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
        return 'Excellent coup, presque aussi bon que ' + infos.meilleurSan + '.';
    }
    return 'Bon coup, mais ' + infos.meilleurSan + ' était un peu mieux.';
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
        const critique = (chancesAvant >= 30 && chancesAvant <= 90);
        if (ecart >= 20 && critique && !estReprise && !(enEchec && coup.nbLegaux <= 3)) {
            categorie = 'genial';
            secondSan = uciVersSan(fenAvant, avant.lignes[1].pv[0]);
            evalSecond = texteEvalPour(avant.lignes[1].ev, couleur);
        }
    }

    // --- Brillant : un bon sacrifice ---
    const bonCoup = (categorie === 'meilleur' || categorie === 'genial' || categorie === 'excellent');
    if (bonCoup && perteMateriel >= 2 && chancesApres >= 50) {
        if (chancesAvant < 95 || matApres !== null) {
            categorie = 'brillant';
        }
    }

    // --- Précision du coup ---
    let precision = precisionCoup(chancesAvant, chancesApres);
    if (estMeilleur || categorie === 'force' || categorie === 'theorie') {
        precision = 100;
    }

    const meilleurSan = uciVersSan(fenAvant, meilleurUci);

    // --- Explication ---
    const infos = {
        coup: coup,
        categorie: categorie,
        meilleurSan: meilleurSan,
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
        typeFaute: typeFaute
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
    const chancesListe = [];
    for (let i = 0; i < evals.length; i++) {
        chancesListe.push(chancesBlancs(evals[i].ev));
    }
    const precision = precisionDesJoueurs(chancesListe, coups);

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
