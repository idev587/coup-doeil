// =============================================================
//  sons.js
//  Les petits bruits des coups (pièce posée, prise, échec...).
//  Ils sont fabriqués directement par le navigateur (Web Audio),
//  donc pas de fichier son à télécharger.
// =============================================================

import { lireReglage, ecrireReglage } from './stockage.js';


let audio = null;
let actif = lireReglage('son', true);


export function sonActif() {
    return actif;
}


export function basculerSon() {
    actif = !actif;
    ecrireReglage('son', actif);
    return actif;
}


function contexte() {
    if (audio === null) {
        const Classe = window.AudioContext || window.webkitAudioContext;
        if (!Classe) {
            return null;
        }
        audio = new Classe();
    }
    if (audio.state === 'suspended') {
        audio.resume();
    }
    return audio;
}


// Un petit "toc" de bois : un bruit très court filtré + une note grave
function toc(debut, aigu, volume) {
    const ctx = audio;
    const duree = 0.07;

    // Le bruit (le "clac" de la pièce)
    const tampon = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duree), ctx.sampleRate);
    const donnees = tampon.getChannelData(0);
    for (let i = 0; i < donnees.length; i++) {
        donnees[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / donnees.length, 4);
    }
    const bruit = ctx.createBufferSource();
    bruit.buffer = tampon;
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'bandpass';
    filtre.frequency.value = aigu;
    filtre.Q.value = 1.4;
    const gainBruit = ctx.createGain();
    gainBruit.gain.value = volume;
    bruit.connect(filtre);
    filtre.connect(gainBruit);
    gainBruit.connect(ctx.destination);
    bruit.start(debut);

    // La note grave (le "corps" du son)
    const note = ctx.createOscillator();
    note.type = 'sine';
    note.frequency.setValueAtTime(aigu / 9, debut);
    note.frequency.exponentialRampToValueAtTime(aigu / 14, debut + 0.08);
    const gainNote = ctx.createGain();
    gainNote.gain.setValueAtTime(volume * 0.9, debut);
    gainNote.gain.exponentialRampToValueAtTime(0.001, debut + 0.09);
    note.connect(gainNote);
    gainNote.connect(ctx.destination);
    note.start(debut);
    note.stop(debut + 0.1);
}


// Une petite note douce (pour les échecs, les succès...)
function note(debut, frequence, duree, volume) {
    const ctx = audio;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequence;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, debut);
    gain.gain.exponentialRampToValueAtTime(volume, debut + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(debut);
    osc.stop(debut + duree + 0.02);
}


// type : 'coup', 'prise', 'echec', 'roque', 'promotion', 'fin',
//        'brillant', 'succes', 'erreur'
export function jouerSon(type) {
    if (!actif) {
        return;
    }
    const ctx = contexte();
    if (!ctx) {
        return;
    }
    const t = ctx.currentTime + 0.01;

    if (type === 'coup') {
        toc(t, 1900, 0.55);
    } else if (type === 'prise') {
        toc(t, 1500, 0.7);
        toc(t + 0.035, 2600, 0.45);
    } else if (type === 'echec') {
        toc(t, 1900, 0.5);
        note(t + 0.02, 880, 0.18, 0.12);
        note(t + 0.09, 1175, 0.2, 0.1);
    } else if (type === 'roque') {
        toc(t, 1900, 0.5);
        toc(t + 0.11, 1700, 0.5);
    } else if (type === 'promotion') {
        toc(t, 1900, 0.5);
        note(t + 0.03, 660, 0.15, 0.1);
        note(t + 0.1, 880, 0.15, 0.1);
        note(t + 0.17, 1320, 0.25, 0.1);
    } else if (type === 'fin') {
        toc(t, 1700, 0.5);
        note(t + 0.05, 523, 0.5, 0.1);
        note(t + 0.05, 659, 0.5, 0.08);
        note(t + 0.05, 784, 0.5, 0.08);
    } else if (type === 'brillant') {
        note(t + 0.12, 1568, 0.22, 0.07);
        note(t + 0.2, 2093, 0.22, 0.07);
        note(t + 0.28, 2637, 0.35, 0.06);
    } else if (type === 'succes') {
        note(t, 784, 0.18, 0.1);
        note(t + 0.1, 1175, 0.3, 0.1);
    } else if (type === 'erreur') {
        note(t, 330, 0.2, 0.08);
        note(t + 0.1, 262, 0.3, 0.08);
    }
}


// Le bon son pour un coup, d'après sa notation (SAN)
export function sonDuCoup(san) {
    if (san.indexOf('#') !== -1) {
        return 'fin';
    }
    if (san.indexOf('+') !== -1) {
        return 'echec';
    }
    if (san.indexOf('=') !== -1) {
        return 'promotion';
    }
    if (san.indexOf('O-O') === 0) {
        return 'roque';
    }
    if (san.indexOf('x') !== -1) {
        return 'prise';
    }
    return 'coup';
}
