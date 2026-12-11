// =============================================================
//  vues/partie.js
//  La page "bilan" d'une partie :
//    - l'échiquier avec la barre d'évaluation
//    - la carte qui explique le coup affiché
//    - la courbe d'évaluation
//    - 3 onglets : Résumé, Coups, Temps
// =============================================================

import { Chess } from '../../vendor/chess.js';
import { etat, trouverPartie, moiEtAdversaire, estAnalysable, NOMS_CADENCES, echapper } from '../etat.js';
import { estAnalysee, ajouterALaFile } from '../file-analyse.js';
import { lirePgn, lireCadence } from '../pgn.js';
import { dessinerEchiquier } from '../echiquier.js';
import { CATEGORIES, ORDRE_CATEGORIES, FAUTES, pastille } from '../categories.js';
import { chancesBlancs, texteEval } from '../analyse.js';
import { grapheEval, grapheTemps, formaterDuree, formaterHorloge } from '../graphiques.js';
import { ICONES, iconeCadence } from '../icones.js';
import { decouperOuverture } from '../ouvertures-fr.js';
import { couleurPrecision, formaterDate } from './accueil.js';


let conteneur = null;
let idPartie = null;
let ply = 0;                 // 0 = position de départ, 1 = après le 1er coup...
let onglet = 'resume';
let orientation = 'w';
let donnees = null;          // { positions, coups, evals?, analyse? }
let ecouteClavier = null;


export function afficher(nouveauConteneur, id, plyDemande) {
    quitter();
    conteneur = nouveauConteneur;

    if (id !== idPartie) {
        idPartie = id;
        ply = 0;
        onglet = 'resume';
        donnees = null;
    }

    // Lien direct vers un coup précis : #/partie/ID/12
    if (plyDemande !== undefined && plyDemande !== null && !isNaN(parseInt(plyDemande))) {
        ply = parseInt(plyDemande);
    }

    const partie = trouverPartie(id);
    if (partie) {
        orientation = partie.couleur;
        if (estAnalysable(partie) && !estAnalysee(id)) {
            ajouterALaFile(id, true);
        }
    }

    ecouteClavier = function (evenement) {
        if (evenement.target && (evenement.target.tagName === 'INPUT' || evenement.target.tagName === 'SELECT')) {
            return;
        }
        if (evenement.key === 'ArrowLeft') {
            allerA(ply - 1);
            evenement.preventDefault();
        }
        if (evenement.key === 'ArrowRight') {
            allerA(ply + 1);
            evenement.preventDefault();
        }
        if (evenement.key === 'Home') {
            allerA(0);
        }
        if (evenement.key === 'End' && donnees) {
            allerA(donnees.positions.length - 1);
        }
    };
    document.addEventListener('keydown', ecouteClavier);

    dessiner();
}


export function quitter() {
    if (ecouteClavier) {
        document.removeEventListener('keydown', ecouteClavier);
        ecouteClavier = null;
    }
}


export function mettreAJour(type) {
    if (type === 'progression') {
        const barre = conteneur.querySelector('[data-progression-grande]');
        if (barre && etat.enCours === idPartie) {
            const pourcentage = Math.round(etat.progression * 100);
            barre.querySelector('.grande-barre-remplie').style.width = pourcentage + '%';
            barre.querySelector('.grande-progression-texte').textContent = pourcentage + ' %';
        }
        return;
    }

    if (type === 'parties' && !donnees) {
        afficher(conteneur, idPartie);
        return;
    }

    // Une analyse vient de finir : si c'est la nôtre, on redessine tout
    if (type === 'analyse' && donnees && !donnees.analyse && estAnalysee(idPartie)) {
        donnees = null;
        dessiner();
        return;
    }

    if (type === 'file' && donnees && !donnees.analyse) {
        dessinerPanneau();
    }
}


