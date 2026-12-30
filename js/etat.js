// =============================================================
//  etat.js
//  L'état du site, partagé par toutes les pages :
//  le compte, ses parties, les analyses déjà faites, etc.
//  + un petit système "abonnement" : quand quelque chose change,
//    les pages qui écoutent sont prévenues.
// =============================================================

import { lireReglage, ecrireReglage } from './stockage.js';


export const etat = {
    pseudo: '',
    profil: null,
    stats: null,

    chargement: false,
    erreur: null,

    listeMois: [],          // toutes les adresses de mois chez chess.com
    moisCharges: 0,         // combien de mois (en partant du plus récent) sont chargés
    parties: [],            // parties préparées, de la plus récente à la plus ancienne

    analyses: {},           // id de partie -> analyse

    file: [],               // ids des parties qui attendent l'analyse
    enCours: null,          // id de la partie en cours d'analyse
    lot: null,              // « Tout analyser » : { total } pendant que ça tourne
    progression: 0,         // 0 à 1
    erreursAnalyse: {},     // id -> message

    actions: {},            // fonctions partagées (ex. charger plus de mois)

    reglages: {
        // 13 = la profondeur sur laquelle la précision a été calibrée (la plus proche de chess.com)
        profondeur: lireReglage('profondeur2', 13),
        nbAuto: lireReglage('nbAuto', 10),
        pieces: piecesDeDepart(),
        plateau: lireReglage('plateau', 'vert')
    }
};


// Le jeu de pièces : Tatiana par défaut (le plus proche du style de chess.com).
// Une seule fois : si tu avais l'ancien défaut (Maestro), on passe à Tatiana.
function piecesDeDepart() {
    if (!lireReglage('pieces-v17', false)) {
        ecrireReglage('pieces-v17', true);
        if (lireReglage('pieces', 'maestro') === 'maestro') {
            ecrireReglage('pieces', 'tatiana');
        }
    }
    return lireReglage('pieces', 'tatiana');
}


const abonnes = [];

// Une page s'abonne : sa fonction sera appelée à chaque changement
export function abonner(fonction) {
    abonnes.push(fonction);
}

// Prévient tout le monde. type = 'progression', 'analyse', 'parties', ...
export function notifier(type) {
    for (let i = 0; i < abonnes.length; i++) {
        abonnes[i](type);
    }
}


// Trouve une partie par son id
export function trouverPartie(id) {
    for (let i = 0; i < etat.parties.length; i++) {
        if (etat.parties[i].id === id) {
            return etat.parties[i];
        }
    }
    return null;
}


// Infos du point de vue du joueur : moi / l'adversaire
export function moiEtAdversaire(partie) {
    if (partie.couleur === 'w') {
        return { moi: partie.blancs, adversaire: partie.noirs };
    }
    return { moi: partie.noirs, adversaire: partie.blancs };
}


export function estAnalysable(partie) {
    return partie.regles === 'chess' && partie.pgn !== '';
}


// Les jeux de pièces et les couleurs d'échiquier au choix
export const JEUX_PIECES = [
    { cle: 'tatiana', nom: 'Tatiana' },
    { cle: 'maestro', nom: 'Maestro' },
    { cle: 'gioco', nom: 'Gioco' },
    { cle: 'staunty', nom: 'Staunty' },
    { cle: 'cardinal', nom: 'Cardinal' },
    { cle: 'california', nom: 'California' },
    { cle: 'classique', nom: 'Classique' }
];

export const PLATEAUX = [
    { cle: 'vert', nom: 'Vert', claire: '#eeeed5', foncee: '#7a9a57' },
    { cle: 'bois', nom: 'Bois', claire: '#f0d9b5', foncee: '#b58863' },
    { cle: 'glacier', nom: 'Glacier', claire: '#e3e8f3', foncee: '#7186b3' },
    { cle: 'ardoise', nom: 'Ardoise', claire: '#dee3e6', foncee: '#8ca2ad' },
    { cle: 'nuit', nom: 'Nuit', claire: '#c6cbd8', foncee: '#4d5874' }
];


export const NOMS_CADENCES = {
    bullet: 'Bullet',
    blitz: 'Blitz',
    rapid: 'Rapide',
    daily: 'Journalier'
};


export function echapper(texte) {
    if (texte === null || texte === undefined) {
        return '';
    }
    return String(texte)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
