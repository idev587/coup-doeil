// =============================================================
//  api.js
//  Va chercher les données publiques de chess.com
//  (API officielle gratuite : https://api.chess.com/pub/...)
// =============================================================

const BASE = 'https://api.chess.com/pub/player/';


function attendre(ms) {
    return new Promise(function (resoudre) {
        setTimeout(resoudre, ms);
    });
}


// Lit une adresse et renvoie le JSON (réessaie 3 fois si besoin)
async function lireJson(adresse) {
    let derniereErreur = null;

    for (let essai = 0; essai < 3; essai++) {
        try {
            const reponse = await fetch(adresse);

            if (reponse.status === 404) {
                const erreur = new Error('introuvable');
                erreur.code = 404;
                throw erreur;
            }

            // 429 = trop de demandes d'un coup : on attend un peu
            if (reponse.status === 429) {
                await attendre(1500 * (essai + 1));
                continue;
            }

            if (!reponse.ok) {
                throw new Error('Erreur ' + reponse.status);
            }

            return await reponse.json();

        } catch (erreur) {
            if (erreur.code === 404) {
                throw erreur;
            }
            derniereErreur = erreur;
            await attendre(800 * (essai + 1));
        }
    }

    throw derniereErreur;
}


export async function chargerProfil(pseudo) {
    return await lireJson(BASE + encodeURIComponent(pseudo.toLowerCase()));
}


export async function chargerStats(pseudo) {
    try {
        return await lireJson(BASE + encodeURIComponent(pseudo.toLowerCase()) + '/stats');
    } catch (erreur) {
        return null;
    }
}


// Liste des mois où le joueur a des parties (du plus ancien au plus récent)
export async function chargerListeMois(pseudo) {
    const donnees = await lireJson(BASE + encodeURIComponent(pseudo.toLowerCase()) + '/games/archives');
    return donnees.archives || [];
}


// Toutes les parties d'un mois
export async function chargerMois(adresse) {
    const donnees = await lireJson(adresse);
    return donnees.games || [];
}


// -------------------------------------------------------------
//  Transforme une partie de l'API en objet simple pour le site
// -------------------------------------------------------------

const RAISONS = {
    checkmated: 'par mat',
    resigned: 'par abandon',
    timeout: 'au temps',
    abandoned: 'partie abandonnée',
    lose: '',
    agreed: 'par accord',
    repetition: 'par répétition',
    stalemate: 'par pat',
    insufficient: 'matériel insuffisant',
    '50move': 'règle des 50 coups',
    timevsinsufficient: 'temps contre matériel insuffisant',
    kingofthehill: 'roi au centre',
    threecheck: 'trois échecs',
    bughousepartnerlose: 'partenaire'
};

const NULLES = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];


export function preparerPartie(jeu, pseudo) {
    const moi = pseudo.toLowerCase();
    let couleur = 'w';
    if (jeu.black && jeu.black.username && jeu.black.username.toLowerCase() === moi) {
        couleur = 'b';
    }

    const blancs = jeu.white || {};
    const noirs = jeu.black || {};
    let monResultat = blancs.result;
    let sonResultat = noirs.result;
    if (couleur === 'b') {
        monResultat = noirs.result;
        sonResultat = blancs.result;
    }

    let resultat = 'defaite';
    let raison = RAISONS[monResultat] || '';
    if (monResultat === 'win') {
        resultat = 'victoire';
        raison = RAISONS[sonResultat] || '';
    } else if (NULLES.indexOf(monResultat) !== -1) {
        resultat = 'nulle';
    }

    // La précision de chess.com (seulement si la partie a été revue sur chess.com)
    let precisionChessCom = null;
    if (jeu.accuracies && jeu.accuracies.white !== undefined && jeu.accuracies.black !== undefined) {
        precisionChessCom = { w: parseFloat(jeu.accuracies.white), b: parseFloat(jeu.accuracies.black) };
    }

    return {
        precisionChessCom: precisionChessCom,
        id: jeu.uuid || jeu.url,
        url: jeu.url,
        pgn: jeu.pgn || '',
        fin: jeu.end_time || 0,
        cadence: jeu.time_class || 'rapid',
        controleTemps: jeu.time_control || '',
        regles: jeu.rules || 'chess',
        classee: jeu.rated,
        eco: jeu.eco || '',
        blancs: { nom: blancs.username || '?', elo: blancs.rating || '' },
        noirs: { nom: noirs.username || '?', elo: noirs.rating || '' },
        couleur: couleur,
        resultat: resultat,
        raison: raison
    };
}
