// =============================================================
//  vues/partie.js
//  La page "bilan" d'une partie :
//    - l'échiquier avec la barre d'évaluation
//    - la carte qui explique le coup affiché
//    - la courbe d'évaluation
//    - 3 onglets : Résumé, Coups, Temps
//    - les pièces qu'on peut bouger soi-même (variante),
//      avec le coup classé en direct par Stockfish
// =============================================================

import { Chess } from '../../vendor/chess.js';
import { etat, trouverPartie, moiEtAdversaire, estAnalysable, NOMS_CADENCES, echapper } from '../etat.js';
import { estAnalysee, ajouterALaFile } from '../file-analyse.js';
import { lirePgn, lireCadence } from '../pgn.js';
import { dessinerEchiquier, caseSousLePoint, imagePiece } from '../echiquier.js';
import { analyserCoupEssaye } from '../explorateur.js';
import { CATEGORIES, ORDRE_CATEGORIES, FAUTES, pastille, iconeCategorie } from '../categories.js';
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

// La variante : les coups que TU essaies sur l'échiquier
//   base   : le coup de la partie d'où tu es parti
//   coups  : les coups essayés (chacun est classé par Stockfish)
//   index  : combien de ces coups sont affichés
let variante = null;

let selection = null;        // la case de la pièce choisie (ex. "e2")
let glisse = null;           // la pièce qu'on est en train de glisser


export function afficher(nouveauConteneur, id, plyDemande) {
    quitter();
    conteneur = nouveauConteneur;

    if (id !== idPartie) {
        idPartie = id;
        ply = 0;
        onglet = 'resume';
        donnees = null;
        variante = null;
        selection = null;
    }

    // Lien direct vers un coup précis : #/partie/ID/12
    if (plyDemande !== undefined && plyDemande !== null && !isNaN(parseInt(plyDemande))) {
        ply = parseInt(plyDemande);
        variante = null;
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
            reculer();
            evenement.preventDefault();
        }
        if (evenement.key === 'ArrowRight') {
            avancer();
            evenement.preventDefault();
        }
        if (evenement.key === 'Escape' && variante) {
            retourALaPartie();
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
    arreterGlisse();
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
        dessinerPosition();
    }

    // Nouvelles pièces ou nouvel échiquier choisis dans les réglages
    if (type === 'apparence' && donnees) {
        dessinerPosition();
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
        coups.push({ san: m.san, de: m.from, a: m.to, couleur: m.color, prise: m.captured || null, horloge: lecture.coups[i].horloge, temps: null });
        positions.push(jeu.fen());
    }

    return { positions: positions, coups: coups, evals: null, analyse: null };
}


// Aller à un coup de la PARTIE (ça quitte la variante s'il y en a une)
function allerA(nouveauPly) {
    if (!donnees) {
        return;
    }
    nouveauPly = Math.max(0, Math.min(donnees.positions.length - 1, nouveauPly));
    if (nouveauPly === ply && variante === null) {
        return;
    }

    // Un seul coup en avant : on fait glisser la pièce
    let animer = null;
    if (variante === null && nouveauPly === ply + 1) {
        const coup = donnees.coups[ply];
        animer = { de: coup.de, a: coup.a };
    }

    variante = null;
    selection = null;
    ply = nouveauPly;
    dessinerPosition(animer);
}


function avancer() {
    if (variante) {
        if (variante.index < variante.coups.length) {
            const coup = variante.coups[variante.index];
            variante.index++;
            selection = null;
            dessinerPosition({ de: coup.de, a: coup.a });
        }
        return;
    }
    allerA(ply + 1);
}


function reculer() {
    if (variante) {
        variante.index--;
        selection = null;
        if (variante.index <= 0) {
            variante = null;
        }
        dessinerPosition();
        return;
    }
    allerA(ply - 1);
}


function retourALaPartie() {
    variante = null;
    selection = null;
    dessinerPosition();
}


// La position affichée (FEN), dans la partie ou dans la variante
function fenAffichee() {
    if (variante && variante.index > 0) {
        return variante.coups[variante.index - 1].fenApres;
    }
    return donnees.positions[ply];
}


