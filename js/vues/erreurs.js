// =============================================================
//  vues/erreurs.js
//  "Mes erreurs qui reviennent" : on regarde TOUTES tes parties
//  analysées pour trouver tes habitudes (bonnes et mauvaises).
// =============================================================

import { etat, NOMS_CADENCES, echapper } from '../etat.js';
import { estAnalysee } from '../file-analyse.js';
import { phrasesDuCoup } from '../analyse.js';
import { CATEGORIES, pastille } from '../categories.js';
import { grapheTendance, barresHorizontales } from '../graphiques.js';
import { couleurPrecision, formaterDate } from './accueil.js';


let conteneur = null;

const TYPES_FAUTES = {
    piece_en_prise: { nom: 'Pièce laissée en prise', conseil: 'Avant de jouer, vérifie que la pièce que tu bouges (et celles qu\'elle protégeait) restent protégées.' },
    mat_permis: { nom: 'Mat laissé à l\'adversaire', conseil: 'Avant chaque coup, regarde tous les échecs possibles de l\'adversaire, surtout autour de ton roi.' },
    mat_rate: { nom: 'Mat raté', conseil: 'Quand le roi adverse est exposé, cherche d\'abord tous tes échecs : un mat est peut-être là.' },
    materiel_rate: { nom: 'Matériel pas pris', conseil: 'Après chaque coup adverse, demande-toi : qu\'est-ce qui n\'est plus protégé ?' },
    occasion: { nom: 'Erreur adverse pas punie', conseil: 'Quand l\'adversaire joue un coup bizarre, cherche pourquoi c\'est une erreur avant de continuer ton plan.' },
    positionnel: { nom: 'Erreur de position', conseil: 'Avant de jouer, compare 2 ou 3 coups candidats au lieu de jouer le premier qui vient.' }
};

const PHASES = {
    ouverture: { nom: 'Ouverture', conseil: 'Apprends les 6 à 8 premiers coups de tes 2 ouvertures principales (onglet Ouvertures).' },
    milieu: { nom: 'Milieu de partie', conseil: 'À chaque coup, fais la vérification « échecs, prises, menaces » pour toi et pour l\'adversaire.' },
    finale: { nom: 'Finale', conseil: 'Travaille les finales de base (roi et pions, finales de tours) : tu perds des points à la fin.' }
};


export function afficher(nouveauConteneur) {
    conteneur = nouveauConteneur;
    dessiner();
}


export function mettreAJour(type) {
    if (type === 'analyse' || type === 'parties') {
        dessiner();
    }
}


// Rassemble les chiffres de toutes tes parties analysées
function calculer() {
    const parties = [];
    for (let i = 0; i < etat.parties.length; i++) {
        if (estAnalysee(etat.parties[i].id)) {
            parties.push(etat.parties[i]);
        }
    }
    // De la plus ancienne à la plus récente (pour la tendance)
    parties.reverse();

    const r = {
        parties: parties,
        sommePrecision: 0,
        gaffes: 0,
        erreurs: 0,
        sansGaffe: 0,
        phases: { ouverture: 0, milieu: 0, finale: 0 },
        precisionPhase: { ouverture: { s: 0, n: 0 }, milieu: { s: 0, n: 0 }, finale: { s: 0, n: 0 } },
        types: {},
        fautes: 0,
        fautesRapides: 0,
        fautesZeitnot: 0,
        cadences: {},
        dernieresGaffes: []
    };

    for (let i = 0; i < parties.length; i++) {
        const partie = parties[i];
        const analyse = etat.analyses[partie.id];
        const couleur = partie.couleur;
        const precision = analyse.precision[couleur] || 0;

        r.sommePrecision = r.sommePrecision + precision;
        const nbGaffes = analyse.compte[couleur].gaffe || 0;
        r.gaffes = r.gaffes + nbGaffes;
        r.erreurs = r.erreurs + (analyse.compte[couleur].erreur || 0) + (analyse.compte[couleur].rate || 0);
        if (nbGaffes === 0) {
            r.sansGaffe++;
        }

        if (!r.cadences[partie.cadence]) {
            r.cadences[partie.cadence] = { s: 0, n: 0 };
        }
        r.cadences[partie.cadence].s = r.cadences[partie.cadence].s + precision;
        r.cadences[partie.cadence].n++;

        for (let k = 0; k < analyse.coups.length; k++) {
            const coup = analyse.coups[k];
            if (coup.couleur !== couleur) {
                continue;
            }

            r.precisionPhase[coup.phase].s = r.precisionPhase[coup.phase].s + coup.precision;
            r.precisionPhase[coup.phase].n++;

            const estFaute = (coup.categorie === 'erreur' || coup.categorie === 'rate' || coup.categorie === 'gaffe');
            if (!estFaute) {
                continue;
            }

            r.fautes++;
            r.phases[coup.phase]++;
            if (coup.typeFaute) {
                r.types[coup.typeFaute] = (r.types[coup.typeFaute] || 0) + 1;
            }
            if (coup.temps !== null && coup.temps !== undefined && coup.temps < 3) {
                r.fautesRapides++;
            }
            if (analyse.cadence && coup.horloge !== null && coup.horloge < analyse.cadence.base * 0.1) {
                r.fautesZeitnot++;
            }
            if (coup.categorie === 'gaffe') {
                r.dernieresGaffes.push({ partie: partie, coup: coup, ply: k + 1, analyse: analyse });
            }
        }
    }

    r.dernieresGaffes.reverse();
    return r;
}


