// =============================================================
//  explications.js
//  Explique un coup en français, simplement :
//  « Tu sors ton cavalier en f6 : une pièce de plus en jeu. »
//
//  1) S'il existe une note écrite à la main pour cette position
//     (notes-coups.js), on la prend.
//  2) Sinon, on regarde le coup avec chess.js et on construit
//     une explication automatique : roque, prise, échec, mat,
//     développement, pion au centre, pièce attaquée, etc.
// =============================================================

import { Chess } from '../vendor/chess.js';
import { NOTES_COUPS } from './notes-coups.js';

// Les noms des pièces
const NOMS = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' };

// La valeur des pièces (pour savoir si une attaque est dangereuse)
const VALEURS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// Les cases du centre
const CENTRE = ['d4', 'e4', 'd5', 'e5'];


// « le cavalier », « la dame »
function leNom(type) {
    if (type === 'r' || type === 'q') {
        return 'la ' + NOMS[type];
    }
    return 'le ' + NOMS[type];
}


// --- Qui joue : « Tu » ou « L'adversaire » ---
// On garde tout ce qu'il faut pour conjuguer les phrases.
function creerSujet(estToi) {
    return {
        toi: estToi,
        // Tu sors / L'adversaire sort
        il: estToi ? 'Tu' : 'L\'adversaire',
        // ton cavalier / son cavalier
        ton: function (type) {
            if (type === 'r' || type === 'q') {
                return (estToi ? 'ta ' : 'sa ') + NOMS[type];
            }
            return (estToi ? 'ton ' : 'son ') + NOMS[type];
        },
        // choisir le bon verbe : v('sors', 'sort')
        v: function (formeTu, formeIl) {
            return estToi ? formeTu : formeIl;
        }
    };
}


// « 3. » pour les Blancs, « 3... » pour les Noirs
export function numeroDuCoupTexte(index) {
    const numero = Math.floor(index / 2) + 1;
    if (index % 2 === 0) {
        return numero + '.';
    }
    return numero + '...';
}


// Le matériel de chaque camp (pion 1, cavalier/fou 3, tour 5, dame 9)
function materiel(jeu) {
    const total = { w: 0, b: 0 };
    const plateau = jeu.board();
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = plateau[r][c];
            if (piece && piece.type !== 'k') {
                total[piece.color] = total[piece.color] + VALEURS[piece.type];
            }
        }
    }
    return total;
}


// « un pion », « une pièce », « une tour »… pour une différence de matériel
function texteAvance(points) {
    if (points === 1) {
        return 'un pion';
    }
    if (points === 2) {
        return 'deux pions';
    }
    if (points === 3) {
        return 'une pièce';
    }
    if (points === 4) {
        return 'une pièce et un pion';
    }
    if (points === 5) {
        return 'une tour';
    }
    if (points === 9) {
        return 'une dame';
    }
    return points + ' points de matériel';
}


// Les pièces adverses attaquées par la pièce qui vient de jouer
// (seulement celles qui valent plus, ou qui ne sont pas défendues)
function piecesAttaquees(jeuApres, coup) {
    const adverse = coup.color === 'w' ? 'b' : 'w';
    const resultat = [];
    const plateau = jeuApres.board();
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = plateau[r][c];
            if (!piece || piece.color !== adverse || piece.type === 'k') {
                continue;
            }
            const caseCible = 'abcdefgh'[c] + (8 - r);
            const attaquants = jeuApres.attackers(caseCible, coup.color);
            if (attaquants.indexOf(coup.to) === -1) {
                continue;
            }
            const defendue = jeuApres.attackers(caseCible, adverse).length > 0;
            const coupTypePiece = coup.promotion ? coup.promotion : coup.piece;
            if (VALEURS[piece.type] > VALEURS[coupTypePiece] || !defendue) {
                if (piece.type === 'p' && defendue) {
                    continue;
                }
                resultat.push({ type: piece.type, case: caseCible });
            }
        }
    }
    return resultat;
}


// Les cases du centre que la pièce surveille après le coup
function centreSurveille(jeuApres, coup) {
    const resultat = [];
    for (let i = 0; i < CENTRE.length; i++) {
        const attaquants = jeuApres.attackers(CENTRE[i], coup.color);
        if (attaquants.indexOf(coup.to) !== -1) {
            resultat.push(CENTRE[i]);
        }
    }
    return resultat;
}


