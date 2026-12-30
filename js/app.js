// =============================================================
//  app.js
//  Le point de départ du site (comme le "main").
//
//  Le chemin :
//    1. demarrer()        -> lit le pseudo, charge le livre d'ouvertures
//    2. chargerCompte()   -> profil + parties chez chess.com
//    3. remplirFileAuto() -> lance l'analyse des nouvelles parties
//    4. afficherPage()    -> montre la bonne page selon l'adresse (#/...)
// =============================================================

import { etat, abonner, notifier, echapper, JEUX_PIECES, PLATEAUX } from './etat.js';
import { voixDisponible, voixFrancaises, voixDuCoach, choisirVoix, parler, quandLesVoixSontPretes } from './voix.js';
import { chargerProfil, chargerStats, chargerListeMois, chargerMois, preparerPartie } from './api.js';
import { lireAnalyse, lireMois, ecrireMois, lireReglage, ecrireReglage, toutEffacer } from './stockage.js';
import { chargerLivre, trouverOuverture } from './livre.js';
import { lirePgn } from './pgn.js';
import { nomDepuisLienChessCom } from './ouvertures-fr.js';
import { remplirFileAuto, viderFile } from './file-analyse.js';
import { VERSION, verifierMiseAJour } from './version.js';

import * as pageAccueil from './vues/accueil.js';
import * as pagePartie from './vues/partie.js';
import * as pageOuvertures from './vues/ouvertures.js';
import * as pageErreurs from './vues/erreurs.js';


const PSEUDO_PAR_DEFAUT = 'Jtesmoke';
const MOIS_PAR_CHARGEMENT = 3;

let pageActuelle = null;


// -------------------------------------------------------------
//  1) Démarrage
// -------------------------------------------------------------
async function demarrer() {
    // Le pseudo : dans l'adresse (?u=...), sinon le dernier utilisé
    const parametres = new URLSearchParams(window.location.search);
    let pseudo = parametres.get('u');
    if (!pseudo) {
        pseudo = lireReglage('pseudo', PSEUDO_PAR_DEFAUT);
    }
    etat.pseudo = pseudo;

    etat.actions.chargerPlusDeMois = chargerPlusDeMois;
    etat.actions.changerDeCompte = changerDeCompte;
    etat.actions.recharger = chargerCompte;

    appliquerApparence();
    installerEntete();
    installerFenetres();

    // Nouvelle version du site ? (au démarrage, puis toutes les 5 minutes)
    document.getElementById('version-site').textContent = 'Version ' + VERSION;
    document.getElementById('bouton-maj').addEventListener('click', function () {
        window.location.reload();
    });
    verifierMiseAJour(true);
    setInterval(function () {
        verifierMiseAJour(false);
    }, 5 * 60 * 1000);

    window.addEventListener('hashchange', afficherPage);
    abonner(surChangement);

    afficherPage();

    try {
        await chargerLivre();
    } catch (erreur) {
        console.warn('Livre d\'ouvertures non chargé', erreur);
    }

    await chargerCompte();
}


// -------------------------------------------------------------
//  2) Charger le compte chess.com
// -------------------------------------------------------------
async function chargerCompte() {
    etat.chargement = true;
    etat.erreur = null;
    etat.profil = null;
    etat.stats = null;
    etat.parties = [];
    etat.listeMois = [];
    etat.moisCharges = 0;
    notifier('parties');
    mettreAJourEntete();

    try {
        etat.profil = await chargerProfil(etat.pseudo);
        etat.stats = await chargerStats(etat.pseudo);
        etat.listeMois = await chargerListeMois(etat.pseudo);
        mettreAJourEntete();

        await chargerPlusDeMois();

    } catch (erreur) {
        if (erreur && erreur.code === 404) {
            etat.erreur = 'Le compte « ' + etat.pseudo + ' » n\'existe pas sur chess.com.';
        } else {
            etat.erreur = 'Impossible de joindre chess.com pour le moment. Vérifie ta connexion et réessaie.';
        }
        console.error(erreur);
    }

    etat.chargement = false;
    notifier('parties');
    mettreAJourEntete();

    remplirFileAuto();
}


