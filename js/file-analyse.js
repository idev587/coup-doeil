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


// Arrête tout (ex. quand on change de compte)
export function viderFile() {
    etat.file = [];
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
    }
}
