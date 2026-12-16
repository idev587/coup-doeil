// =============================================================
//  vues/accueil.js
//  Page d'accueil : ton profil, tes chiffres, et l'historique
//  de tes parties avec leur bilan.
// =============================================================

import { etat, NOMS_CADENCES, moiEtAdversaire, estAnalysable, echapper } from '../etat.js';
import { estAnalysee, ajouterALaFile, toutAnalyser, arreterLot, nombreRestant, partiesNonAnalysees } from '../file-analyse.js';
import { iconeCadence, ICONES } from '../icones.js';
import { iconeCategorie } from '../categories.js';
import { decouperOuverture } from '../ouvertures-fr.js';
import { lireReglage, ecrireReglage } from '../stockage.js';


let conteneur = null;
let filtre = 'toutes';
let chargementPlus = false;
let chargementTout = false;

// Les stats portent sur les N dernières parties (0 = toutes les parties chargées)
let periode = lireReglage('periodeStats', 20);
const CHOIX_PERIODES = [
    { valeur: 10, nom: 'tes 10 dernières parties' },
    { valeur: 20, nom: 'tes 20 dernières parties' },
    { valeur: 50, nom: 'tes 50 dernières parties' },
    { valeur: 100, nom: 'tes 100 dernières parties' },
    { valeur: 0, nom: 'toutes tes parties' }
];


export function afficher(nouveauConteneur) {
    conteneur = nouveauConteneur;
    dessiner();
}


export function mettreAJour(type) {
    if (type === 'progression') {
        const element = conteneur.querySelector('[data-progression]');
        if (element) {
            const pourcentage = Math.round(etat.progression * 100);
            element.querySelector('.mini-barre-remplie').style.width = pourcentage + '%';
            element.querySelector('.mini-texte').textContent = 'Analyse… ' + pourcentage + ' %';
        }
        // La grande barre de « Tout analyser »
        const lot = conteneur.querySelector('[data-lot]');
        if (lot && etat.lot) {
            lot.style.width = (avancementLot() * 100).toFixed(1) + '%';
        }
        return;
    }
    dessiner();
}


// -------------------------------------------------------------
//  Petits outils
// -------------------------------------------------------------

export function couleurPrecision(valeur) {
    if (valeur >= 90) {
        return '#3ddc97';
    }
    if (valeur >= 80) {
        return '#7bd88f';
    }
    if (valeur >= 70) {
        return '#f2c94c';
    }
    if (valeur >= 55) {
        return '#f5994a';
    }
    return '#ff5d6c';
}


export function formaterDate(secondes) {
    const date = new Date(secondes * 1000);
    const maintenant = new Date();
    const heure = date.getHours() + ':' + String(date.getMinutes()).padStart(2, '0');

    const debutAujourdhui = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()).getTime();
    const jour = 24 * 3600 * 1000;

    if (date.getTime() >= debutAujourdhui) {
        return "Aujourd'hui · " + heure;
    }
    if (date.getTime() >= debutAujourdhui - jour) {
        return 'Hier · ' + heure;
    }

    const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    let texte = date.getDate() + ' ' + mois[date.getMonth()];
    if (date.getFullYear() !== maintenant.getFullYear()) {
        texte = texte + ' ' + date.getFullYear();
    }
    return texte;
}


function partiesFiltrees() {
    const liste = [];
    for (let i = 0; i < etat.parties.length; i++) {
        if (filtre === 'toutes' || etat.parties[i].cadence === filtre) {
            liste.push(etat.parties[i]);
        }
    }
    return liste;
}


// -------------------------------------------------------------
//  Les morceaux de la page
// -------------------------------------------------------------