// -------------------------------------------------------------
//  Bouger les pièces soi-même (glisser ou cliquer)
// -------------------------------------------------------------

// Les cases où la pièce choisie peut aller
function ciblesDe(nomCase) {
    const jeu = new Chess(fenAffichee());
    const coups = jeu.moves({ square: nomCase, verbose: true });
    const cibles = [];
    const dejaVues = {};

    for (let i = 0; i < coups.length; i++) {
        if (dejaVues[coups[i].to]) {
            continue;              // promotion : 4 coups vers la même case
        }
        dejaVues[coups[i].to] = true;
        cibles.push({ nomCase: coups[i].to, prise: coups[i].captured !== undefined || coups[i].flags.indexOf('e') !== -1 });
    }

    return cibles;
}


function estUneCible(de, a) {
    const cibles = ciblesDe(de);
    for (let i = 0; i < cibles.length; i++) {
        if (cibles[i].nomCase === a) {
            return true;
        }
    }
    return false;
}


function surAppui(evenement) {
    if (evenement.button !== undefined && evenement.button !== 0) {
        return;
    }

    const plateau = conteneur.querySelector('#plateau');
    const nomCase = caseSousLePoint(plateau, evenement.clientX, evenement.clientY, orientation);
    if (!nomCase || !donnees) {
        return;
    }
    evenement.preventDefault();

    // 1) Une pièce est déjà choisie et on touche une case possible : on joue
    if (selection && nomCase !== selection && estUneCible(selection, nomCase)) {
        tenterCoup(selection, nomCase, false);
        return;
    }

    // 2) On touche une de ses pièces : on la prend
    const jeu = new Chess(fenAffichee());
    const piece = jeu.get(nomCase);

    if (piece && piece.color === jeu.turn()) {
        const dejaChoisie = (selection === nomCase);
        selection = nomCase;
        commencerGlisse(evenement, piece, nomCase, dejaChoisie);
        return;
    }

    // 3) Ailleurs : on enlève la sélection
    if (selection) {
        selection = null;
        redessinerPlateau();
    }
}


function commencerGlisse(evenement, piece, nomCase, dejaChoisie) {
    const plateau = conteneur.querySelector('#plateau');
    const taille = plateau.getBoundingClientRect().width / 8;

    // Une copie de la pièce qui suit le doigt / la souris
    const fantome = document.createElement('img');
    fantome.className = 'piece-glissee';
    fantome.src = imagePiece(piece.color + piece.type.toUpperCase());
    fantome.style.width = taille + 'px';
    fantome.style.height = taille + 'px';
    fantome.style.left = (evenement.clientX - taille / 2) + 'px';
    fantome.style.top = (evenement.clientY - taille / 2) + 'px';
    document.body.appendChild(fantome);

    glisse = {
        de: nomCase,
        fantome: fantome,
        taille: taille,
        dejaChoisie: dejaChoisie,
        bouge: false,
        departX: evenement.clientX,
        departY: evenement.clientY
    };

    window.addEventListener('pointermove', surDeplacement);
    window.addEventListener('pointerup', surRelache);
    window.addEventListener('pointercancel', arreterGlisse);

    redessinerPlateau(true);
}


function surDeplacement(evenement) {
    if (!glisse) {
        return;
    }
    const distance = Math.abs(evenement.clientX - glisse.departX) + Math.abs(evenement.clientY - glisse.departY);
    if (distance > 4) {
        glisse.bouge = true;
    }
    glisse.fantome.style.left = (evenement.clientX - glisse.taille / 2) + 'px';
    glisse.fantome.style.top = (evenement.clientY - glisse.taille / 2) + 'px';
}


function surRelache(evenement) {
    if (!glisse) {
        return;
    }
    const plateau = conteneur.querySelector('#plateau');
    const de = glisse.de;
    const aBouge = glisse.bouge;
    const dejaChoisie = glisse.dejaChoisie;
    arreterGlisse();

    const nomCase = caseSousLePoint(plateau, evenement.clientX, evenement.clientY, orientation);

    // Lâchée sur une case possible : on joue le coup
    if (nomCase && nomCase !== de && estUneCible(de, nomCase)) {
        tenterCoup(de, nomCase, true);
        return;
    }

    // Simple clic sur la pièce : elle reste choisie (on clique ensuite la case)
    // Re-clic sur une pièce déjà choisie : on l'enlève
    if (nomCase === de && !aBouge) {
        if (dejaChoisie) {
            selection = null;
        }
        redessinerPlateau();
        return;
    }

    // Lâchée ailleurs : la pièce revient
    selection = null;
    redessinerPlateau();
}


