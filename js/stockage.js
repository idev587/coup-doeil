// =============================================================
//  stockage.js
//  Garde les analyses dans le navigateur (IndexedDB), pour ne pas
//  refaire le travail à chaque visite. Rien ne part sur Internet.
// =============================================================

const NOM_BASE = 'coup-doeil';
const VERSION_BASE = 1;

let baseOuverte = null;


function ouvrirBase() {
    if (baseOuverte) {
        return Promise.resolve(baseOuverte);
    }

    return new Promise(function (resoudre, rejeter) {
        const demande = indexedDB.open(NOM_BASE, VERSION_BASE);

        demande.onupgradeneeded = function () {
            const base = demande.result;
            if (!base.objectStoreNames.contains('analyses')) {
                base.createObjectStore('analyses', { keyPath: 'id' });
            }
            if (!base.objectStoreNames.contains('mois')) {
                base.createObjectStore('mois', { keyPath: 'cle' });
            }
        };

        demande.onsuccess = function () {
            baseOuverte = demande.result;
            resoudre(baseOuverte);
        };

        demande.onerror = function () {
            rejeter(demande.error);
        };
    });
}


function lire(magasin, cle) {
    return ouvrirBase().then(function (base) {
        return new Promise(function (resoudre) {
            const demande = base.transaction(magasin, 'readonly').objectStore(magasin).get(cle);
            demande.onsuccess = function () {
                resoudre(demande.result || null);
            };
            demande.onerror = function () {
                resoudre(null);
            };
        });
    }).catch(function () {
        return null;
    });
}


function ecrire(magasin, objet) {
    return ouvrirBase().then(function (base) {
        return new Promise(function (resoudre) {
            const transaction = base.transaction(magasin, 'readwrite');
            transaction.objectStore(magasin).put(objet);
            transaction.oncomplete = function () {
                resoudre(true);
            };
            transaction.onerror = function () {
                resoudre(false);
            };
        });
    }).catch(function () {
        return false;
    });
}


export function lireAnalyse(id) {
    return lire('analyses', id);
}

export function ecrireAnalyse(analyse) {
    return ecrire('analyses', analyse);
}

export function lireMois(cle) {
    return lire('mois', cle);
}

export function ecrireMois(objet) {
    return ecrire('mois', objet);
}


export function toutEffacer() {
    return ouvrirBase().then(function (base) {
        return new Promise(function (resoudre) {
            const transaction = base.transaction(['analyses', 'mois'], 'readwrite');
            transaction.objectStore('analyses').clear();
            transaction.objectStore('mois').clear();
            transaction.oncomplete = function () {
                resoudre(true);
            };
            transaction.onerror = function () {
                resoudre(false);
            };
        });
    }).catch(function () {
        return false;
    });
}


// -------------------------------------------------------------
//  Petits réglages (pseudo, profondeur...) dans localStorage
// -------------------------------------------------------------

export function lireReglage(nom, parDefaut) {
    try {
        const valeur = localStorage.getItem('coup-doeil-' + nom);
        if (valeur === null) {
            return parDefaut;
        }
        return JSON.parse(valeur);
    } catch (erreur) {
        return parDefaut;
    }
}

export function ecrireReglage(nom, valeur) {
    try {
        localStorage.setItem('coup-doeil-' + nom, JSON.stringify(valeur));
    } catch (erreur) {
        // Pas grave : le réglage ne sera juste pas gardé
    }
}
