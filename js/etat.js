// =============================================================
//  etat.js
//  L'état du site, partagé par toutes les pages :
//  le compte, ses parties, les analyses déjà faites, etc.
//  + un petit système "abonnement" : quand quelque chose change,
//    les pages qui écoutent sont prévenues.
// =============================================================

import { lireReglage } from './stockage.js';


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
    progression: 0,         // 0 à 1
    erreursAnalyse: {},     // id -> message

    actions: {},            // fonctions partagées (ex. charger plus de mois)

    reglages: {
        profondeur: lireReglage('profondeur', 18),
        nbAuto: lireReglage('nbAuto', 10)
    }
};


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