function arreterGlisse() {
    window.removeEventListener('pointermove', surDeplacement);
    window.removeEventListener('pointerup', surRelache);
    window.removeEventListener('pointercancel', arreterGlisse);
    if (glisse && glisse.fantome.parentNode) {
        glisse.fantome.parentNode.removeChild(glisse.fantome);
    }
    glisse = null;
}


// Vérifie la promotion (pion qui arrive au bout) avant de jouer
function tenterCoup(de, a, parGlisse) {
    const jeu = new Chess(fenAffichee());
    const piece = jeu.get(de);

    if (piece && piece.type === 'p' && (a[1] === '8' || a[1] === '1')) {
        choisirPromotion(de, a, parGlisse, piece.color);
        return;
    }
    jouerCoup(de, a, null, parGlisse);
}


function choisirPromotion(de, a, parGlisse, couleur) {
    const zone = conteneur.querySelector('#choix-promotion');
    const pieces = ['q', 'r', 'b', 'n'];
    const noms = { q: 'Dame', r: 'Tour', b: 'Fou', n: 'Cavalier' };
    let html = '<div class="promotion-boite"><span>Promotion</span><div class="promotion-choix">';

    for (let i = 0; i < pieces.length; i++) {
        html = html + '<button data-promotion="' + pieces[i] + '" title="' + noms[pieces[i]] + '">'
            + '<img src="' + imagePiece(couleur + pieces[i].toUpperCase()) + '" alt="' + noms[pieces[i]] + '"></button>';
    }
    html = html + '</div></div>';

    zone.innerHTML = html;
    zone.classList.add('visible');

    const boutons = zone.querySelectorAll('[data-promotion]');
    for (let i = 0; i < boutons.length; i++) {
        boutons[i].addEventListener('click', function (evenement) {
            evenement.stopPropagation();
            zone.classList.remove('visible');
            jouerCoup(de, a, boutons[i].getAttribute('data-promotion'), parGlisse);
        });
    }

    zone.onclick = function () {
        zone.classList.remove('visible');
        selection = null;
        redessinerPlateau();
    };
}


function jouerCoup(de, a, promotion, parGlisse) {
    const fenAvant = fenAffichee();
    const jeu = new Chess(fenAvant);
    const nbLegaux = jeu.moves().length;

    const demande = { from: de, to: a };
    if (promotion) {
        demande.promotion = promotion;
    }

    let m;
    try {
        m = jeu.move(demande);
    } catch (erreur) {
        selection = null;
        redessinerPlateau();
        return;
    }

    const fenApres = jeu.fen();
    selection = null;

    // Glissée à la main : pas besoin d'animer. Cliquée : on anime.
    let animer = { de: de, a: a };
    if (parGlisse) {
        animer = null;
    }

    // Si c'est le coup de la partie, on avance simplement dans la partie
    if (variante === null && ply < donnees.positions.length - 1 && donnees.positions[ply + 1] === fenApres) {
        ply++;
        dessinerPosition(animer);
        return;
    }

    // Si c'est le coup suivant de la variante, on avance dans la variante
    if (variante && variante.index < variante.coups.length && variante.coups[variante.index].fenApres === fenApres) {
        variante.index++;
        dessinerPosition(animer);
        return;
    }

    let uci = m.from + m.to;
    if (m.promotion) {
        uci = uci + m.promotion;
    }

    const coup = {
        san: m.san,
        uci: uci,
        de: m.from,
        a: m.to,
        couleur: m.color,
        prise: m.captured || null,
        nbLegaux: nbLegaux,
        fenAvant: fenAvant,
        fenApres: fenApres,
        enCours: true
    };

    // Nouveau coup : il remplace la suite de la variante
    if (variante === null) {
        variante = { base: ply, coups: [], index: 0 };
    }
    variante.coups = variante.coups.slice(0, variante.index);
    variante.coups.push(coup);
    variante.index++;

    dessinerPosition(animer);

    // Stockfish classe le coup (une ou deux secondes)
    const varianteDuCoup = variante;
    analyserCoupEssaye(coup, coupPrecedent(coup),
        function () {
            return variante === varianteDuCoup && variante.coups.indexOf(coup) !== -1;
        },
        function () {
            if (variante === varianteDuCoup) {
                dessinerPosition();
            }
        });
}


