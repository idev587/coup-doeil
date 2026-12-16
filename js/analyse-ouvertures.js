// =============================================================
//  analyse-ouvertures.js
//  Pour chaque partie : as-tu bien appliqué la théorie ?
//    - combien de coups de théorie tu as joués
//    - qui est sorti de la théorie en premier, et avec quel coup
//    - le coup de la théorie à cet endroit
//    - ta précision pendant l'ouverture (tes 10 premiers coups)
//  Marche même sans Stockfish (mais alors on ne sait pas si ta
//  sortie de théorie était une bonne idée).
// =============================================================

import { Chess } from '../vendor/chess.js';
import { etat } from './etat.js';
import { estAnalysee } from './file-analyse.js';
import { chercherPosition } from './livre.js';
import { lirePgn } from './pgn.js';
import { decouperOuverture } from './ouvertures-fr.js';


// Les coups qui comptent comme « aussi bon que la théorie »
const TOP = ['brillant', 'genial', 'meilleur', 'excellent', 'theorie', 'force'];

// On garde le résultat pour ne pas tout recalculer
const memoire = {};


// Les coups (SAN) et les positions (FEN) d'une partie
function coupsEtPositions(partie) {
    if (estAnalysee(partie.id)) {
        const analyse = etat.analyses[partie.id];
        const sans = [];
        for (let i = 0; i < analyse.coups.length; i++) {
            sans.push(analyse.coups[i].san);
        }
        return { sans: sans, positions: analyse.positions, coups: analyse.coups };
    }

    const lecture = lirePgn(partie.pgn);
    const jeu = new Chess();
    const positions = [jeu.fen()];
    const sans = [];
    for (let i = 0; i < lecture.coups.length && i < 40; i++) {
        try {
            jeu.move(lecture.coups[i].san);
        } catch (erreur) {
            break;
        }
        sans.push(lecture.coups[i].san);
        positions.push(jeu.fen());
    }
    return { sans: sans, positions: positions, coups: null };
}


// Les coups de la théorie depuis une position (ceux qui restent dans le livre)
export function coupsDeTheorie(fen) {
    const jeu = new Chess(fen);
    const coups = jeu.moves({ verbose: true });
    const resultat = [];
    for (let i = 0; i < coups.length; i++) {
        const copie = new Chess(fen);
        copie.move(coups[i]);
        if (chercherPosition(copie.fen()) !== null) {
            resultat.push(coups[i].san);
        }
    }
    return resultat;
}


// "1.e4 e6 2.Nf3" à partir d'une liste de coups
export function ecrireLigne(sans, combien) {
    let texte = '';
    for (let i = 0; i < combien && i < sans.length; i++) {
        if (i % 2 === 0) {
            texte = texte + (i / 2 + 1) + '.';
        }
        texte = texte + sans[i] + ' ';
    }
    return texte.trim();
}


// Le numéro du coup pour le texte : "4." (Blancs) ou "4..." (Noirs)
export function numeroDuCoup(indexPly) {
    const numero = Math.floor(indexPly / 2) + 1;
    if (indexPly % 2 === 0) {
        return numero + '.';
    }
    return numero + '...';
}


export function analyserOuverture(partie) {
    const analysee = estAnalysee(partie.id);
    const cle = partie.id + (analysee ? '|a' : '|p');
    if (memoire[cle]) {
        return memoire[cle];
    }

    const donnees = coupsEtPositions(partie);
    const moi = partie.couleur;

    // 1) On rejoue tant qu'on reste dans la théorie
    let sortiePly = null;
    let nomPly = 0;
    let nom = '';
    let mesCoupsTheorie = 0;
    for (let i = 0; i < donnees.sans.length; i++) {
        const info = chercherPosition(donnees.positions[i + 1]);
        if (info === null) {
            sortiePly = i;
            break;
        }
        if (info.nom) {
            nom = info.nom;
            nomPly = i + 1;
        }
        const couleurDuCoup = (i % 2 === 0) ? 'w' : 'b';
        if (couleurDuCoup === moi) {
            mesCoupsTheorie++;
        }
    }

    if (!nom && partie.ouverture && partie.ouverture.nom) {
        nom = partie.ouverture.nom;
    }
    const morceaux = decouperOuverture(nom);

    // 2) La sortie de théorie : qui, avec quel coup, et ce que disait la théorie
    let sortie = null;
    if (sortiePly !== null) {
        const couleurSortie = (sortiePly % 2 === 0) ? 'w' : 'b';
        let categorie = null;
        if (donnees.coups && donnees.coups[sortiePly]) {
            categorie = donnees.coups[sortiePly].categorie;
        }
        sortie = {
            ply: sortiePly,
            parMoi: couleurSortie === moi,
            san: donnees.sans[sortiePly],
            numero: numeroDuCoup(sortiePly),
            categorie: categorie,
            theorie: coupsDeTheorie(donnees.positions[sortiePly]).slice(0, 3)
        };
    }

    // 3) Théorie suivie ?
    //    oui : l'adversaire est sorti le premier, ou toi avec un coup aussi bon
    //    non : tu es sorti le premier avec un coup moins bon
    //    null : tu es sorti le premier mais la partie n'est pas encore analysée
    let suivie = true;
    if (sortie && sortie.parMoi) {
        if (sortie.categorie === null) {
            suivie = null;
        } else {
            suivie = TOP.indexOf(sortie.categorie) !== -1;
        }
    }

    // 4) Ta précision dans l'ouverture (tes 10 premiers coups, avec Stockfish)
    let precisionOuverture = null;
    if (donnees.coups) {
        let somme = 0;
        let nombre = 0;
        for (let i = 0; i < donnees.coups.length && i < 20; i++) {
            const c = donnees.coups[i];
            if (c.couleur === moi && typeof c.precision === 'number') {
                somme = somme + c.precision;
                nombre++;
            }
        }
        if (nombre > 0) {
            precisionOuverture = somme / nombre;
        }
    }

    const resultat = {
        famille: morceaux.famille,
        variante: morceaux.variante || '',
        ligne: ecrireLigne(donnees.sans, nomPly),
        mesCoupsTheorie: mesCoupsTheorie,
        sortie: sortie,
        suivie: suivie,
        precisionOuverture: precisionOuverture
    };
    memoire[cle] = resultat;
    return resultat;
}