function dessiner() {
    if (!conteneur) {
        return;
    }

    const r = calculer();
    const n = r.parties.length;

    let enTete = '<div class="entete-page"><div><div class="surtitre">Sur toutes tes parties analysées</div><h1>Mes erreurs qui reviennent</h1>'
        + '<p class="discret">' + n + ' partie(s) analysée(s). Plus il y en a, plus les tendances sont fiables. Tu peux en analyser d\'autres depuis l\'onglet Parties.</p></div></div>';

    if (n === 0) {
        let message = 'Aucune partie analysée pour l\'instant.';
        if (etat.enCours || etat.file.length > 0) {
            message = 'Les premières analyses sont en cours… reviens dans une minute.';
        }
        conteneur.innerHTML = '<div class="page page-erreurs">' + enTete + '<div class="carte-verre vide">' + message + '</div></div>';
        return;
    }

    // --- Les tuiles ---
    const precisionMoyenne = r.sommePrecision / n;
    let html = '<section class="tuiles">'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Précision moyenne</span><b class="tuile-valeur" style="color:' + couleurPrecision(precisionMoyenne) + '">' + precisionMoyenne.toFixed(1) + '</b><span class="tuile-note">sur ' + n + ' parties</span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Gaffes par partie</span><b class="tuile-valeur" style="color:' + CATEGORIES.gaffe.couleur + '">' + (r.gaffes / n).toFixed(1) + '</b><span class="tuile-note">' + r.gaffes + ' au total</span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Erreurs par partie</span><b class="tuile-valeur" style="color:' + CATEGORIES.erreur.couleur + '">' + (r.erreurs / n).toFixed(1) + '</b><span class="tuile-note">erreurs + occasions ratées</span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Parties sans gaffe</span><b class="tuile-valeur">' + Math.round((r.sansGaffe / n) * 100) + ' %</b><span class="tuile-note">' + r.sansGaffe + ' sur ' + n + '</span></div>'
        + '</section>';

    // --- Les points à travailler ---
    const points = [];

    let typePrincipal = null;
    for (const cle in r.types) {
        if (typePrincipal === null || r.types[cle] > r.types[typePrincipal]) {
            typePrincipal = cle;
        }
    }
    if (typePrincipal && TYPES_FAUTES[typePrincipal]) {
        points.push({
            titre: 'Ta faute la plus fréquente : ' + TYPES_FAUTES[typePrincipal].nom.toLowerCase(),
            detail: r.types[typePrincipal] + ' fois sur ' + n + ' parties. ' + TYPES_FAUTES[typePrincipal].conseil
        });
    }

    let pirePhase = null;
    for (const cle in r.phases) {
        if (pirePhase === null || r.phases[cle] > r.phases[pirePhase]) {
            pirePhase = cle;
        }
    }
    if (pirePhase && r.phases[pirePhase] > 0) {
        points.push({
            titre: 'Tu fais le plus de fautes en ' + PHASES[pirePhase].nom.toLowerCase(),
            detail: (r.phases[pirePhase] / n).toFixed(1) + ' faute(s) par partie. ' + PHASES[pirePhase].conseil
        });
    }

    if (r.fautes >= 3 && r.fautesRapides / r.fautes >= 0.3) {
        points.push({
            titre: Math.round((r.fautesRapides / r.fautes) * 100) + ' % de tes fautes sont jouées en moins de 3 secondes',
            detail: 'Tu joues trop vite dans les moments importants. Quand la position change (prise, échec, menace), prends quelques secondes de plus.'
        });
    } else if (r.fautes >= 3 && r.fautesZeitnot / r.fautes >= 0.3) {
        points.push({
            titre: Math.round((r.fautesZeitnot / r.fautes) * 100) + ' % de tes fautes arrivent quand tu manques de temps',
            detail: 'Joue un peu plus vite dans l\'ouverture pour garder du temps pour la fin de partie.'
        });
    }

    if (points.length > 0) {
        html = html + '<h2 class="titre-section-simple">Tes points à travailler</h2><div class="points-travail">';
        for (let i = 0; i < points.length; i++) {
            html = html + '<div class="point-travail carte-verre"><span class="numero-point">' + (i + 1) + '</span><div><b>'
                + echapper(points[i].titre) + '</b><p>' + echapper(points[i].detail) + '</p></div></div>';
        }
        html = html + '</div>';
    }

    // --- La tendance ---
    const derniers = r.parties.slice(-30);
    const pointsTendance = [];
    for (let i = 0; i < derniers.length; i++) {
        const analyse = etat.analyses[derniers[i].id];
        pointsTendance.push({
            valeur: analyse.precision[derniers[i].couleur] || 0,
            etiquette: formaterDate(derniers[i].fin)
        });
    }
    html = html + '<div class="grille-2">';
    html = html + '<div class="carte-verre bloc-graphique"><h3>Ta précision, partie après partie</h3>' + grapheTendance(pointsTendance) + '</div>';

    // --- Les phases ---
    const lignesPhases = [];
    const nomsPhases = ['ouverture', 'milieu', 'finale'];
    for (let i = 0; i < nomsPhases.length; i++) {
        const cle = nomsPhases[i];
        const pp = r.precisionPhase[cle];
        let precision = '–';
        if (pp.n > 0) {
            precision = (pp.s / pp.n).toFixed(0) + ' % préc.';
        }
        lignesPhases.push({
            nom: PHASES[cle].nom,
            valeur: r.phases[cle] / n,
            texte: (r.phases[cle] / n).toFixed(1) + ' / partie · ' + precision,
            couleur: cle === pirePhase ? '#f5994a' : null
        });
    }
    html = html + '<div class="carte-verre bloc-graphique"><h3>Où tu fais tes fautes</h3>' + barresHorizontales(lignesPhases) + '</div>';
    html = html + '</div>';

    // --- Les types de fautes ---
    const lignesTypes = [];
    for (const cle in TYPES_FAUTES) {
        if (r.types[cle]) {
            lignesTypes.push({ nom: TYPES_FAUTES[cle].nom, valeur: r.types[cle], texte: String(r.types[cle]), couleur: cle === typePrincipal ? '#e5453a' : null });
        }
    }
    lignesTypes.sort(function (a, b) {
        return b.valeur - a.valeur;
    });

    // --- Par cadence ---
    const lignesCadences = [];
    for (const cle in r.cadences) {
        const c = r.cadences[cle];
        lignesCadences.push({
            nom: NOMS_CADENCES[cle] || cle,
            valeur: c.s / c.n,
            texte: (c.s / c.n).toFixed(1) + ' · ' + c.n + ' partie(s)',
            couleur: couleurPrecision(c.s / c.n)
        });
    }

    html = html + '<div class="grille-2">';
    html = html + '<div class="carte-verre bloc-graphique"><h3>Quel genre de fautes</h3>'
        + (lignesTypes.length ? barresHorizontales(lignesTypes) : '<p class="discret">Aucune erreur ni gaffe. Impressionnant !</p>') + '</div>';
    html = html + '<div class="carte-verre bloc-graphique"><h3>Ta précision par cadence</h3>' + barresHorizontales(lignesCadences) + '</div>';
    html = html + '</div>';

    // --- Tes dernières gaffes ---
    if (r.dernieresGaffes.length > 0) {
        html = html + '<h2 class="titre-section-simple">Tes dernières gaffes (pour les revoir)</h2><div class="liste-gaffes">';
        const maximum = Math.min(8, r.dernieresGaffes.length);
        for (let i = 0; i < maximum; i++) {
            const g = r.dernieresGaffes[i];
            html = html + '<a class="gaffe-ligne carte-verre" href="#/partie/' + encodeURIComponent(g.partie.id) + '/' + g.ply + '">'
                + pastille('gaffe', 'petit')
                + '<span class="gaffe-coup">' + Math.ceil(g.ply / 2) + (g.coup.couleur === 'w' ? '.' : '…') + ' ' + echapper(g.coup.san) + '</span>'
                + '<span class="gaffe-texte">' + echapper((phrasesDuCoup(g.analyse, g.ply - 1) || g.coup).explication) + '</span>'
                + '<span class="gaffe-date">' + formaterDate(g.partie.fin) + '</span>'
                + '</a>';
        }
        html = html + '</div>';
    }

    conteneur.innerHTML = '<div class="page page-erreurs">' + enTete + html + '</div>';
}