// Le coup juste avant (dans la variante, ou dans la partie)
function coupPrecedent(coup) {
    const index = variante.coups.indexOf(coup);
    if (index > 0) {
        return variante.coups[index - 1];
    }
    if (variante.base > 0) {
        return donnees.coups[variante.base - 1];
    }
    return null;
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
        + '<div class="plateau-cadre"><div class="plateau" id="plateau"></div><div class="choix-promotion" id="choix-promotion"></div></div>'
        + '</div>'
        + '<div class="joueur" id="joueur-bas"></div>'
        + barreDeControles('controles controles-plateau')
        + '</div>'

        + '<div class="colonne-panneau" id="panneau"></div>'
        + '</div>'
        + '</div>';

    brancherControles(conteneur.querySelector('.colonne-plateau'));

    // Bouger les pièces avec la souris ou le doigt
    const plateau = conteneur.querySelector('#plateau');
    plateau.addEventListener('pointerdown', surAppui);

    dessinerPanneau();
    dessinerPosition();
}


// Les boutons pour avancer / reculer coup par coup.
// Ils sont à 2 endroits : à droite (ordinateur) et sous l'échiquier (téléphone).
function barreDeControles(classe) {
    return '<div class="' + classe + '">'
        + '<button class="bouton-rond" data-aller="debut" title="Début">' + ICONES.debut + '</button>'
        + '<button class="bouton-rond bouton-rond-grand" data-aller="precedent" title="Coup précédent (←)">' + ICONES.precedent + '</button>'
        + '<button class="bouton-rond bouton-rond-grand" data-aller="suivant" title="Coup suivant (→)">' + ICONES.suivant + '</button>'
        + '<button class="bouton-rond" data-aller="fin" title="Fin">' + ICONES.fin + '</button>'
        + '<button class="bouton-rond" data-aller="tourner" title="Tourner l\'échiquier">' + ICONES.tourner + '</button>'
        + '</div>';
}