// -------------------------------------------------------------
//  Préparer les données (avec ou sans analyse)
// -------------------------------------------------------------
function preparerDonnees(partie) {
    if (estAnalysee(partie.id)) {
        const analyse = etat.analyses[partie.id];
        return { positions: analyse.positions, coups: analyse.coups, evals: analyse.evals, analyse: analyse };
    }

    // Pas encore analysée : on rejoue juste la partie pour l'échiquier
    const lecture = lirePgn(partie.pgn);
    let jeu = new Chess();
    if (lecture.entetes.SetUp === '1' && lecture.entetes.FEN) {
        jeu = new Chess(lecture.entetes.FEN);
    }
    const positions = [jeu.fen()];
    const coups = [];

    for (let i = 0; i < lecture.coups.length; i++) {
        let m;
        try {
            m = jeu.move(lecture.coups[i].san);
        } catch (erreur) {
            break;
        }
        coups.push({ san: m.san, de: m.from, a: m.to, couleur: m.color, horloge: lecture.coups[i].horloge, temps: null });
        positions.push(jeu.fen());
    }

    return { positions: positions, coups: coups, evals: null, analyse: null };
}


function allerA(nouveauPly) {
    if (!donnees) {
        return;
    }
    nouveauPly = Math.max(0, Math.min(donnees.positions.length - 1, nouveauPly));
    if (nouveauPly === ply) {
        return;
    }
    ply = nouveauPly;
    dessinerPosition();
}


// -------------------------------------------------------------
//  Dessin de la page
// -------------------------------------------------------------
function dessiner() {
    if (!conteneur) {
        return;
    }

    const partie = trouverPartie(idPartie);

    if (!partie) {
        if (etat.chargement) {
            conteneur.innerHTML = '<div class="page"><div class="chargement-page"><span class="rond-chargement"></span>Chargement de la partie…</div></div>';
        } else {
            conteneur.innerHTML = '<div class="page"><div class="carte-verre vide">Partie introuvable. <a href="#/">Retour à tes parties</a></div></div>';
        }
        return;
    }

    if (!donnees) {
        donnees = preparerDonnees(partie);
        ply = Math.min(ply, donnees.positions.length - 1);
    }

    const joueurs = moiEtAdversaire(partie);
    let titreResultat = 'Défaite';
    if (partie.resultat === 'victoire') {
        titreResultat = 'Victoire';
    }
    if (partie.resultat === 'nulle') {
        titreResultat = 'Nulle';
    }

    conteneur.innerHTML = '<div class="page page-partie">'
        + '<div class="barre-retour">'
        + '<a href="#/" class="lien-retour">' + ICONES.retour + '<span>Parties</span></a>'
        + '<div class="titre-partie">'
        + '<span class="badge-resultat resultat-' + partie.resultat + '">' + titreResultat + '</span>'
        + '<b>vs ' + echapper(joueurs.adversaire.nom) + '</b>'
        + '<span class="sous-titre">' + iconeCadence(partie.cadence) + (NOMS_CADENCES[partie.cadence] || '') + ' · ' + formaterDate(partie.fin)
        + (partie.raison ? ' · ' + echapper(partie.raison) : '') + '</span>'
        + '</div>'
        + '<a class="bouton-fantome bouton-chesscom" href="' + echapper(partie.url) + '" target="_blank" rel="noopener">' + ICONES.lien + '<span>chess.com</span></a>'
        + '</div>'

        + '<div class="grille-partie">'
        + '<div class="colonne-plateau">'
        + '<div class="joueur" id="joueur-haut"></div>'
        + '<div class="zone-plateau">'
        + '<div class="barre-eval" id="barre-eval"><div class="barre-eval-blanc"></div><span class="barre-eval-texte"></span></div>'
        + '<div class="plateau" id="plateau"></div>'
        + '</div>'
        + '<div class="joueur" id="joueur-bas"></div>'
        + '<div class="controles">'
        + '<button class="bouton-rond" data-aller="debut" title="Début">' + ICONES.debut + '</button>'
        + '<button class="bouton-rond bouton-rond-grand" data-aller="precedent" title="Coup précédent">' + ICONES.precedent + '</button>'
        + '<button class="bouton-rond bouton-rond-grand" data-aller="suivant" title="Coup suivant">' + ICONES.suivant + '</button>'
        + '<button class="bouton-rond" data-aller="fin" title="Fin">' + ICONES.fin + '</button>'
        + '<button class="bouton-rond" data-aller="tourner" title="Tourner l\'échiquier">' + ICONES.tourner + '</button>'
        + '</div>'
        + '</div>'

        + '<div class="colonne-panneau" id="panneau"></div>'
        + '</div>'
        + '</div>';

    const boutons = conteneur.querySelectorAll('[data-aller]');
    for (let i = 0; i < boutons.length; i++) {
        boutons[i].addEventListener('click', function () {
            const action = boutons[i].getAttribute('data-aller');
            if (action === 'debut') {
                allerA(0);
            } else if (action === 'precedent') {
                allerA(ply - 1);
            } else if (action === 'suivant') {
                allerA(ply + 1);
            } else if (action === 'fin') {
                allerA(donnees.positions.length - 1);
            } else if (action === 'tourner') {
                if (orientation === 'w') {
                    orientation = 'b';
                } else {
                    orientation = 'w';
                }
                dessinerPosition();
            }
        });
    }

    // Glisser le doigt sur l'échiquier (téléphone) pour avancer / reculer
    const plateau = conteneur.querySelector('#plateau');
    let debutX = null;
    plateau.addEventListener('touchstart', function (evenement) {
        debutX = evenement.touches[0].clientX;
    }, { passive: true });
    plateau.addEventListener('touchend', function (evenement) {
        if (debutX === null) {
            return;
        }
        const ecart = evenement.changedTouches[0].clientX - debutX;
        if (ecart > 40) {
            allerA(ply - 1);
        } else if (ecart < -40) {
            allerA(ply + 1);
        }
        debutX = null;
    });

    dessinerPanneau();
    dessinerPosition();
}