// Le côté où le roi a roqué ('roi', 'dame', ou null s'il est encore au centre)
function coteDuRoque(jeu, couleur) {
    const rangee = couleur === 'w' ? '1' : '8';
    const colonnes = 'abcdefgh';
    for (let i = 0; i < 8; i++) {
        const piece = jeu.get(colonnes[i] + rangee);
        if (piece && piece.type === 'k' && piece.color === couleur) {
            if (colonnes[i] === 'g' || colonnes[i] === 'h') {
                return 'roi';
            }
            if (colonnes[i] === 'a' || colonnes[i] === 'b' || colonnes[i] === 'c') {
                return 'dame';
            }
            return null;
        }
    }
    return null;
}


// La pièce était-elle en danger avant de bouger ?
// (attaquée par une pièce qui vaut moins, ou attaquée et pas défendue)
function etaitEnDanger(jeuAvant, coup) {
    const adverse = coup.color === 'w' ? 'b' : 'w';
    const attaquants = jeuAvant.attackers(coup.from, adverse);
    if (attaquants.length === 0) {
        return false;
    }
    for (let i = 0; i < attaquants.length; i++) {
        const piece = jeuAvant.get(attaquants[i]);
        if (VALEURS[piece.type] < VALEURS[coup.piece]) {
            return true;
        }
    }
    return jeuAvant.attackers(coup.from, coup.color).length === 0;
}


// Le premier pion de sa couleur devant une tour, sur sa colonne
function premierPionDevant(jeu, caseTour, couleur) {
    const colonne = caseTour[0];
    let rangee = parseInt(caseTour[1]);
    const sens = couleur === 'w' ? 1 : -1;
    rangee = rangee + sens;
    while (rangee >= 1 && rangee <= 8) {
        const piece = jeu.get(colonne + rangee);
        if (piece) {
            if (piece.type === 'p' && piece.color === couleur) {
                return { case: colonne + rangee, mien: true };
            }
            return null;
        }
        rangee = rangee + sens;
    }
    return null;
}


// Une case de départ des cavaliers et des fous ?
function estCaseDeDepart(coup) {
    const departs = {
        w: ['b1', 'g1', 'c1', 'f1'],
        b: ['b8', 'g8', 'c8', 'f8']
    };
    return departs[coup.color].indexOf(coup.from) !== -1;
}


// La colonne est-elle ouverte (aucun pion) ou semi-ouverte (pas de pion à moi) ?
function etatColonne(jeu, colonne, couleur) {
    let mesPions = 0;
    let sesPions = 0;
    for (let rangee = 1; rangee <= 8; rangee++) {
        const piece = jeu.get(colonne + rangee);
        if (piece && piece.type === 'p') {
            if (piece.color === couleur) {
                mesPions++;
            } else {
                sesPions++;
            }
        }
    }
    if (mesPions === 0 && sesPions === 0) {
        return 'ouverte';
    }
    if (mesPions === 0) {
        return 'semi-ouverte';
    }
    return 'fermee';
}


// Y a-t-il un pion de cette couleur sur cette case ?
function pionEn(jeu, caseVoulue, couleur) {
    const piece = jeu.get(caseVoulue);
    return piece && piece.type === 'p' && piece.color === couleur;
}