function blocProfil() {
    const profil = etat.profil;
    let avatar = '<div class="grand-avatar">' + echapper(etat.pseudo.charAt(0).toUpperCase()) + '</div>';
    if (profil && profil.avatar) {
        avatar = '<div class="grand-avatar"><img src="' + echapper(profil.avatar) + '" alt=""></div>';
    }

    let nom = etat.pseudo;
    if (profil && profil.username) {
        nom = profil.username;
    }

    // Les classements par cadence
    let classements = '';
    const types = [
        { cle: 'chess_rapid', nom: 'Rapide', cadence: 'rapid' },
        { cle: 'chess_blitz', nom: 'Blitz', cadence: 'blitz' },
        { cle: 'chess_bullet', nom: 'Bullet', cadence: 'bullet' },
        { cle: 'chess_daily', nom: 'Journalier', cadence: 'daily' }
    ];
    if (etat.stats) {
        for (let i = 0; i < types.length; i++) {
            const stat = etat.stats[types[i].cle];
            if (stat && stat.last) {
                classements = classements + '<div class="puce-elo">' + iconeCadence(types[i].cadence)
                    + '<span>' + types[i].nom + '</span><b>' + stat.last.rating + '</b></div>';
            }
        }
    }

    return '<section class="profil carte-verre">'
        + avatar
        + '<div class="profil-texte">'
        + '<div class="surtitre">Ton bilan d\'échecs</div>'
        + '<h1>' + echapper(nom) + '</h1>'
        + '<div class="puces-elo">' + classements + '</div>'
        + '</div>'
        + '<button class="bouton-fantome" id="profil-changer">Changer de compte</button>'
        + '</section>';
}


function blocChiffres() {
    // Les parties choisies : le filtre (Rapide, Blitz...) puis les N dernières
    let liste = partiesFiltrees();
    if (periode > 0) {
        liste = liste.slice(0, periode);
    }

    let victoires = 0;
    let nulles = 0;
    let defaites = 0;
    let somme = 0;
    let analysees = 0;
    let gaffes = 0;
    let erreurs = 0;
    let brillants = 0;

    for (let i = 0; i < liste.length; i++) {
        const partie = liste[i];
        if (partie.resultat === 'victoire') {
            victoires++;
        } else if (partie.resultat === 'nulle') {
            nulles++;
        } else {
            defaites++;
        }

        if (!estAnalysee(partie.id)) {
            continue;
        }
        const analyse = etat.analyses[partie.id];
        const p = analyse.precision[partie.couleur];
        if (p !== null) {
            somme = somme + p;
            analysees++;
            const compte = analyse.compte[partie.couleur];
            gaffes = gaffes + (compte.gaffe || 0);
            erreurs = erreurs + (compte.erreur || 0);
            brillants = brillants + (compte.brillant || 0);
        }
    }

    // Précision moyenne
    let precision = '–';
    let couleur = '';
    if (analysees > 0) {
        const moyenne = somme / analysees;
        precision = moyenne.toFixed(1);
        couleur = ' style="color:' + couleurPrecision(moyenne) + '"';
    }
    let notePrecision = 'sur ' + analysees + ' partie' + (analysees > 1 ? 's' : '') + ' analysée' + (analysees > 1 ? 's' : '');
    const manquantes = liste.length - analysees;
    if (manquantes > 0) {
        notePrecision = notePrecision + ' · <span class="manque">' + manquantes + ' à analyser</span>';
    }

    // Gaffes et erreurs par partie
    let gaffesParPartie = '–';
    let noteGaffes = 'aucune partie analysée';
    if (analysees > 0) {
        gaffesParPartie = (gaffes / analysees).toFixed(1);
        noteGaffes = (erreurs / analysees).toFixed(1) + ' erreur(s) par partie · ' + brillants + ' brillant' + (brillants > 1 ? 's' : '');
    }

    // Bilan
    const total = victoires + nulles + defaites;
    let pourcentage = 0;
    if (total > 0) {
        pourcentage = Math.round((victoires / total) * 100);
    }

    // Nombre de parties (et tout l'historique à charger ?)
    let noteParties = 'sur ' + etat.parties.length + ' chargées · ' + etat.moisCharges + ' mois';
    if (etat.moisCharges < etat.listeMois.length) {
        let texte = 'Charger tout l\'historique';
        if (chargementTout) {
            texte = 'Chargement… ' + etat.moisCharges + ' / ' + etat.listeMois.length + ' mois';
        }
        noteParties = noteParties + '<button class="lien-tuile" id="tout-charger"' + (chargementTout ? ' disabled' : '') + '>' + texte + '</button>';
    } else if (etat.listeMois.length > 0) {
        noteParties = noteParties + '<span class="lien-tuile fini">Tout ton historique est chargé</span>';
    }

    // Le titre : quel filtre et combien de parties
    let nomFiltre = 'Toutes les cadences';
    if (filtre !== 'toutes') {
        nomFiltre = NOMS_CADENCES[filtre] || filtre;
    }
    let options = '';
    for (let i = 0; i < CHOIX_PERIODES.length; i++) {
        const choix = CHOIX_PERIODES[i];
        options = options + '<option value="' + choix.valeur + '"' + (choix.valeur === periode ? ' selected' : '') + '>' + choix.nom + '</option>';
    }

    return '<div class="entete-stats">'
        + '<div class="stats-titre"><h2>Tes stats</h2>'
        + '<span class="puce-cadence">' + (filtre !== 'toutes' ? iconeCadence(filtre) : '') + nomFiltre + '</span></div>'
        + '<label class="choix-periode"><span>Sur</span>'
        + '<select id="choix-periode" aria-label="Nombre de parties pour les stats">' + options + '</select>'
        + '<span class="fleche-choix">▾</span></label>'
        + '</div>'
        + '<section class="tuiles">'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Précision moyenne</span><b class="tuile-valeur"' + couleur + '>' + precision + '</b><span class="tuile-note">' + notePrecision + '</span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Victoires</span><b class="tuile-valeur">' + pourcentage + ' %</b><span class="tuile-note"><i class="v">' + victoires + ' V</i> · <i class="n">' + nulles + ' N</i> · <i class="d">' + defaites + ' D</i></span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Gaffes par partie</span><b class="tuile-valeur">' + gaffesParPartie + '</b><span class="tuile-note">' + noteGaffes + '</span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Parties</span><b class="tuile-valeur">' + total + '</b><span class="tuile-note">' + noteParties + '</span></div>'
        + '</section>';
}


