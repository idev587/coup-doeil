// =============================================================
//  voix.js
//  Le coach parle (comme celui de chess.com), gratuitement :
//  on utilise la voix qui est déjà dans ton navigateur
//  (Web Speech API, « speechSynthesis »). Rien à installer,
//  rien à payer, ça marche sur Chrome, Edge, Safari et le téléphone.
//
//  On choisit une voix française de France (pas du Québec)
//  quand il y en a une. Tu peux en choisir une autre dans les réglages.
// =============================================================

import { lireReglage, ecrireReglage } from './stockage.js';

let attente = null;          // pour ne pas parler pendant qu'on fait défiler les coups vite
let derniereCle = '';        // le dernier texte dit (pour ne pas le répéter)


// Le navigateur sait-il parler ?
export function voixDisponible() {
    return typeof window !== 'undefined'
        && 'speechSynthesis' in window
        && typeof window.SpeechSynthesisUtterance !== 'undefined';
}


// La voix est-elle allumée ? (oui par défaut)
export function voixActive() {
    return voixDisponible() && lireReglage('voix-coach', true) === true;
}


// Allumer / éteindre la voix. Renvoie le nouvel état.
export function basculerVoix() {
    const nouveau = !voixActive();
    ecrireReglage('voix-coach', nouveau);
    if (!nouveau) {
        taire();
    }
    derniereCle = '';
    return nouveau;
}


// -------------------------------------------------------------
//  Choisir la voix
// -------------------------------------------------------------

// Les voix qu'on préfère (les plus naturelles d'abord), en français de France
const PREFEREES = ['denise', 'henri', 'vivienne', 'remy', 'eloise', 'google français', 'hortense', 'julie', 'paul', 'thomas', 'audrey', 'aurélie', 'marie'];


// Une note pour classer les voix : plus c'est haut, mieux c'est
function noteDeLaVoix(voix) {
    const nom = voix.name.toLowerCase();
    const langue = (voix.lang || '').toLowerCase().replace('_', '-');
    let note = 0;
    if (langue === 'fr-fr') {
        note = note + 100;
    } else if (langue === 'fr-ca') {
        note = note - 50;      // pas d'accent québécois si on a le choix
    }
    if (nom.indexOf('natural') !== -1 || nom.indexOf('online') !== -1) {
        note = note + 40;      // les voix « naturelles » de Microsoft Edge
    }
    if (nom.indexOf('google') !== -1) {
        note = note + 25;
    }
    for (let i = 0; i < PREFEREES.length; i++) {
        if (nom.indexOf(PREFEREES[i]) !== -1) {
            note = note + 20 - i;
            break;
        }
    }
    return note;
}


// Toutes les voix françaises, les meilleures d'abord
export function voixFrancaises() {
    if (!voixDisponible()) {
        return [];
    }
    const toutes = window.speechSynthesis.getVoices();
    const francaises = [];
    for (let i = 0; i < toutes.length; i++) {
        const langue = (toutes[i].lang || '').toLowerCase();
        if (langue.indexOf('fr') === 0) {
            francaises.push(toutes[i]);
        }
    }
    francaises.sort(function (a, b) {
        return noteDeLaVoix(b) - noteDeLaVoix(a);
    });
    return francaises;
}


// La voix du coach : celle que tu as choisie, sinon la meilleure
export function voixDuCoach() {
    const liste = voixFrancaises();
    const choisie = lireReglage('voix-nom', '');
    for (let i = 0; i < liste.length; i++) {
        if (liste[i].name === choisie) {
            return liste[i];
        }
    }
    if (liste.length > 0) {
        return liste[0];
    }
    return null;
}


export function choisirVoix(nom) {
    ecrireReglage('voix-nom', nom);
}


// Les voix arrivent parfois un peu après le chargement de la page
export function quandLesVoixSontPretes(fonction) {
    if (!voixDisponible()) {
        return;
    }
    window.speechSynthesis.addEventListener('voiceschanged', fonction);
}


// -------------------------------------------------------------
//  Lire les coups en mots : « Qxa1+ » -> « dame prend a1, échec »
// -------------------------------------------------------------
const NOMS = { K: 'roi', Q: 'dame', R: 'tour', B: 'fou', N: 'cavalier' };
const PROMOTIONS = { Q: 'dame', R: 'tour', B: 'fou', N: 'cavalier' };