function brancherControles(zone) {
    if (!zone) {
        return;
    }
    const boutons = zone.querySelectorAll('[data-aller]');
    for (let i = 0; i < boutons.length; i++) {
        boutons[i].addEventListener('click', function () {
            const action = boutons[i].getAttribute('data-aller');
            if (action === 'debut') {
                allerA(0);
            } else if (action === 'precedent') {
                reculer();
            } else if (action === 'suivant') {
                avancer();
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
}


// Le coup qui mène à la position affichée (null au départ)
function coupAffiche() {
    if (variante && variante.index > 0) {
        return variante.coups[variante.index - 1];
    }
    if (ply === 0) {
        return null;
    }
    return donnees.coups[ply - 1];
}


// L'évaluation à montrer dans la barre (null si on ne la connaît pas encore)
function evalAffichee() {
    if (variante && variante.index > 0) {
        // Le dernier coup de la variante déjà classé par Stockfish
        for (let i = variante.index - 1; i >= 0; i--) {
            if (variante.coups[i].evalApres) {
                return variante.coups[i].evalApres;
            }
        }
        if (donnees.evals) {
            return donnees.evals[variante.base];
        }
        return null;
    }
    if (donnees.evals) {
        return donnees.evals[ply];
    }
    return null;
}


// Les options de l'échiquier pour la position affichée
function optionsPlateau() {
    const coup = coupAffiche();
    const options = { fen: fenAffichee(), orientation: orientation };

    if (coup) {
        options.de = coup.de;
        options.a = coup.a;
        if (coup.categorie && !coup.enCours) {
            options.categorie = coup.categorie;
            const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
            if (bonnes.indexOf(coup.categorie) === -1 && coup.meilleurUci) {
                options.fleche = { de: coup.meilleurUci.slice(0, 2), a: coup.meilleurUci.slice(2, 4) };
            }
        }
    }

    if (selection) {
        options.selection = selection;
        options.cibles = ciblesDe(selection);
        options.fleche = null;
    }

    return options;
}


// Redessine seulement l'échiquier (ex. quand on choisit une pièce)
function redessinerPlateau(enTrainDeGlisser) {
    const options = optionsPlateau();
    options.enTrainDeGlisser = enTrainDeGlisser === true;
    dessinerEchiquier(conteneur.querySelector('#plateau'), options);
}


// Met à jour tout ce qui dépend du coup affiché
function dessinerPosition(animer) {
    const partie = trouverPartie(idPartie);
    if (!partie || !donnees || !conteneur.querySelector('#plateau')) {
        return;
    }

    // L'échiquier
    const options = optionsPlateau();
    options.animer = animer || null;
    dessinerEchiquier(conteneur.querySelector('#plateau'), options);

    // La barre d'évaluation
    const barre = conteneur.querySelector('#barre-eval');
    const ev = evalAffichee();
    if (ev) {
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
    const aLeTrait = fenAffichee().split(' ')[1] === couleur;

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
    if (variante && variante.index > 0) {
        return contenuCoachVariante(partie);
    }

    const coup = coupAffiche();

    if (!donnees.analyse) {
        if (!coup) {
            return '<div class="coach-tete"><span class="coach-titre">Position de départ</span></div>'
                + '<p class="coach-texte">Tu peux déjà rejouer la partie pendant que Stockfish l\'analyse.</p>'
                + '<p class="coach-astuce">' + ICONES.main + 'Bouge les pièces toi-même pour essayer d\'autres coups.</p>';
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
            + '<p class="coach-texte discret">Avance avec les flèches, ou clique sur un coup.</p>'
            + '<p class="coach-astuce">' + ICONES.main + 'Bouge les pièces toi-même pour essayer d\'autres coups : Stockfish te dit si c\'est bon.</p>'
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
        meilleur = boiteMeilleurCoup(coup);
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


// La carte quand tu essaies tes propres coups
function contenuCoachVariante(partie) {
    const coup = coupAffiche();

    // Les coups de la variante, en petites étiquettes cliquables
    let etiquettes = '';
    for (let i = 0; i < variante.coups.length; i++) {
        const c = variante.coups[i];
        const plyDuCoup = variante.base + i + 1;
        let numero = '';
        if (c.couleur === 'w') {
            numero = Math.ceil(plyDuCoup / 2) + '. ';
        } else if (i === 0) {
            numero = Math.ceil(plyDuCoup / 2) + '… ';
        }
        let icone = '';
        if (c.enCours) {
            icone = '<span class="rond-chargement mini"></span>';
        } else if (c.categorie) {
            icone = iconeCategorie(c.categorie, 16);
        }
        etiquettes = etiquettes + '<button class="etiquette-variante' + (i === variante.index - 1 ? ' actif' : '') + '" data-index-variante="' + (i + 1) + '">'
            + icone + '<span>' + numero + echapper(c.san) + '</span></button>';
    }

    const bandeau = '<div class="bandeau-variante">'
        + '<div class="bandeau-variante-tete"><span class="badge-variante">Tes essais</span>'
        + '<button class="bouton-petit" data-retour-partie>↩ Retour à la partie</button></div>'
        + '<div class="etiquettes-variante">' + etiquettes + '</div>'
        + '</div>';

    if (coup.enCours) {
        return bandeau
            + '<div class="coach-tete"><span class="rond-chargement"></span>'
            + '<div class="coach-titre-bloc"><span class="coach-qui">Ton essai</span>'
            + '<span class="coach-titre"><b>' + echapper(coup.san) + '</b> <span class="discret">· Stockfish regarde ton coup…</span></span></div></div>';
    }

    if (coup.echec || !coup.categorie) {
        return bandeau
            + '<div class="coach-tete"><span class="coach-titre"><b>' + echapper(coup.san) + '</b></span></div>'
            + '<p class="coach-texte">Impossible d\'analyser ce coup pour le moment.</p>';
    }

    const info = CATEGORIES[coup.categorie];
    let meilleur = '';
    const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
    if (bonnes.indexOf(coup.categorie) === -1 && coup.meilleurSan) {
        meilleur = boiteMeilleurCoup(coup);
    }

    let qui = 'Ton essai · pour l\'adversaire';
    if (coup.couleur === partie.couleur) {
        qui = 'Ton essai · pour toi';
    }

    return bandeau
        + '<div class="coach-tete" style="--c:' + info.couleur + '">'
        + pastille(coup.categorie, 'grand')
        + '<div class="coach-titre-bloc">'
        + '<span class="coach-qui">' + qui + '</span>'
        + '<span class="coach-titre"><b>' + echapper(coup.san) + '</b> ' + info.phrase + '</span>'
        + '</div>'
        + '<span class="puce-eval">' + texteEval(coup.evalApres) + '</span>'
        + '</div>'
        + '<p class="coach-texte">' + echapper(coup.explication) + '</p>'
        + meilleur;
}


// La boîte verte : le meilleur coup + pourquoi + la suite prévue
function boiteMeilleurCoup(coup) {
    let html = '<div class="coach-meilleur">'
        + '<div class="coach-meilleur-tete"><span class="fleche-verte"></span>Meilleur coup : <b>' + echapper(coup.meilleurSan) + '</b></div>';
    if (coup.pourquoiMeilleur) {
        html = html + '<p class="coach-pourquoi">' + echapper(coup.pourquoiMeilleur) + '</p>';
    }
    if (coup.suiteMeilleure) {
        html = html + '<p class="coach-suite">Suite : ' + echapper(coup.suiteMeilleure) + '</p>';
    }
    return html + '</div>';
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
        + '<button class="lien-faute" data-saut="' + precedente + '"' + (precedente === -1 ? ' disabled' : '') + '>← Ta faute précédente</button>'
        + '<button class="lien-faute" data-saut="' + suivante + '"' + (suivante === -1 ? ' disabled' : '') + '>Ta faute suivante →</button>'
        + '</div>';
}


function brancherCoach() {
    const retour = conteneur.querySelector('#coach [data-retour-partie]');
    if (retour) {
        retour.addEventListener('click', retourALaPartie);
    }

    const etiquettes = conteneur.querySelectorAll('#coach [data-index-variante]');
    for (let i = 0; i < etiquettes.length; i++) {
        etiquettes[i].addEventListener('click', function () {
            variante.index = parseInt(etiquettes[i].getAttribute('data-index-variante'));
            selection = null;
            dessinerPosition();
        });
    }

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

    // Les boutons sont EN HAUT : comme ça ils ne bougent jamais,
    // peu importe la longueur du texte de la carte en dessous.
    let html = barreDeControles('controles controles-panneau')
        + '<div class="carte-coach carte-verre" id="coach"></div>';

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
    brancherControles(panneau);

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

    // La précision de chess.com, si tu as fait le bilan là-bas aussi
    let chessComMoi = '';
    let chessComAdv = '';
    if (partie.precisionChessCom) {
        chessComMoi = '<span class="precision-chesscom">chess.com : ' + partie.precisionChessCom[partie.couleur].toFixed(1) + '</span>';
        chessComAdv = '<span class="precision-chesscom">chess.com : ' + partie.precisionChessCom[couleurAdversaire].toFixed(1) + '</span>';
    }

    let html = '<div class="duo-precision">'
        + '<div class="precision-bloc"><span class="discret">Toi</span><b style="color:' + couleurPrecision(pMoi) + '">' + (pMoi !== null ? pMoi.toFixed(1) : '–') + '</b><span class="nom-court">' + echapper(joueurs.moi.nom) + '</span>' + chessComMoi + '</div>'
        + '<div class="precision-centre">Précision</div>'
        + '<div class="precision-bloc"><span class="discret">Adversaire</span><b style="color:' + couleurPrecision(pAdv) + '">' + (pAdv !== null ? pAdv.toFixed(1) : '–') + '</b><span class="nom-court">' + echapper(joueurs.adversaire.nom) + '</span>' + chessComAdv + '</div>'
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