// « Tout analyser » : 0 à 1 (les parties finies + la partie en cours)
function avancementLot() {
    if (!etat.lot) {
        return 0;
    }
    const restant = nombreRestant();
    const total = Math.max(etat.lot.total, restant, 1);
    let faites = total - restant;
    if (etat.enCours !== null) {
        faites = faites + etat.progression;
    }
    return Math.min(1, faites / total);
}


// Environ combien de temps pour analyser N parties (selon la profondeur)
function dureeEstimee(nombre) {
    let secondes = 20;
    if (etat.reglages.profondeur >= 22) {
        secondes = 150;
    } else if (etat.reglages.profondeur >= 18) {
        secondes = 60;
    }
    const minutes = Math.max(1, Math.round((nombre * secondes) / 60));
    return '≈ ' + minutes + ' min';
}


// Le bandeau « Tout analyser »
function blocToutAnalyser() {
    if (etat.parties.length === 0) {
        return '';
    }

    // a) Ça tourne
    if (etat.lot) {
        const restant = nombreRestant();
        const total = Math.max(etat.lot.total, restant);
        const faites = total - restant;
        return '<section class="bandeau-lot carte-verre en-cours">'
            + '<div class="lot-icone"><span class="rond-chargement"></span></div>'
            + '<div class="lot-infos">'
            + '<b>Analyse de tes parties…</b>'
            + '<span>' + faites + ' / ' + total + ' terminées · ' + dureeEstimee(restant) + ' restantes</span>'
            + '<span class="lot-barre"><span class="lot-barre-remplie" data-lot style="width:' + (avancementLot() * 100).toFixed(1) + '%"></span></span>'
            + '</div>'
            + '<button class="bouton-fantome bouton-lot" id="arreter-lot">Arrêter</button>'
            + '</section>';
    }

    // b) Il reste des parties à analyser
    const aFaire = partiesNonAnalysees(partiesFiltrees());
    if (aFaire.length > 0) {
        let texte = aFaire.length + ' parties pas encore analysées';
        if (aFaire.length === 1) {
            texte = '1 partie pas encore analysée';
        }
        return '<section class="bandeau-lot carte-verre">'
            + '<div class="lot-icone lot-icone-eclair">' + ICONES.eclairGros + '</div>'
            + '<div class="lot-infos">'
            + '<b>' + texte + '</b>'
            + '<span>' + dureeEstimee(aFaire.length) + ' · ça continue même si tu ouvres une partie</span>'
            + '</div>'
            + '<button class="bouton-principal bouton-lot" id="tout-analyser">' + ICONES.eclair + 'Tout analyser</button>'
            + '</section>';
    }

    // c) Tout est fait
    let conseil = 'Tout ton historique est chargé et analysé.';
    if (etat.moisCharges < etat.listeMois.length) {
        conseil = 'Pour en avoir plus, charge des parties plus anciennes (tuile « Parties » ou en bas de la liste).';
    }
    return '<section class="bandeau-lot carte-verre fini">'
        + '<div class="lot-icone lot-icone-ok">' + ICONES.coche + '</div>'
        + '<div class="lot-infos"><b>Toutes ces parties sont analysées</b>'
        + '<span>' + conseil + '</span></div>'
        + '</section>';
}