// Le coup qui mène à la position affichée (null au départ)
function coupAffiche() {
    if (ply === 0) {
        return null;
    }
    return donnees.coups[ply - 1];
}


// Met à jour tout ce qui dépend du coup affiché
function dessinerPosition() {
    const partie = trouverPartie(idPartie);
    const coup = coupAffiche();

    // L'échiquier
    const options = { fen: donnees.positions[ply], orientation: orientation };
    if (coup) {
        options.de = coup.de;
        options.a = coup.a;
        if (donnees.analyse) {
            options.categorie = coup.categorie;
            const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
            if (bonnes.indexOf(coup.categorie) === -1 && coup.meilleurUci) {
                options.fleche = { de: coup.meilleurUci.slice(0, 2), a: coup.meilleurUci.slice(2, 4) };
            }
        }
    }
    dessinerEchiquier(conteneur.querySelector('#plateau'), options);

    // La barre d'évaluation
    const barre = conteneur.querySelector('#barre-eval');
    if (donnees.evals) {
        const ev = donnees.evals[ply];
        const blancs = chancesBlancs(ev);
        barre.classList.remove('sans-eval');
        barre.classList.toggle('inversee', orientation === 'b');
        barre.querySelector('.barre-eval-blanc').style.height = blancs + '%';
        const texte = barre.querySelector('.barre-eval-texte');
        texte.textContent = texteEval(ev).replace('+', '');
        texte.classList.toggle('cote-blanc', blancs >= 50);
    } else {
        barre.classList.add('sans-eval');
    }

    // Les joueurs et leurs horloges
    const joueurs = moiEtAdversaire(partie);
    let couleurAdversaire = 'b';
    if (partie.couleur === 'b') {
        couleurAdversaire = 'w';
    }
    const ligneMoi = ligneJoueur(joueurs.moi, partie.couleur, true, partie);
    const ligneAdversaire = ligneJoueur(joueurs.adversaire, couleurAdversaire, false, partie);

    if (orientation === partie.couleur) {
        conteneur.querySelector('#joueur-bas').innerHTML = ligneMoi;
        conteneur.querySelector('#joueur-haut').innerHTML = ligneAdversaire;
    } else {
        conteneur.querySelector('#joueur-bas').innerHTML = ligneAdversaire;
        conteneur.querySelector('#joueur-haut').innerHTML = ligneMoi;
    }

    // La carte "coach" et le curseur du graphique
    const coach = conteneur.querySelector('#coach');
    if (coach) {
        coach.innerHTML = contenuCoach(partie);
        brancherCoach();
    }
    const graphe = conteneur.querySelector('#graphe');
    if (graphe && donnees.evals) {
        graphe.innerHTML = grapheEval(donnees.evals, donnees.coups, ply);
    }

    // La liste des coups : surligner le coup affiché
    const actifs = conteneur.querySelectorAll('.coup-liste.actif');
    for (let i = 0; i < actifs.length; i++) {
        actifs[i].classList.remove('actif');
    }
    const actif = conteneur.querySelector('.coup-liste[data-ply="' + ply + '"]');
    if (actif) {
        actif.classList.add('actif');
        const liste = conteneur.querySelector('.liste-coups');
        if (liste) {
            const haut = actif.offsetTop - liste.offsetTop;
            if (haut < liste.scrollTop || haut > liste.scrollTop + liste.clientHeight - 40) {
                liste.scrollTop = haut - liste.clientHeight / 2;
            }
        }
    }
}