function coupEnMots(san) {
    let texte = san;
    let fin = '';
    if (texte.indexOf('#') !== -1) {
        fin = ', échec et mat';
    } else if (texte.indexOf('+') !== -1) {
        fin = ', échec';
    }
    texte = texte.replace('#', '').replace('+', '');

    if (texte === 'O-O') {
        return 'petit roque' + fin;
    }
    if (texte === 'O-O-O') {
        return 'grand roque' + fin;
    }

    // La promotion (ex. « e8=Q »)
    let promotion = '';
    const egal = texte.indexOf('=');
    if (egal !== -1) {
        promotion = ', promotion en ' + PROMOTIONS[texte.charAt(egal + 1)];
        texte = texte.slice(0, egal);
    }

    const caseArrivee = texte.slice(-2);
    const prend = texte.indexOf('x') !== -1;
    let piece = NOMS[texte.charAt(0)];
    if (!piece) {
        piece = 'pion';
        if (!prend) {
            return caseArrivee + promotion + fin;      // « e4 »
        }
    }
    if (prend) {
        return piece + ' prend ' + caseArrivee + promotion + fin;
    }
    return piece + ' ' + caseArrivee + promotion + fin;
}


// Le texte tel qu'il doit être dit à voix haute
export function texteParle(texte) {
    let resultat = texte;

    // Les coups (Nf3, exd5, Qxa1+, O-O, e8=Q...)
    resultat = resultat.replace(/\bO-O-O[+#]?|\bO-O[+#]?|\b[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?/g, function (coup, position, chaine) {
        // Une simple case (« en a1 ») reste comme elle est
        if (/^[a-h][1-8]$/.test(coup)) {
            return coup;
        }
        let mots = coupEnMots(coup);
        // « dame prend a1, échec, était meilleur » : une petite pause après « échec »
        const suivant = chaine.charAt(position + coup.length);
        if (mots.indexOf('échec') !== -1 && suivant === ' ') {
            mots = mots + ',';
        }
        return mots;
    });

    // Les évaluations : « +0.6 » -> « plus 0,6 »
    resultat = resultat.replace(/([+-])(\d+)\.(\d+)/g, function (tout, signe, entier, decimales) {
        return (signe === '+' ? 'plus ' : 'moins ') + entier + ',' + decimales;
    });
    resultat = resultat.replace(/(\d+)\.(\d+)/g, '$1,$2');

    // Pas de « deux points » lus à voix haute
    resultat = resultat.replace(/ : /g, ', ');
    return resultat;
}


// -------------------------------------------------------------
//  Parler
// -------------------------------------------------------------
export function taire() {
    if (attente) {
        clearTimeout(attente);
        attente = null;
    }
    if (voixDisponible()) {
        window.speechSynthesis.cancel();
    }
}


// Dit le texte tout de suite (en coupant ce qui était en train d'être dit)
export function parler(texte) {
    if (!voixActive() || !texte) {
        return;
    }
    taire();
    const phrase = new window.SpeechSynthesisUtterance(texteParle(texte));
    const voix = voixDuCoach();
    phrase.lang = 'fr-FR';
    if (voix) {
        phrase.voice = voix;
        phrase.lang = voix.lang;
    }
    phrase.rate = lireReglage('voix-vitesse', 1.05);
    phrase.pitch = 1;
    window.speechSynthesis.speak(phrase);
}


// Dit le texte un tout petit peu plus tard : si tu passes vite au coup
// suivant, on ne parle pas (on dit seulement le coup où tu t'arrêtes).
// « cle » évite de redire la même chose quand la page se redessine.
export function parlerBientot(texte, cle) {
    if (!voixActive() || !texte) {
        return;
    }
    if (cle && cle === derniereCle) {
        return;
    }
    derniereCle = cle || '';
    if (attente) {
        clearTimeout(attente);
    }
    if (voixDisponible()) {
        window.speechSynthesis.cancel();
    }
    attente = setTimeout(function () {
        attente = null;
        parler(texte);
    }, 380);
}


// Pour redire le dernier texte (bouton « réécouter »)
export function oublierDernier() {
    derniereCle = '';
}