// L'explication d'un coup de pion (sans prise)
function textePion(coup, s, jeuApres) {
    const col = coup.to[0];
    const blanc = coup.color === 'w';
    const deuxCases = Math.abs(parseInt(coup.to[1]) - parseInt(coup.from[1])) === 2;
    const avance = s.il + ' ' + s.v('avances', 'avance') + ' le pion ' + col + ' en ' + coup.to;

    if (col === 'd' || col === 'e') {
        if (deuxCases) {
            return avance + ' : il prend de la place au centre et ouvre la route aux pièces.';
        }
        if (col === 'e') {
            return avance + ' : il soutient le centre et ouvre la diagonale du fou ' + (blanc ? 'f1' : 'f8') + '.';
        }
        return avance + ' : il soutient le centre et ouvre la diagonale du fou ' + (blanc ? 'c1' : 'c8') + '.';
    }
    if (col === 'c') {
        if (coup.to === 'c3') {
            return avance + ' : il prépare d4 (le pion c3 pourra le soutenir).';
        }
        if (coup.to === 'c6') {
            if (pionEn(jeuApres, 'd5', 'b')) {
                return avance + ' : il soutient le pion d5.';
            }
            return avance + ' : il soutient la case d5 et prépare ...d5.';
        }
        if (coup.to === 'c3' && pionEn(jeuApres, 'd4', 'w')) {
            return avance + ' : il soutient le pion d4.';
        }
        if (coup.to === 'c4') {
            return avance + ' : il attaque la case d5 et lutte pour le centre.';
        }
        if (coup.to === 'c5') {
            return avance + ' : il attaque la case d4 et lutte pour le centre.';
        }
        return avance + '.';
    }
    if (col === 'f') {
        if (coup.to === 'f4' || coup.to === 'f5') {
            return avance + ' : il attaque le centre, mais il découvre un peu ' + s.ton('k') + '.';
        }
        return avance + ' : il soutient le centre, mais il enlève la case ' + coup.to + ' au cavalier et affaiblit un peu ' + s.ton('k') + '.';
    }
    if (col === 'g') {
        if (coup.to === 'g3' || coup.to === 'g6') {
            return avance + ' : il prépare la sortie du fou en ' + (blanc ? 'g2' : 'g7') + ', sur la grande diagonale (le « fianchetto »).';
        }
        return avance + ' : une poussée agressive pour gagner de l\'espace à l\'aile roi.';
    }
    if (col === 'h') {
        if (coup.to === 'h3' || coup.to === 'h6') {
            return avance + ' : petit coup utile, il empêche un fou ou un cavalier de venir en ' + (blanc ? 'g4' : 'g5') + ' et donne de l\'air au roi.';
        }
        return avance + ' : il gagne de l\'espace à l\'aile roi et peut chasser les pièces adverses.';
    }
    if (col === 'a') {
        if (coup.to === 'a3' || coup.to === 'a6') {
            return avance + ' : il empêche une pièce de venir en ' + (blanc ? 'b4' : 'b5') + '.';
        }
        return avance + ' : il gagne de l\'espace à l\'aile dame.';
    }
    if (col === 'b') {
        if (coup.to === 'b3' || coup.to === 'b6') {
            return avance + ' : il prépare la sortie du fou en ' + (blanc ? 'b2' : 'b7') + ' (le « fianchetto »).';
        }
        return avance + ' : il gagne de l\'espace à l\'aile dame.';
    }
    return avance + '.';
}