function horlogeA(couleur) {
    for (let i = ply - 1; i >= 0; i--) {
        const c = donnees.coups[i];
        if (c.couleur === couleur && c.horloge !== null && c.horloge !== undefined) {
            return c.horloge;
        }
    }
    const partie = trouverPartie(idPartie);
    const cadence = lireCadence(partie.controleTemps);
    if (cadence) {
        return cadence.base;
    }
    return null;
}


function ligneJoueur(joueur, couleur, estMoi, partie) {
    const horloge = horlogeA(couleur);
    let aLeTrait = false;
    if (ply < donnees.positions.length) {
        aLeTrait = donnees.positions[ply].split(' ')[1] === couleur;
    }

    let precision = '';
    if (donnees.analyse && donnees.analyse.precision[couleur] !== null) {
        const valeur = donnees.analyse.precision[couleur];
        precision = '<span class="precision-joueur" style="color:' + couleurPrecision(valeur) + '">' + valeur.toFixed(1) + '</span>';
    }

    let classeHorloge = 'horloge';
    if (aLeTrait) {
        classeHorloge = classeHorloge + ' horloge-active';
    }

    return '<span class="pion-' + (couleur === 'w' ? 'blanc' : 'noir') + '"></span>'
        + '<b>' + echapper(joueur.nom) + '</b>'
        + '<span class="elo">' + echapper(joueur.elo) + '</span>'
        + (estMoi ? '<span class="etiquette-toi">toi</span>' : '')
        + precision
        + (horloge !== null ? '<span class="' + classeHorloge + '">' + formaterHorloge(horloge) + '</span>' : '');
}


// -------------------------------------------------------------
//  La carte "coach" qui explique le coup
// -------------------------------------------------------------
function contenuCoach(partie) {
    const coup = coupAffiche();

    if (!donnees.analyse) {
        if (!coup) {
            return '<div class="coach-tete"><span class="coach-titre">Position de départ</span></div>'
                + '<p class="coach-texte">Tu peux déjà rejouer la partie pendant que Stockfish l\'analyse.</p>';
        }
        return '<div class="coach-tete"><span class="coach-titre"><b>' + echapper(coup.san) + '</b></span></div>'
            + '<p class="coach-texte">L\'explication arrive dès que l\'analyse est finie.</p>';
    }

    if (!coup) {
        let ouverture = '';
        if (donnees.analyse.ouverture && donnees.analyse.ouverture.nom) {
            const nom = decouperOuverture(donnees.analyse.ouverture.nom);
            ouverture = '<p class="coach-texte">Ouverture : <b>' + echapper(nom.famille) + '</b>'
                + (nom.variante ? ' <span class="discret">(' + echapper(nom.variante) + ')</span>' : '') + '</p>';
        }
        return '<div class="coach-tete"><span class="coach-titre">Début de la partie</span>'
            + '<span class="puce-eval">' + texteEval(donnees.evals[0]) + '</span></div>'
            + ouverture
            + '<p class="coach-texte discret">Avance avec les flèches (ou glisse sur l\'échiquier), ou clique sur un coup.</p>'
            + boutonsFautes(partie);
    }

    const info = CATEGORIES[coup.categorie];
    let qui = 'Adversaire';
    if (coup.couleur === partie.couleur) {
        qui = 'Toi';
    }

    let meilleur = '';
    const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
    if (bonnes.indexOf(coup.categorie) === -1 && coup.meilleurSan) {
        meilleur = '<div class="coach-meilleur"><span class="fleche-verte"></span>Meilleur coup : <b>' + echapper(coup.meilleurSan) + '</b></div>';
    }

    let temps = '';
    if (coup.temps !== null && coup.temps !== undefined) {
        temps = '<span class="coach-temps">' + ICONES.sablier + formaterDuree(coup.temps) + '</span>';
    }

    return '<div class="coach-tete" style="--c:' + info.couleur + '">'
        + pastille(coup.categorie, 'grand')
        + '<div class="coach-titre-bloc">'
        + '<span class="coach-qui">' + qui + ' · coup ' + Math.ceil(ply / 2) + temps + '</span>'
        + '<span class="coach-titre"><b>' + echapper(coup.san) + '</b> ' + info.phrase + '</span>'
        + '</div>'
        + '<span class="puce-eval">' + texteEval(coup.evalApres) + '</span>'
        + '</div>'
        + '<p class="coach-texte">' + echapper(coup.explication) + '</p>'
        + meilleur
        + boutonsFautes(partie);
}