// Charge les mois suivants (en remontant dans le temps)
async function chargerPlusDeMois() {
    const total = etat.listeMois.length;
    const debut = total - etat.moisCharges - 1;
    const fin = Math.max(0, debut - MOIS_PAR_CHARGEMENT + 1);
    const pseudoAuDepart = etat.pseudo;

    for (let i = debut; i >= fin; i--) {
        const adresse = etat.listeMois[i];
        const cle = etat.pseudo.toLowerCase() + '|' + adresse;
        const estMoisCourant = (i === total - 1);

        let jeux = null;

        // Les mois passés ne changent plus : on les garde en mémoire
        if (!estMoisCourant) {
            const enMemoire = await lireMois(cle);
            if (enMemoire) {
                jeux = enMemoire.jeux;
            }
        }

        if (jeux === null) {
            jeux = await chargerMois(adresse);
            if (!estMoisCourant) {
                await ecrireMois({ cle: cle, jeux: jeux });
            }
        }

        // Si on a changé de compte entre-temps, on arrête
        if (etat.pseudo !== pseudoAuDepart) {
            return;
        }

        await ajouterParties(jeux);
        etat.moisCharges++;
        notifier('parties');
    }
}


async function ajouterParties(jeux) {
    for (let i = 0; i < jeux.length; i++) {
        const partie = preparerPartie(jeux[i], etat.pseudo);

        // Nom de l'ouverture (sans moteur : juste avec le livre)
        partie.ouverture = null;
        if (partie.pgn) {
            const lecture = lirePgn(partie.pgn);
            const sans = [];
            for (let k = 0; k < lecture.coups.length && k < 40; k++) {
                sans.push(lecture.coups[k].san);
            }
            partie.nbCoups = Math.ceil(lecture.coups.length / 2);
            if (partie.regles === 'chess') {
                partie.ouverture = trouverOuverture(sans);
            }
        }
        if (!partie.ouverture && partie.eco) {
            partie.ouverture = { eco: '', nom: nomDepuisLienChessCom(partie.eco) };
        }

        // Analyse déjà faite lors d'une visite précédente ?
        if (etat.analyses[partie.id] === undefined) {
            const analyse = await lireAnalyse(partie.id);
            if (analyse) {
                etat.analyses[partie.id] = analyse;
            }
        }

        etat.parties.push(partie);
    }

    // De la plus récente à la plus ancienne
    etat.parties.sort(function (a, b) {
        return b.fin - a.fin;
    });
}


function changerDeCompte(nouveauPseudo) {
    nouveauPseudo = nouveauPseudo.trim();
    if (nouveauPseudo === '') {
        return;
    }

    viderFile();
    etat.pseudo = nouveauPseudo;
    ecrireReglage('pseudo', nouveauPseudo);

    // On enlève ?u=... de l'adresse pour garder le nouveau compte
    const adresse = window.location.pathname + '#/';
    window.history.replaceState(null, '', adresse);

    afficherPage();
    chargerCompte();
}


