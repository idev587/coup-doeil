// =============================================================
//  livre.js
//  Le "livre d'ouvertures" : la liste des positions connues de
//  la théorie (base libre de lichess, ~8000 positions).
//  Sert à :
//    - marquer les coups "Théorie" au début de la partie
//    - trouver le nom de l'ouverture jouée
// =============================================================

import { Chess } from '../vendor/chess.js';


let livre = null;


// Petite fonction de "hachage" : transforme un texte en code court.
// (Même fonction que celle qui a construit le fichier data/book.json)
function cyrb53(texte) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;

    for (let i = 0; i < texte.length; i++) {
        const code = texte.charCodeAt(i);
        h1 = Math.imul(h1 ^ code, 2654435761);
        h2 = Math.imul(h2 ^ code, 1597334677);
    }

    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}


// La "clé" d'une position : les pièces, le trait et les roques
function cleDePosition(fen) {
    const morceaux = fen.split(' ');
    return cyrb53(morceaux[0] + ' ' + morceaux[1] + ' ' + morceaux[2]);
}


export async function chargerLivre() {
    if (livre !== null) {
        return livre;
    }

    const reponse = await fetch('data/book.json');
    livre = await reponse.json();
    return livre;
}


// Est-ce que cette position fait partie de la théorie ?
// Renvoie null si non, sinon { eco, nom } (nom peut être vide)
export function chercherPosition(fen) {
    if (livre === null) {
        return null;
    }

    const cle = cleDePosition(fen);
    const index = livre.pos[cle];

    if (index === undefined) {
        return null;
    }

    if (index === -1) {
        return { eco: '', nom: '' };
    }

    const morceaux = livre.names[index].split('|');
    return { eco: morceaux[0], nom: morceaux[1] };
}


// Trouve l'ouverture d'une liste de coups (SAN), sans moteur.
// On rejoue les coups tant qu'on reste dans la théorie.
export function trouverOuverture(coupsSan) {
    const jeu = new Chess();
    let trouvee = null;
    let horsTheorie = 0;

    for (let i = 0; i < coupsSan.length && i < 40; i++) {
        try {
            jeu.move(coupsSan[i]);
        } catch (erreur) {
            break;
        }

        const info = chercherPosition(jeu.fen());

        if (info === null) {
            horsTheorie++;
            // 2 coups de suite hors théorie : on arrête de chercher
            if (horsTheorie >= 2) {
                break;
            }
        } else {
            horsTheorie = 0;
            if (info.nom !== '') {
                trouvee = info;
            }
        }
    }

    return trouvee;
}