function boutonsFautes(partie) {
    // Trouver ta faute précédente et suivante
    let precedente = -1;
    let suivante = -1;
    for (let i = 0; i < donnees.coups.length; i++) {
        const c = donnees.coups[i];
        if (c.couleur !== partie.couleur || FAUTES.indexOf(c.categorie) === -1) {
            continue;
        }
        if (i + 1 < ply) {
            precedente = i + 1;
        }
        if (i + 1 > ply && suivante === -1) {
            suivante = i + 1;
        }
    }

    if (precedente === -1 && suivante === -1) {
        return '';
    }

    return '<div class="coach-actions">'
        + '<button class="bouton-petit" data-saut="' + precedente + '"' + (precedente === -1 ? ' disabled' : '') + '>← Ta faute précédente</button>'
        + '<button class="bouton-petit" data-saut="' + suivante + '"' + (suivante === -1 ? ' disabled' : '') + '>Ta faute suivante →</button>'
        + '</div>';
}


function brancherCoach() {
    const sauts = conteneur.querySelectorAll('#coach [data-saut]');
    for (let i = 0; i < sauts.length; i++) {
        sauts[i].addEventListener('click', function () {
            const cible = parseInt(sauts[i].getAttribute('data-saut'));
            if (cible >= 0) {
                allerA(cible);
            }
        });
    }
}


// -------------------------------------------------------------
//  Le panneau de droite
// -------------------------------------------------------------
function dessinerPanneau() {
    const panneau = conteneur.querySelector('#panneau');
    if (!panneau) {
        return;
    }
    const partie = trouverPartie(idPartie);

    let html = '<div class="carte-coach carte-verre" id="coach"></div>';

    if (donnees.analyse) {
        html = html + '<div class="carte-verre bloc-graphe" id="graphe" title="Clique pour aller à ce moment"></div>';
    } else {
        html = html + blocAttente(partie);
    }

    const onglets = [
        { cle: 'resume', nom: 'Résumé' },
        { cle: 'coups', nom: 'Coups' },
        { cle: 'temps', nom: 'Temps' }
    ];
    html = html + '<div class="onglets-partie">';
    for (let i = 0; i < onglets.length; i++) {
        html = html + '<button class="onglet' + (onglets[i].cle === onglet ? ' actif' : '') + '" data-onglet-partie="' + onglets[i].cle + '">' + onglets[i].nom + '</button>';
    }
    html = html + '</div>';

    html = html + '<div class="contenu-onglet carte-verre">';
    if (onglet === 'resume') {
        html = html + ongletResume(partie);
    } else if (onglet === 'coups') {
        html = html + ongletCoups(partie);
    } else {
        html = html + ongletTemps(partie);
    }
    html = html + '</div>';

    panneau.innerHTML = html;

    // Clics
    const boutonsOnglets = panneau.querySelectorAll('[data-onglet-partie]');
    for (let i = 0; i < boutonsOnglets.length; i++) {
        boutonsOnglets[i].addEventListener('click', function () {
            onglet = boutonsOnglets[i].getAttribute('data-onglet-partie');
            dessinerPanneau();
            dessinerPosition();
        });
    }

    const graphe = panneau.querySelector('#graphe');
    if (graphe) {
        graphe.addEventListener('click', function (evenement) {
            const svg = graphe.querySelector('svg');
            const zone = svg.getBoundingClientRect();
            const n = parseInt(svg.getAttribute('data-n'));
            const fraction = (evenement.clientX - zone.left) / zone.width;
            allerA(Math.round(fraction * n));
        });
    }

    const cliquables = panneau.querySelectorAll('[data-ply]');
    for (let i = 0; i < cliquables.length; i++) {
        cliquables[i].addEventListener('click', function () {
            allerA(parseInt(cliquables[i].getAttribute('data-ply')));
        });
    }

    const relancer = panneau.querySelector('[data-relancer]');
    if (relancer) {
        relancer.addEventListener('click', function () {
            ajouterALaFile(idPartie, true);
        });
    }
}


