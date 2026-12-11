// =============================================================
//  vues/ouvertures.js
//  Tes statistiques par ouverture : avec quoi tu gagnes et perds.
//  (Pas besoin d'analyse : juste les résultats de tes parties.)
// =============================================================

import { etat, echapper } from '../etat.js';
import { estAnalysee } from '../file-analyse.js';
import { decouperOuverture } from '../ouvertures-fr.js';
import { couleurPrecision } from './accueil.js';


let conteneur = null;
let couleur = 'w';
let cadence = 'toutes';
const ouvertes = {};


export function afficher(nouveauConteneur) {
    conteneur = nouveauConteneur;
    dessiner();
}


export function mettreAJour(type) {
    if (type === 'parties' || type === 'analyse') {
        dessiner();
    }
}


// Regroupe les parties par famille d'ouverture
function regrouper() {
    const familles = {};

    for (let i = 0; i < etat.parties.length; i++) {
        const partie = etat.parties[i];
        if (partie.couleur !== couleur || partie.regles !== 'chess') {
            continue;
        }
        if (cadence !== 'toutes' && partie.cadence !== cadence) {
            continue;
        }

        let nom = 'Ouverture inconnue';
        if (partie.ouverture && partie.ouverture.nom) {
            nom = partie.ouverture.nom;
        }
        const morceaux = decouperOuverture(nom);

        if (!familles[morceaux.famille]) {
            familles[morceaux.famille] = {
                nom: morceaux.famille, total: 0, v: 0, n: 0, d: 0,
                sommePrecision: 0, nbPrecision: 0, variantes: {}
            };
        }
        const f = familles[morceaux.famille];
        f.total++;
        if (partie.resultat === 'victoire') {
            f.v++;
        } else if (partie.resultat === 'nulle') {
            f.n++;
        } else {
            f.d++;
        }

        if (estAnalysee(partie.id)) {
            const p = etat.analyses[partie.id].precision[partie.couleur];
            if (p !== null) {
                f.sommePrecision = f.sommePrecision + p;
                f.nbPrecision++;
            }
        }

        const variante = morceaux.variante || 'Ligne principale';
        if (!f.variantes[variante]) {
            f.variantes[variante] = { nom: variante, total: 0, v: 0, n: 0, d: 0 };
        }
        const va = f.variantes[variante];
        va.total++;
        if (partie.resultat === 'victoire') {
            va.v++;
        } else if (partie.resultat === 'nulle') {
            va.n++;
        } else {
            va.d++;
        }
    }

    const liste = [];
    for (const cle in familles) {
        liste.push(familles[cle]);
    }
    liste.sort(function (a, b) {
        return b.total - a.total;
    });
    return liste;
}


// Le score : victoire = 1, nulle = 0.5
function score(ligne) {
    return Math.round(((ligne.v + ligne.n * 0.5) / ligne.total) * 100);
}


function barreResultats(ligne) {
    const v = (ligne.v / ligne.total) * 100;
    const n = (ligne.n / ligne.total) * 100;
    const d = (ligne.d / ligne.total) * 100;
    return '<span class="barre-vnd">'
        + '<span class="vnd-v" style="width:' + v + '%"></span>'
        + '<span class="vnd-n" style="width:' + n + '%"></span>'
        + '<span class="vnd-d" style="width:' + d + '%"></span>'
        + '</span>';
}


