// =============================================================
//  file-analyse.js
//  La "file d'attente" des analyses : les parties attendent
//  leur tour et Stockfish les analyse une par une.
// =============================================================

import { etat, notifier, trouverPartie, estAnalysable } from './etat.js';
import { Moteur } from './moteur.js';
import { analyserPartie, VERSION_ANALYSE } from './analyse.js';
import { ecrireAnalyse } from './stockage.js';


let moteur = null;
let enMarche = false;
let controle = { annule: false };


export function estAnalysee(id) {
    const analyse = etat.analyses[id];
    return analyse !== undefined && analyse !== null && analyse.version === VERSION_ANALYSE;
}


// Ajoute une partie à la file (au début si "enPremier")
export function ajouterALaFile(id, enPremier) {
    if (estAnalysee(id) || etat.enCours === id) {
        return;
    }

    const index = etat.file.indexOf(id);
    if (index !== -1) {
        if (!enPremier) {
            return;
        }
        etat.file.splice(index, 1);
    }

    if (enPremier) {
        etat.file.unshift(id);
    } else {
        etat.file.push(id);
    }

    delete etat.erreursAnalyse[id];
    notifier('file');
    demarrerBoucle();
}


// Les N parties les plus récentes pas encore analysées
export function remplirFileAuto() {
    let ajoutees = 0;

    for (let i = 0; i < etat.parties.length; i++) {
        if (ajoutees >= etat.reglages.nbAuto) {
            break;
        }
        const partie = etat.parties[i];
        if (!estAnalysable(partie)) {
            continue;
        }
        ajoutees++;
        if (!estAnalysee(partie.id) && etat.erreursAnalyse[partie.id] === undefined) {
            ajouterALaFile(partie.id, false);
        }
    }
}


// Combien de parties restent à faire (la file + celle en cours)
export function nombreRestant() {
    let restant = etat.file.length;
    if (etat.enCours !== null) {
        restant = restant + 1;
    }
    return restant;
}


// Les parties de la liste qui ne sont pas encore analysées
export function partiesNonAnalysees(parties) {
    const liste = [];
    for (let i = 0; i < parties.length; i++) {
        const partie = parties[i];
        if (estAnalysable(partie) && !estAnalysee(partie.id)) {
            liste.push(partie);
        }
    }
    return liste;
}


// « Tout analyser » : toutes les parties de la liste vont dans la file,
// de la plus récente à la plus ancienne
export function toutAnalyser(parties) {
    const aFaire = partiesNonAnalysees(parties);
    for (let i = 0; i < aFaire.length; i++) {
        const id = aFaire[i].id;
        delete etat.erreursAnalyse[id];
        if (etat.file.indexOf(id) === -1 && etat.enCours !== id) {
            etat.file.push(id);
        }
    }
    etat.lot = { total: nombreRestant() };
    notifier('file');
    demarrerBoucle();
}


// Arrête « Tout analyser » (la partie en cours se termine quand même)
export function arreterLot() {
    etat.file = [];
    etat.lot = null;
    notifier('file');
}


// Arrête tout (ex. quand on change de compte)
export function viderFile() {
    etat.file = [];
    etat.lot = null;
    controle.annule = true;
    if (moteur) {
        moteur.arreter();
        moteur = null;
    }
    enMarche = false;
    etat.enCours = null;
    etat.progression = 0;
    notifier('file');
}


async function demarrerBoucle() {
    if (enMarche) {
        return;
    }
    enMarche = true;
    controle = { annule: false };
    const monControle = controle;

    while (etat.file.length > 0 && !monControle.annule) {
        const id = etat.file.shift();
        const partie = trouverPartie(id);

        if (!partie || estAnalysee(id)) {
            continue;
        }

        etat.enCours = id;
        etat.progression = 0;
        notifier('file');

        try {
            if (!moteur) {
                moteur = new Moteur();
            }

            const resultat = await analyserPartie(partie.pgn, moteur, {
                profondeur: etat.reglages.profondeur,
                controle: monControle,
                surProgression: function (fraction) {
                    etat.progression = fraction;
                    notifier('progression');
                }
            });

            resultat.id = id;
            etat.analyses[id] = resultat;
            await ecrireAnalyse(resultat);
            notifier('analyse');

        } catch (erreur) {
            if (monControle.annule) {
                break;
            }
            console.error('Analyse impossible', id, erreur);
            etat.erreursAnalyse[id] = 'Analyse impossible';
            if (moteur) {
                moteur.arreter();
                moteur = null;
            }
        }

        etat.enCours = null;
        etat.progression = 0;
        notifier('file');
    }

    if (controle === monControle) {
        enMarche = false;
        // « Tout analyser » est fini
        if (etat.lot !== null && etat.file.length === 0) {
            etat.lot = null;
            notifier('file');
        }
    }
}