function blocAttente(partie) {
    if (!estAnalysable(partie)) {
        return '<div class="carte-verre bloc-attente"><b>Variante non prise en charge</b><p>Seules les parties d\'échecs classiques peuvent être analysées.</p></div>';
    }

    if (etat.erreursAnalyse[partie.id]) {
        return '<div class="carte-verre bloc-attente"><b>L\'analyse a échoué</b><p>Ça arrive rarement. Tu peux réessayer.</p>'
            + '<button class="bouton-principal" data-relancer>Réessayer</button></div>';
    }

    if (etat.enCours === partie.id) {
        const pourcentage = Math.round(etat.progression * 100);
        return '<div class="carte-verre bloc-attente" data-progression-grande>'
            + '<div class="bloc-attente-tete"><span class="rond-chargement"></span><b>Stockfish analyse ta partie…</b><span class="grande-progression-texte">' + pourcentage + ' %</span></div>'
            + '<div class="grande-barre"><span class="grande-barre-remplie" style="width:' + pourcentage + '%"></span></div>'
            + '<p class="discret">Profondeur ' + etat.reglages.profondeur + ' · ça prend environ 20 à 60 secondes.</p>'
            + '</div>';
    }

    const position = etat.file.indexOf(partie.id);
    let texte = 'Elle va commencer dans un instant.';
    if (position > 0) {
        texte = position + ' partie(s) avant elle.';
    }
    return '<div class="carte-verre bloc-attente"><div class="bloc-attente-tete"><span class="rond-chargement"></span><b>Analyse en attente</b></div><p class="discret">' + texte + '</p></div>';
}


