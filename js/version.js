// =============================================================
//  version.js
//  Le numéro de version du site. Quand je mets le site à jour,
//  version.json change : le site le voit et se recharge tout seul
//  (sinon un onglet resté ouvert garderait l'ancien code).
// =============================================================

export const VERSION = '17';

// Les fichiers à rafraîchir quand une nouvelle version sort
export const FICHIERS = [
    'index.html',
    'css/style.css',
    'data/book.json',
    'data/variantes/francaise.json',
    'data/variantes/caro-kann.json',
    'data/variantes/e5-noirs.json',
    'data/variantes/gambit-dame-refuse.json',
    'data/variantes/italienne.json',
    'data/variantes/alapin.json',
    'data/variantes/londres.json',
    'data/variantes/gambit-dame.json',
    'vendor/chess.js',
    'js/analyse.js',
    'js/analyse-ouvertures.js',
    'js/api.js',
    'js/app.js',
    'js/catalogue.js',
    'js/categories.js',
    'js/echiquier.js',
    'js/etat.js',
    'js/explications.js',
    'js/capturees.js',
    'js/voix.js',
    'js/explorateur.js',
    'js/file-analyse.js',
    'js/graphiques.js',
    'js/hibou.js',
    'js/icones.js',
    'js/livre.js',
    'js/moteur.js',
    'js/notes-coups.js',
    'js/ouvertures-fr.js',
    'js/pgn.js',
    'js/sons.js',
    'js/stockage.js',
    'js/version.js',
    'js/vues/accueil.js',
    'js/vues/erreurs.js',
    'js/vues/ouvertures.js',
    'js/vues/partie.js'
];


function attendre(ms) {
    return new Promise(function (resoudre) {
        setTimeout(resoudre, ms);
    });
}


// Regarde si une nouvelle version est en ligne.
// auto = true  -> recharge la page tout de suite (au démarrage)
// auto = false -> montre juste un bandeau "Recharger"
export async function verifierMiseAJour(auto) {
    let enLigne = null;
    try {
        const reponse = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
        const info = await reponse.json();
        enLigne = String(info.version);
    } catch (erreur) {
        return;
    }

    if (enLigne === VERSION) {
        return;
    }

    // On force le navigateur à reprendre les nouveaux fichiers
    for (let i = 0; i < FICHIERS.length; i++) {
        try {
            await fetch(FICHIERS[i], { cache: 'reload' });
        } catch (erreur) {
            // pas grave, on continue
        }
    }

    // Au démarrage : on recharge une seule fois (pour éviter une boucle)
    let dejaFait = null;
    try {
        dejaFait = sessionStorage.getItem('coup-doeil-maj-' + enLigne);
    } catch (erreur) {
        dejaFait = null;
    }

    if (auto && !dejaFait) {
        try {
            sessionStorage.setItem('coup-doeil-maj-' + enLigne, '1');
        } catch (erreur) {
            // rien
        }
        await attendre(100);
        window.location.reload();
        return;
    }

    const bandeau = document.getElementById('bandeau-maj');
    if (bandeau) {
        bandeau.classList.add('visible');
    }
}