function dessiner() {
    if (!conteneur) {
        return;
    }

    if (etat.chargement && etat.parties.length === 0) {
        conteneur.innerHTML = '<div class="page"><div class="chargement-page"><span class="rond-chargement"></span>Chargement de tes parties…</div></div>';
        return;
    }

    const liste = regrouper();

    // Meilleure et pire ouverture (au moins 3 parties)
    let meilleure = null;
    let pire = null;
    for (let i = 0; i < liste.length; i++) {
        if (liste[i].total < 3) {
            continue;
        }
        if (meilleure === null || score(liste[i]) > score(meilleure)) {
            meilleure = liste[i];
        }
        if (pire === null || score(liste[i]) < score(pire)) {
            pire = liste[i];
        }
    }

    let resume = '';
    if (meilleure && pire && meilleure !== pire) {
        resume = '<section class="tuiles tuiles-2">'
            + '<div class="tuile carte-verre tuile-bonne"><span class="tuile-titre">Ta meilleure ouverture</span><b class="tuile-texte">' + echapper(meilleure.nom) + '</b><span class="tuile-note">' + score(meilleure) + ' % de score sur ' + meilleure.total + ' parties</span></div>'
            + '<div class="tuile carte-verre tuile-mauvaise"><span class="tuile-titre">À travailler</span><b class="tuile-texte">' + echapper(pire.nom) + '</b><span class="tuile-note">' + score(pire) + ' % de score sur ' + pire.total + ' parties</span></div>'
            + '</section>';
    }

    let lignes = '';
    for (let i = 0; i < liste.length; i++) {
        const f = liste[i];
        const precision = f.nbPrecision ? (f.sommePrecision / f.nbPrecision) : null;
        const estOuverte = ouvertes[couleur + f.nom] === true;

        lignes = lignes + '<button class="ligne-ouverture' + (estOuverte ? ' ouverte' : '') + '" data-famille="' + echapper(f.nom) + '">'
            + '<span class="ouv-nom">' + echapper(f.nom) + '</span>'
            + '<span class="ouv-nombre">' + f.total + '</span>'
            + '<span class="ouv-barre">' + barreResultats(f) + '</span>'
            + '<span class="ouv-score">' + score(f) + ' %</span>'
            + '<span class="ouv-precision">' + (precision !== null ? '<b style="color:' + couleurPrecision(precision) + '">' + precision.toFixed(1) + '</b>' : '<span class="discret">–</span>') + '</span>'
            + '</button>';

        if (estOuverte) {
            const variantes = [];
            for (const cle in f.variantes) {
                variantes.push(f.variantes[cle]);
            }
            variantes.sort(function (a, b) {
                return b.total - a.total;
            });
            lignes = lignes + '<div class="variantes">';
            for (let k = 0; k < variantes.length; k++) {
                const va = variantes[k];
                lignes = lignes + '<div class="ligne-variante">'
                    + '<span class="ouv-nom">' + echapper(va.nom) + '</span>'
                    + '<span class="ouv-nombre">' + va.total + '</span>'
                    + '<span class="ouv-barre">' + barreResultats(va) + '</span>'
                    + '<span class="ouv-score">' + score(va) + ' %</span>'
                    + '<span class="ouv-precision"></span>'
                    + '</div>';
            }
            lignes = lignes + '</div>';
        }
    }

    if (liste.length === 0) {
        lignes = '<div class="vide">Aucune partie avec ces filtres.</div>';
    }

    const cadences = [
        { cle: 'toutes', nom: 'Toutes' },
        { cle: 'rapid', nom: 'Rapide' },
        { cle: 'blitz', nom: 'Blitz' },
        { cle: 'bullet', nom: 'Bullet' }
    ];
    let puces = '';
    for (let i = 0; i < cadences.length; i++) {
        puces = puces + '<button class="puce-filtre' + (cadences[i].cle === cadence ? ' actif' : '') + '" data-cadence="' + cadences[i].cle + '">' + cadences[i].nom + '</button>';
    }

    conteneur.innerHTML = '<div class="page page-ouvertures">'
        + '<div class="entete-page"><div><div class="surtitre">Statistiques</div><h1>Tes ouvertures</h1>'
        + '<p class="discret">Sur les ' + etat.parties.length + ' parties chargées. Clique sur une ouverture pour voir ses variantes.</p></div></div>'
        + '<div class="barre-filtres">'
        + '<div class="interrupteur">'
        + '<button class="' + (couleur === 'w' ? 'actif' : '') + '" data-couleur="w"><span class="pion-blanc"></span>Avec les Blancs</button>'
        + '<button class="' + (couleur === 'b' ? 'actif' : '') + '" data-couleur="b"><span class="pion-noir"></span>Avec les Noirs</button>'
        + '</div>'
        + '<div class="filtres">' + puces + '</div>'
        + '</div>'
        + resume
        + '<div class="carte-verre tableau-ouvertures">'
        + '<div class="entete-tableau"><span class="ouv-nom">Ouverture</span><span class="ouv-nombre">Parties</span><span class="ouv-barre">V / N / D</span><span class="ouv-score">Score</span><span class="ouv-precision">Précision</span></div>'
        + lignes
        + '</div>'
        + '</div>';

    const boutonsCouleur = conteneur.querySelectorAll('[data-couleur]');
    for (let i = 0; i < boutonsCouleur.length; i++) {
        boutonsCouleur[i].addEventListener('click', function () {
            couleur = boutonsCouleur[i].getAttribute('data-couleur');
            dessiner();
        });
    }

    const boutonsCadence = conteneur.querySelectorAll('[data-cadence]');
    for (let i = 0; i < boutonsCadence.length; i++) {
        boutonsCadence[i].addEventListener('click', function () {
            cadence = boutonsCadence[i].getAttribute('data-cadence');
            dessiner();
        });
    }

    const familles = conteneur.querySelectorAll('[data-famille]');
    for (let i = 0; i < familles.length; i++) {
        familles[i].addEventListener('click', function () {
            const cle = couleur + familles[i].getAttribute('data-famille');
            ouvertes[cle] = !ouvertes[cle];
            dessiner();
        });
    }
}