// --- Onglet Résumé ---
function ongletResume(partie) {
    if (!donnees.analyse) {
        return '<p class="discret">Le résumé apparaîtra ici après l\'analyse.</p>';
    }

    const analyse = donnees.analyse;
    const joueurs = moiEtAdversaire(partie);
    let couleurAdversaire = 'b';
    if (partie.couleur === 'b') {
        couleurAdversaire = 'w';
    }

    const pMoi = analyse.precision[partie.couleur];
    const pAdv = analyse.precision[couleurAdversaire];

    let html = '<div class="duo-precision">'
        + '<div class="precision-bloc"><span class="discret">Toi</span><b style="color:' + couleurPrecision(pMoi) + '">' + (pMoi !== null ? pMoi.toFixed(1) : '–') + '</b><span class="nom-court">' + echapper(joueurs.moi.nom) + '</span></div>'
        + '<div class="precision-centre">Précision</div>'
        + '<div class="precision-bloc"><span class="discret">Adversaire</span><b style="color:' + couleurPrecision(pAdv) + '">' + (pAdv !== null ? pAdv.toFixed(1) : '–') + '</b><span class="nom-court">' + echapper(joueurs.adversaire.nom) + '</span></div>'
        + '</div>';

    // Le tableau des catégories
    html = html + '<div class="tableau-categories">';
    for (let i = 0; i < ORDRE_CATEGORIES.length; i++) {
        const cle = ORDRE_CATEGORIES[i];
        const nMoi = analyse.compte[partie.couleur][cle] || 0;
        const nAdv = analyse.compte[couleurAdversaire][cle] || 0;
        const info = CATEGORIES[cle];
        html = html + '<div class="ligne-categorie">'
            + '<span class="nombre" style="color:' + (nMoi ? info.couleur : 'var(--texte-3)') + '">' + nMoi + '</span>'
            + '<span class="nom-categorie">' + pastille(cle, 'petit') + info.nom + '</span>'
            + '<span class="nombre" style="color:' + (nAdv ? info.couleur : 'var(--texte-3)') + '">' + nAdv + '</span>'
            + '</div>';
    }
    html = html + '</div>';

    // Les moments clés
    const cles = ['brillant', 'genial', 'gaffe', 'rate', 'erreur'];
    let moments = '';
    for (let i = 0; i < donnees.coups.length; i++) {
        const c = donnees.coups[i];
        if (cles.indexOf(c.categorie) === -1) {
            continue;
        }
        const qui = c.couleur === partie.couleur ? 'Toi' : 'Adv.';
        moments = moments + '<button class="moment" data-ply="' + (i + 1) + '">'
            + pastille(c.categorie, 'petit')
            + '<span class="moment-coup">' + Math.ceil((i + 1) / 2) + (c.couleur === 'w' ? '.' : '…') + ' ' + echapper(c.san) + '</span>'
            + '<span class="moment-qui">' + qui + '</span>'
            + '<span class="moment-texte">' + echapper(c.explication) + '</span>'
            + '</button>';
    }
    if (moments !== '') {
        html = html + '<h3 class="titre-petit">Moments clés</h3><div class="moments">' + moments + '</div>';
    }

    html = html + '<p class="note-moteur">Stockfish 19 · profondeur ' + analyse.profondeur + ' · analysé dans ton navigateur</p>';
    return html;
}


// --- Onglet Coups ---
function ongletCoups(partie) {
    let html = '<div class="liste-coups">';

    for (let i = 0; i < donnees.coups.length; i = i + 2) {
        html = html + '<div class="rangee-coups"><span class="numero">' + (i / 2 + 1) + '.</span>';
        for (let k = i; k < i + 2; k++) {
            if (k >= donnees.coups.length) {
                html = html + '<span></span>';
                continue;
            }
            const c = donnees.coups[k];
            let icone = '';
            if (donnees.analyse) {
                icone = pastille(c.categorie, 'petit');
            }
            html = html + '<button class="coup-liste' + (ply === k + 1 ? ' actif' : '') + '" data-ply="' + (k + 1) + '">'
                + icone + '<span>' + echapper(c.san) + '</span>'
                + (c.temps !== null && c.temps !== undefined ? '<span class="temps-coup">' + formaterDuree(c.temps) + '</span>' : '')
                + '</button>';
        }
        html = html + '</div>';
    }

    html = html + '</div>';
    return html;
}