// L'explication automatique d'un coup
function texteAutomatique(jeuAvant, coup, jeuApres, coupPrecedent, s) {
    const phrases = [];
    const adverse = coup.color === 'w' ? 'b' : 'w';

    // --- 1) Le roque ---
    if (coup.flags.indexOf('k') !== -1 || coup.flags.indexOf('q') !== -1) {
        const cote = coup.flags.indexOf('k') !== -1 ? 'roi' : 'dame';
        phrases.push(s.il + ' ' + s.v('roques', 'roque') + ' côté ' + cote + ' : le roi est à l\'abri derrière ses pions et la tour entre en jeu.');
        const autreCote = coteDuRoque(jeuApres, adverse);
        if (s.toi) {
            phrases.push('Ton style : ne touche plus aux pions devant ce roi.');
            if (autreCote && autreCote !== cote) {
                phrases.push('Son roi est de l\'autre côté : pousse tes pions de l\'aile ' + autreCote + ' vers lui !');
            } else {
                phrases.push('Ton attaque de pions se fera à l\'aile ' + (cote === 'roi' ? 'dame' : 'roi') + '.');
            }
        } else {
            const monCote = coteDuRoque(jeuApres, adverse);
            if (monCote && monCote !== cote) {
                phrases.push('Ton roi est de l\'autre côté : tes pions de l\'aile ' + cote + ' peuvent foncer sur son roi !');
            } else if (monCote) {
                phrases.push('Même côté que ton roi : attaque avec tes pièces, ou avec les pions de l\'autre aile.');
            } else {
                phrases.push('Si tu roques de l\'autre côté, tes pions de l\'aile ' + cote + ' pourront foncer sur son roi.');
            }
        }
        if (jeuApres.isCheck()) {
            phrases.push('Et c\'est échec !');
        }
        return phrases.join(' ');
    }

    // --- 2) Le mat ---
    if (jeuApres.isCheckmate()) {
        let texte = 'Échec et mat ! ' + leNom(coup.piece).charAt(0).toUpperCase() + leNom(coup.piece).slice(1) + ' en ' + coup.to + ' donne mat : le roi ne peut plus s\'échapper.';
        if (coup.captured) {
            texte = 'Échec et mat ! ' + s.il + ' ' + s.v('prends', 'prend') + ' en ' + coup.to + ' et le roi ne peut plus s\'échapper.';
        }
        return texte + ' La partie est finie.';
    }

    // --- 3) La prise ---
    if (coup.captured) {
        const reprise = coupPrecedent && coupPrecedent.captured && coupPrecedent.to === coup.to;
        let phrase = '';
        if (reprise) {
            phrase = s.il + ' ' + s.v('reprends', 'reprend') + ' en ' + coup.to + ' avec ' + s.ton(coup.piece) + '.';
        } else if (coup.flags.indexOf('e') !== -1) {
            phrase = s.il + ' ' + s.v('prends', 'prend') + ' le pion « en passant » avec ' + s.ton('p') + '.';
        } else {
            phrase = s.il + ' ' + s.v('prends', 'prend') + ' ' + leNom(coup.captured) + ' en ' + coup.to + ' avec ' + s.ton(coup.piece) + '.';
        }
        phrases.push(phrase);

        // Le matériel après la prise
        const m = materiel(jeuApres);
        const difference = m.w - m.b;
        const peutReprendre = jeuApres.attackers(coup.to, adverse).length > 0;
        if (difference === 0) {
            phrases.push('Le matériel est égal.');
        } else {
            const enAvance = difference > 0 ? 'w' : 'b';
            const quiAvance = (enAvance === coup.color) === s.toi ? 'Tu as' : 'L\'adversaire a';
            let phraseMateriel = quiAvance + ' ' + texteAvance(Math.abs(difference)) + ' de plus';
            if (peutReprendre && enAvance === coup.color) {
                phraseMateriel = 'Pour l\'instant, ' + quiAvance.charAt(0).toLowerCase() + quiAvance.slice(1) + ' ' + texteAvance(Math.abs(difference)) + ' de plus, mais ' + leNom(coup.promotion ? coup.promotion : coup.piece) + ' en ' + coup.to + ' peut être repris';
            }
            phrases.push(phraseMateriel + '.');
        }
    } else if (coup.promotion) {
        // --- 4) La promotion ---
        phrases.push('Le pion arrive au bout et devient ' + (coup.promotion === 'q' ? 'une dame' : leNom(coup.promotion).replace('le ', 'un ').replace('la ', 'une ')) + ' !');
    } else if (coup.piece === 'p') {
        // --- 5) Un coup de pion ---
        phrases.push(textePion(coup, s, jeuApres));
    } else if ((coup.piece === 'n' || coup.piece === 'b') && estCaseDeDepart(coup)) {
        // --- 6) Le développement d'un cavalier ou d'un fou ---
        let phrase = s.il + ' ' + s.v('sors', 'sort') + ' ' + s.ton(coup.piece) + ' en ' + coup.to + ' : une pièce de plus en jeu (le développement).';
        const centre = centreSurveille(jeuApres, coup);
        if (centre.length > 0) {
            phrase = phrase + ' Il surveille le centre (' + centre.join(', ') + ').';
        }
        phrases.push(phrase);
    } else if (coup.piece === 'q') {
        // --- 7) La dame ---
        let phrase = s.ton('q').charAt(0).toUpperCase() + s.ton('q').slice(1) + ' va en ' + coup.to + '.';
        if (etaitEnDanger(jeuAvant, coup)) {
            phrase = phrase + ' Elle était attaquée : elle se met à l\'abri.';
        } else if (coup.from === (coup.color === 'w' ? 'd1' : 'd8') && jeuAvant.moveNumber() <= 6) {
            phrase = phrase + ' Sortir la dame tôt est risqué : les pièces adverses peuvent la chasser en se développant (perte de temps).';
        }
        phrases.push(phrase);
    } else if (coup.piece === 'r') {
        // --- 8) La tour ---
        let phrase = s.ton('r').charAt(0).toUpperCase() + s.ton('r').slice(1) + ' va en ' + coup.to + '.';
        const etat = etatColonne(jeuApres, coup.to[0], coup.color);
        const pionDevant = premierPionDevant(jeuApres, coup.to, coup.color);
        if (etaitEnDanger(jeuAvant, coup)) {
            phrase = phrase + ' Elle était attaquée : elle se met à l\'abri.';
        } else if (pionDevant) {
            phrase = phrase + ' Elle se place derrière ' + (s.toi ? 'ton' : 'son') + ' pion ' + pionDevant.case + ' : elle le soutient et sera prête quand la colonne s\'ouvrira.';
        } else if (etat === 'ouverte') {
            phrase = phrase + ' Elle se met sur une colonne ouverte (sans pions) : elle met la pression.';
        } else if (etat === 'semi-ouverte') {
            phrase = phrase + ' Pas de pion à elle sur cette colonne : elle met la pression sur la case ' + coup.to[0] + '.';
        }
        phrases.push(phrase);
    } else if (coup.piece === 'k') {
        // --- 9) Le roi (sans roquer) ---
        let phrase = 'Le roi va en ' + coup.to + '.';
        const droits = jeuAvant.getCastlingRights(coup.color);
        if (droits.k || droits.q) {
            phrase = phrase + ' Attention : il ne pourra plus roquer.';
        }
        phrases.push(phrase);
    } else {
        // --- 10) Un cavalier ou un fou qui rejoue ---
        let phrase = s.ton(coup.piece).charAt(0).toUpperCase() + s.ton(coup.piece).slice(1) + ' va en ' + coup.to + '.';
        if (etaitEnDanger(jeuAvant, coup)) {
            phrase = phrase + ' Il était attaqué : il se met à l\'abri.';
        } else {
            const centre = centreSurveille(jeuApres, coup);
            if (centre.length > 0) {
                phrase = phrase + ' Il surveille le centre (' + centre.join(', ') + ').';
            }
        }
        phrases.push(phrase);
    }

    // --- Les menaces : une pièce adverse attaquée ---
    const attaquees = piecesAttaquees(jeuApres, coup);
    if (attaquees.length > 0 && !jeuApres.isCheck()) {
        const cible = attaquees[0];
        if (s.toi) {
            phrases.push('Tu attaques ' + leNom(cible.type) + ' en ' + cible.case + ' !');
        } else {
            phrases.push('Attention : il attaque ' + (cible.type === 'r' || cible.type === 'q' ? 'ta ' : 'ton ') + NOMS[cible.type] + ' en ' + cible.case + ' !');
        }
    }

    // --- L'échec ---
    if (jeuApres.isCheck()) {
        if (s.toi) {
            phrases.push('Échec ! Le roi adverse doit bouger, se protéger ou prendre ta pièce.');
        } else {
            phrases.push('Échec à ton roi ! Tu dois bouger le roi, te protéger ou prendre la pièce.');
        }
    }

    return phrases.join(' ');
}