function blocFiltres() {
    const choix = [
        { cle: 'toutes', nom: 'Toutes' },
        { cle: 'rapid', nom: 'Rapide' },
        { cle: 'blitz', nom: 'Blitz' },
        { cle: 'bullet', nom: 'Bullet' },
        { cle: 'daily', nom: 'Journalier' }
    ];

    let html = '<div class="filtres">';
    for (let i = 0; i < choix.length; i++) {
        let classe = 'puce-filtre';
        if (choix[i].cle === filtre) {
            classe = classe + ' actif';
        }
        html = html + '<button class="' + classe + '" data-filtre="' + choix[i].cle + '">' + choix[i].nom + '</button>';
    }
    html = html + '</div>';
    return html;
}


function etatAnalyse(partie) {
    if (!estAnalysable(partie)) {
        return '<span class="etiquette">Variante</span>';
    }

    if (estAnalysee(partie.id)) {
        const analyse = etat.analyses[partie.id];
        const precision = analyse.precision[partie.couleur];
        const compte = analyse.compte[partie.couleur];
        let fautes = '';
        const aMontrer = ['brillant', 'genial', 'erreur', 'gaffe'];
        for (let k = 0; k < aMontrer.length; k++) {
            const nombre = compte[aMontrer[k]];
            if (nombre) {
                fautes = fautes + '<span class="mini-faute">' + iconeCategorie(aMontrer[k], 15) + nombre + '</span>';
            }
        }
        return '<div class="precision-carte">'
            + '<b style="color:' + couleurPrecision(precision) + '">' + precision.toFixed(1) + '</b>'
            + '<span>précision</span>'
            + '<div class="mini-fautes">' + fautes + '</div>'
            + '</div>';
    }

    if (etat.enCours === partie.id) {
        const pourcentage = Math.round(etat.progression * 100);
        return '<div class="mini-progression" data-progression>'
            + '<span class="mini-texte">Analyse… ' + pourcentage + ' %</span>'
            + '<span class="mini-barre"><span class="mini-barre-remplie" style="width:' + pourcentage + '%"></span></span>'
            + '</div>';
    }

    if (etat.file.indexOf(partie.id) !== -1) {
        return '<span class="etiquette etiquette-attente">En attente</span>';
    }

    if (etat.erreursAnalyse[partie.id]) {
        return '<button class="bouton-petit" data-analyser="' + echapper(partie.id) + '">Réessayer</button>';
    }

    return '<button class="bouton-petit" data-analyser="' + echapper(partie.id) + '">Analyser</button>';
}


function cartePartie(partie) {
    const joueurs = moiEtAdversaire(partie);
    let ouverture = '';
    if (partie.ouverture && partie.ouverture.nom) {
        ouverture = decouperOuverture(partie.ouverture.nom).famille;
    }

    let symbole = 'D';
    if (partie.resultat === 'victoire') {
        symbole = 'V';
    }
    if (partie.resultat === 'nulle') {
        symbole = 'N';
    }

    let couleurPion = 'pion-blanc';
    if (partie.couleur === 'b') {
        couleurPion = 'pion-noir';
    }

    return '<a class="carte-partie resultat-' + partie.resultat + '" href="#/partie/' + encodeURIComponent(partie.id) + '">'
        + '<span class="resultat-rond">' + symbole + '</span>'
        + '<div class="cp-infos">'
        + '<div class="cp-ligne1"><span class="' + couleurPion + '"></span><b>' + echapper(joueurs.adversaire.nom) + '</b> <span class="elo">' + echapper(joueurs.adversaire.elo) + '</span></div>'
        + '<div class="cp-ligne2">' + iconeCadence(partie.cadence) + '<span>' + (NOMS_CADENCES[partie.cadence] || partie.cadence) + '</span>'
        + '<span class="point">·</span><span>' + formaterDate(partie.fin) + '</span>'
        + (partie.raison ? '<span class="point">·</span><span>' + echapper(partie.raison) + '</span>' : '')
        + '</div>'
        + (ouverture ? '<div class="cp-ligne3">' + echapper(ouverture) + '</div>' : '')
        + '</div>'
        + '<div class="cp-droite">' + etatAnalyse(partie) + '</div>'
        + '</a>';
}