// -------------------------------------------------------------
//  3) Les pages
// -------------------------------------------------------------
function afficherPage() {
    const conteneur = document.getElementById('vue');
    const route = window.location.hash.replace(/^#\/?/, '');
    const morceaux = route.split('/');

    let page = pageAccueil;
    let parametre = null;
    let parametre2 = null;
    let onglet = 'parties';

    if (morceaux[0] === 'partie' && morceaux[1]) {
        page = pagePartie;
        parametre = decodeURIComponent(morceaux[1]);
        if (morceaux[2]) {
            parametre2 = morceaux[2];
        }
        onglet = 'parties';
    } else if (morceaux[0] === 'ouvertures') {
        page = pageOuvertures;
        onglet = 'ouvertures';
        // #/ouvertures/catalogue et #/ouvertures/catalogue/<id>
        if (morceaux[1]) {
            parametre = morceaux[1];
        }
        if (morceaux[2]) {
            parametre2 = decodeURIComponent(morceaux[2]);
        }
    } else if (morceaux[0] === 'erreurs') {
        page = pageErreurs;
        onglet = 'erreurs';
    }

    // Onglet actif dans le menu
    const liens = document.querySelectorAll('[data-onglet]');
    for (let i = 0; i < liens.length; i++) {
        if (liens[i].getAttribute('data-onglet') === onglet) {
            liens[i].classList.add('actif');
        } else {
            liens[i].classList.remove('actif');
        }
    }

    if (pageActuelle && pageActuelle.quitter) {
        pageActuelle.quitter();
    }
    pageActuelle = page;
    page.afficher(conteneur, parametre, parametre2);
    window.scrollTo(0, 0);

    // Petite animation d'entrée
    conteneur.classList.remove('entree');
    void conteneur.offsetWidth;
    conteneur.classList.add('entree');
}


function surChangement(type) {
    if (type === 'progression' || type === 'file') {
        mettreAJourIndicateur();
    }
    if (pageActuelle && pageActuelle.mettreAJour) {
        pageActuelle.mettreAJour(type);
    }
}


// -------------------------------------------------------------
//  4) L'en-tête (logo, menu, compte, indicateur d'analyse)
// -------------------------------------------------------------
function installerEntete() {
    document.getElementById('bouton-compte').addEventListener('click', function () {
        ouvrirFenetre('fenetre-compte');
        const champ = document.getElementById('champ-pseudo');
        champ.value = etat.pseudo;
        champ.focus();
        champ.select();
    });

    document.getElementById('bouton-reglages').addEventListener('click', function () {
        choisirOption('choix-profondeur', etat.reglages.profondeur, 'Profondeur ' + etat.reglages.profondeur);
        choisirOption('choix-auto', etat.reglages.nbAuto, 'Mes ' + etat.reglages.nbAuto + ' dernières parties');
        dessinerChoixVisuels();
        ouvrirFenetre('fenetre-reglages');
    });

    document.getElementById('indicateur-analyse').addEventListener('click', function () {
        if (etat.enCours) {
            window.location.hash = '#/partie/' + encodeURIComponent(etat.enCours);
        }
    });
}


// Choisit une valeur dans une liste (et l'ajoute si elle n'y est pas)
function choisirOption(id, valeur, texte) {
    const liste = document.getElementById(id);
    liste.value = String(valeur);
    if (liste.value !== String(valeur)) {
        const option = document.createElement('option');
        option.value = String(valeur);
        option.textContent = texte;
        liste.appendChild(option);
        liste.value = String(valeur);
    }
}


function mettreAJourEntete() {
    const nom = document.getElementById('nom-compte');
    const avatar = document.getElementById('avatar-compte');

    if (etat.profil && etat.profil.username) {
        nom.textContent = etat.profil.username;
    } else {
        nom.textContent = etat.pseudo;
    }

    if (etat.profil && etat.profil.avatar) {
        avatar.innerHTML = '<img src="' + echapper(etat.profil.avatar) + '" alt="">';
    } else {
        avatar.textContent = etat.pseudo.charAt(0).toUpperCase();
    }
}


function mettreAJourIndicateur() {
    const indicateur = document.getElementById('indicateur-analyse');
    const texte = document.getElementById('texte-indicateur');

    if (etat.enCours) {
        indicateur.classList.add('visible');
        let reste = '';
        if (etat.file.length > 0) {
            reste = ' · +' + etat.file.length;
        }
        texte.textContent = 'Analyse ' + Math.round(etat.progression * 100) + ' %' + reste;
    } else {
        indicateur.classList.remove('visible');
    }
}


// -------------------------------------------------------------
//  5) L'apparence : couleurs de l'échiquier et jeu de pièces
// -------------------------------------------------------------
function appliquerApparence() {
    let plateau = PLATEAUX[0];
    for (let i = 0; i < PLATEAUX.length; i++) {
        if (PLATEAUX[i].cle === etat.reglages.plateau) {
            plateau = PLATEAUX[i];
        }
    }
    document.documentElement.style.setProperty('--case-claire', plateau.claire);
    document.documentElement.style.setProperty('--case-foncee', plateau.foncee);
}


// Les petits boutons avec aperçu dans la fenêtre Réglages
function dessinerChoixVisuels() {
    let html = '';
    for (let i = 0; i < JEUX_PIECES.length; i++) {
        const jeu = JEUX_PIECES[i];
        const actif = jeu.cle === etat.reglages.pieces ? ' actif' : '';
        html = html + '<button type="button" class="choix-visuel' + actif + '" data-pieces="' + jeu.cle + '">'
            + '<span class="apercu-pieces">'
            + '<img src="img/pieces/' + jeu.cle + '/wN.svg" alt=""><img src="img/pieces/' + jeu.cle + '/bQ.svg" alt="">'
            + '</span><span>' + jeu.nom + '</span></button>';
    }
    document.getElementById('choix-pieces').innerHTML = html;

    html = '';
    for (let i = 0; i < PLATEAUX.length; i++) {
        const p = PLATEAUX[i];
        const actif = p.cle === etat.reglages.plateau ? ' actif' : '';
        html = html + '<button type="button" class="choix-visuel' + actif + '" data-plateau="' + p.cle + '">'
            + '<span class="apercu-plateau">'
            + '<i style="background:' + p.claire + '"></i><i style="background:' + p.foncee + '"></i>'
            + '<i style="background:' + p.foncee + '"></i><i style="background:' + p.claire + '"></i>'
            + '</span><span>' + p.nom + '</span></button>';
    }
    document.getElementById('choix-plateau').innerHTML = html;

    dessinerChoixVoix();

    const boutonsPieces = document.querySelectorAll('[data-pieces]');
    for (let i = 0; i < boutonsPieces.length; i++) {
        boutonsPieces[i].addEventListener('click', function () {
            etat.reglages.pieces = boutonsPieces[i].getAttribute('data-pieces');
            ecrireReglage('pieces', etat.reglages.pieces);
            dessinerChoixVisuels();
            notifier('apparence');
        });
    }

    const boutonsPlateau = document.querySelectorAll('#choix-plateau [data-plateau]');
    for (let i = 0; i < boutonsPlateau.length; i++) {
        boutonsPlateau[i].addEventListener('click', function () {
            etat.reglages.plateau = boutonsPlateau[i].getAttribute('data-plateau');
            ecrireReglage('plateau', etat.reglages.plateau);
            appliquerApparence();
            dessinerChoixVisuels();
            notifier('apparence');
        });
    }
}


// La voix du coach : la liste des voix françaises de ton appareil
function dessinerChoixVoix() {
    const liste = document.getElementById('choix-voix');
    const info = document.getElementById('info-voix');
    if (!liste) {
        return;
    }
    if (!voixDisponible()) {
        liste.innerHTML = '<option>Pas de voix sur ce navigateur</option>';
        liste.disabled = true;
        return;
    }
    const voix = voixFrancaises();
    if (voix.length === 0) {
        liste.innerHTML = '<option>Voix française par défaut</option>';
        if (info) {
            info.textContent = 'Aucune voix française installée sur cet appareil : le navigateur choisit la sienne. Sur Windows, tu peux ajouter une voix française dans Paramètres > Heure et langue > Voix.';
        }
        return;
    }
    const choisie = voixDuCoach();
    let html = '';
    for (let i = 0; i < voix.length; i++) {
        const v = voix[i];
        let pays = '';
        if (v.lang.toLowerCase().indexOf('fr-fr') === 0 || v.lang.toLowerCase().indexOf('fr_fr') === 0) {
            pays = ' · France';
        } else if (v.lang.toLowerCase().indexOf('ca') !== -1) {
            pays = ' · Québec';
        }
        html = html + '<option value="' + echapper(v.name) + '"' + (choisie && choisie.name === v.name ? ' selected' : '') + '>'
            + echapper(v.name.replace('Microsoft ', '').replace(' Online (Natural)', ' (naturelle)')) + pays + '</option>';
    }
    liste.innerHTML = html;
}


function installerVoix() {
    const liste = document.getElementById('choix-voix');
    if (!liste) {
        return;
    }
    liste.addEventListener('change', function () {
        choisirVoix(liste.value);
        parler('Salut ! C\'est moi qui vais t\'expliquer tes coups.');
    });
    document.getElementById('tester-voix').addEventListener('click', function () {
        parler('Ce coup laisse ton cavalier en c3 sans défense : l\'adversaire le prend avec Bxc3.');
    });
    // Les voix arrivent parfois après le chargement : on remet la liste à jour
    quandLesVoixSontPretes(dessinerChoixVoix);
}


// -------------------------------------------------------------
//  6) Les petites fenêtres (changer de compte, réglages)
// -------------------------------------------------------------
function ouvrirFenetre(id) {
    document.getElementById(id).classList.add('ouverte');
}

function fermerFenetres() {
    const fenetres = document.querySelectorAll('.fenetre');
    for (let i = 0; i < fenetres.length; i++) {
        fenetres[i].classList.remove('ouverte');
    }
}


function installerFenetres() {
    installerVoix();
    const fonds = document.querySelectorAll('.fenetre');
    for (let i = 0; i < fonds.length; i++) {
        fonds[i].addEventListener('click', function (evenement) {
            if (evenement.target === fonds[i]) {
                fermerFenetres();
            }
        });
    }

    const boutonsFermer = document.querySelectorAll('[data-fermer]');
    for (let i = 0; i < boutonsFermer.length; i++) {
        boutonsFermer[i].addEventListener('click', fermerFenetres);
    }

    document.getElementById('formulaire-compte').addEventListener('submit', function (evenement) {
        evenement.preventDefault();
        const pseudo = document.getElementById('champ-pseudo').value;
        fermerFenetres();
        changerDeCompte(pseudo);
    });

    document.getElementById('formulaire-reglages').addEventListener('submit', function (evenement) {
        evenement.preventDefault();
        etat.reglages.profondeur = parseInt(document.getElementById('choix-profondeur').value);
        etat.reglages.nbAuto = parseInt(document.getElementById('choix-auto').value);
        ecrireReglage('profondeur2', etat.reglages.profondeur);
        ecrireReglage('nbAuto', etat.reglages.nbAuto);
        fermerFenetres();
        remplirFileAuto();
    });

    document.getElementById('bouton-effacer').addEventListener('click', async function () {
        viderFile();
        await toutEffacer();
        etat.analyses = {};
        fermerFenetres();
        notifier('analyse');
        chargerCompte();
    });

    document.addEventListener('keydown', function (evenement) {
        if (evenement.key === 'Escape') {
            fermerFenetres();
        }
    });
}


demarrer();