// =============================================================
//  La fonction principale
//  coups   : les coups de la ligne (en SAN)
//  index   : le coup à expliquer (0 = le premier coup)
//  infos   : { ouverture (l'id de la fiche), couleurToi ('w' ou 'b') }
//  Résultat : { numero, san, toi, texte, note (vrai si écrit à la main) }
// =============================================================
export function expliquerCoup(coups, index, infos) {
    const jeu = new Chess();
    let coupPrecedent = null;
    for (let i = 0; i < index; i++) {
        coupPrecedent = jeu.move(coups[i]);
    }
    const jeuAvant = new Chess(jeu.fen());
    const coup = jeu.move(coups[index]);
    const estToi = coup.color === infos.couleurToi;
    const s = creerSujet(estToi);

    // 1) Une note écrite à la main pour cette position ?
    const cle = coups.slice(0, index + 1).join(' ');
    const notes = NOTES_COUPS[infos.ouverture];
    let texte = '';
    let note = false;
    if (notes && notes[cle]) {
        texte = notes[cle];
        note = true;
    } else {
        // 2) Sinon, l'explication automatique
        texte = texteAutomatique(jeuAvant, coup, jeu, coupPrecedent, s);
    }

    return {
        numero: numeroDuCoupTexte(index),
        san: coup.san,
        toi: estToi,
        couleur: coup.color,
        texte: texte,
        note: note,
        mat: jeu.isCheckmate(),
        echec: jeu.isCheck()
    };
}