// --- Onglet Temps ---
function ongletTemps(partie) {
    const coups = donnees.coups;
    let avecTemps = 0;
    for (let i = 0; i < coups.length; i++) {
        if (coups[i].temps !== null && coups[i].temps !== undefined) {
            avecTemps++;
        }
    }

    if (!donnees.analyse) {
        return '<p class="discret">L\'analyse du temps apparaîtra ici après l\'analyse.</p>';
    }
    if (avecTemps === 0) {
        return '<p class="discret">Pas d\'horloge pour cette partie (ex. parties « Journalier »).</p>';
    }

    const cadence = donnees.analyse.cadence;
    let couleurAdversaire = 'b';
    if (partie.couleur === 'b') {
        couleurAdversaire = 'w';
    }

    // Les chiffres
    let total = { moi: 0, adv: 0 };
    let nombre = { moi: 0, adv: 0 };
    let plusLong = null;
    let rapides = 0;
    let fautesRapides = 0;
    let zeitnot = 0;
    let fautesZeitnot = 0;
    let fautesApresLongue = 0;

    for (let i = 0; i < coups.length; i++) {
        const c = coups[i];
        if (c.temps === null || c.temps === undefined) {
            continue;
        }
        if (c.couleur !== partie.couleur) {
            total.adv = total.adv + c.temps;
            nombre.adv++;
            continue;
        }

        total.moi = total.moi + c.temps;
        nombre.moi++;
        const estFaute = FAUTES.indexOf(c.categorie) !== -1 && c.categorie !== 'imprecision';

        if (plusLong === null || c.temps > coups[plusLong].temps) {
            plusLong = i;
        }
        if (c.temps < 3 && i > 10) {
            rapides++;
            if (estFaute) {
                fautesRapides++;
            }
        }
        if (cadence && c.horloge !== null && c.horloge < cadence.base * 0.1) {
            zeitnot++;
            if (estFaute) {
                fautesZeitnot++;
            }
        }
        if (cadence && c.temps > cadence.base * 0.08 && estFaute) {
            fautesApresLongue++;
        }
    }

    const moyenneMoi = nombre.moi ? total.moi / nombre.moi : 0;
    const moyenneAdv = nombre.adv ? total.adv / nombre.adv : 0;
    const horlogeFinale = horlogeFin(partie.couleur);

    let html = '<div class="graphe-temps-bloc">' + grapheTemps(coups, partie.couleur) + '</div>';

    html = html + '<div class="stats-temps">'
        + '<div><span class="discret">Ton temps moyen</span><b>' + formaterDuree(moyenneMoi) + '</b><span class="discret">adv. ' + formaterDuree(moyenneAdv) + '</span></div>'
        + '<div><span class="discret">Plus longue réflexion</span><b>' + (plusLong !== null ? formaterDuree(coups[plusLong].temps) : '–') + '</b>'
        + (plusLong !== null ? '<button class="lien-coup" data-ply="' + (plusLong + 1) + '">' + Math.ceil((plusLong + 1) / 2) + '. ' + echapper(coups[plusLong].san) + ' ' + pastille(coups[plusLong].categorie, 'petit') + '</button>' : '')
        + '</div>'
        + '<div><span class="discret">Temps restant à la fin</span><b>' + (horlogeFinale !== null ? formaterHorloge(horlogeFinale) : '–') + '</b></div>'
        + '</div>';

    // Les conseils
    const conseils = [];
    if (fautesRapides >= 1) {
        conseils.push('<b>' + fautesRapides + ' faute(s)</b> jouée(s) en moins de 3 secondes. Dans les positions tendues, prends 5 secondes pour vérifier ce que l\'adversaire menace.');
    }
    if (zeitnot >= 3) {
        conseils.push('Tu as joué <b>' + zeitnot + ' coups</b> avec moins de 10 % de ton temps' + (fautesZeitnot ? ', dont <b>' + fautesZeitnot + ' faute(s)</b>' : '') + '. Joue un peu plus vite dans l\'ouverture pour garder du temps pour la fin.');
    }
    if (fautesApresLongue >= 1) {
        conseils.push('<b>' + fautesApresLongue + ' faute(s)</b> après une longue réflexion : quand tu réfléchis longtemps, compare 2 ou 3 coups candidats au lieu d\'un seul.');
    }
    if (partie.resultat === 'defaite' && cadence && horlogeFinale !== null && horlogeFinale > cadence.base * 0.4) {
        conseils.push('Tu as perdu en gardant <b>' + formaterHorloge(horlogeFinale) + '</b> à l\'horloge. Tu pouvais te permettre de réfléchir plus.');
    }
    if (conseils.length === 0) {
        conseils.push('Bonne gestion du temps dans cette partie 👌');
    }

    html = html + '<h3 class="titre-petit">Conseils</h3><ul class="conseils">';
    for (let i = 0; i < conseils.length; i++) {
        html = html + '<li>' + conseils[i] + '</li>';
    }
    html = html + '</ul>';

    return html;
}


function horlogeFin(couleur) {
    for (let i = donnees.coups.length - 1; i >= 0; i--) {
        const c = donnees.coups[i];
        if (c.couleur === couleur && c.horloge !== null && c.horloge !== undefined) {
            return c.horloge;
        }
    }
    return null;
}