function blocListe() {
    if (etat.chargement && etat.parties.length === 0) {
        let squelettes = '';
        for (let i = 0; i < 5; i++) {
            squelettes = squelettes + '<div class="carte-partie squelette"></div>';
        }
        return '<div class="liste-parties">' + squelettes + '</div>';
    }

    const liste = partiesFiltrees();
    if (liste.length === 0) {
        return '<div class="vide carte-verre">Aucune partie trouvée pour ce filtre.</div>';
    }

    let html = '<div class="liste-parties">';
    for (let i = 0; i < liste.length; i++) {
        html = html + cartePartie(liste[i]);
    }
    html = html + '</div>';

    if (etat.moisCharges < etat.listeMois.length) {
        let texte = 'Charger des parties plus anciennes';
        if (chargementPlus) {
            texte = 'Chargement…';
        }
        html = html + '<button class="bouton-large" id="charger-plus">' + texte + '</button>';
    }

    return html;
}


function blocErreur() {
    return '<section class="carte-verre bloc-erreur">'
        + '<h2>Oups</h2>'
        + '<p>' + echapper(etat.erreur) + '</p>'
        + '<div class="rangee-boutons">'
        + '<button class="bouton-principal" id="reessayer">Réessayer</button>'
        + '<button class="bouton-fantome" id="profil-changer">Changer de compte</button>'
        + '</div>'
        + '</section>';
}


// -------------------------------------------------------------
//  Dessin de la page + clics
// -------------------------------------------------------------
function dessiner() {
    if (!conteneur) {
        return;
    }

    let html = '';
    if (etat.erreur) {
        html = blocErreur();
    } else {
        html = blocProfil()
            + blocChiffres()
            + '<div class="titre-section"><h2>Tes parties</h2>' + blocFiltres() + '</div>'
            + blocToutAnalyser()
            + blocListe();
    }

    conteneur.innerHTML = '<div class="page page-accueil">' + html + '</div>';
    brancherClics();
}


function brancherClics() {
    const changer = conteneur.querySelector('#profil-changer');
    if (changer) {
        changer.addEventListener('click', function () {
            document.getElementById('bouton-compte').click();
        });
    }

    const reessayer = conteneur.querySelector('#reessayer');
    if (reessayer) {
        reessayer.addEventListener('click', function () {
            etat.actions.recharger();
        });
    }

    const filtres = conteneur.querySelectorAll('[data-filtre]');
    for (let i = 0; i < filtres.length; i++) {
        filtres[i].addEventListener('click', function () {
            filtre = filtres[i].getAttribute('data-filtre');
            dessiner();
        });
    }

    const boutons = conteneur.querySelectorAll('[data-analyser]');
    for (let i = 0; i < boutons.length; i++) {
        boutons[i].addEventListener('click', function (evenement) {
            evenement.preventDefault();
            evenement.stopPropagation();
            ajouterALaFile(boutons[i].getAttribute('data-analyser'), true);
        });
    }

    // Le nombre de parties pour les stats (10, 20, 50, 100 ou toutes)
    const choixPeriode = conteneur.querySelector('#choix-periode');
    if (choixPeriode) {
        choixPeriode.addEventListener('change', function () {
            periode = parseInt(choixPeriode.value);
            ecrireReglage('periodeStats', periode);
            dessiner();
        });
    }

    // Charger tous les mois chez chess.com (tout l'historique)
    const toutCharger = conteneur.querySelector('#tout-charger');
    if (toutCharger) {
        toutCharger.addEventListener('click', async function () {
            if (chargementTout) {
                return;
            }
            chargementTout = true;
            dessiner();
            try {
                while (etat.moisCharges < etat.listeMois.length) {
                    const avant = etat.moisCharges;
                    await etat.actions.chargerPlusDeMois();
                    if (etat.moisCharges === avant) {
                        break;
                    }
                }
            } catch (erreur) {
                console.error(erreur);
            }
            chargementTout = false;
            dessiner();
        });
    }

    const tout = conteneur.querySelector('#tout-analyser');
    if (tout) {
        tout.addEventListener('click', function () {
            toutAnalyser(partiesFiltrees());
        });
    }

    const arreter = conteneur.querySelector('#arreter-lot');
    if (arreter) {
        arreter.addEventListener('click', function () {
            arreterLot();
        });
    }

    const plus = conteneur.querySelector('#charger-plus');
    if (plus) {
        plus.addEventListener('click', async function () {
            if (chargementPlus) {
                return;
            }
            chargementPlus = true;
            dessiner();
            try {
                await etat.actions.chargerPlusDeMois();
            } catch (erreur) {
                console.error(erreur);
            }
            chargementPlus = false;
            dessiner();
        });
    }
}
