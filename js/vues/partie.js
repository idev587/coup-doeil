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

import { htmlCaptures } from '../capturees.js';
import { Chess } from '../../vendor/chess.js';
import { etat, trouverPartie, moiEtAdversaire, estAnalysable, NOMS_CADENCES, echapper } from '../etat.js';
import { estAnalysee, ajouterALaFile } from '../file-analyse.js';
import { lirePgn, lireCadence } from '../pgn.js';
import { dessinerEchiquier, caseSousLePoint, imagePiece } from '../echiquier.js';
import { analyserCoupEssaye } from '../explorateur.js';
import { hibou, humeurDuCoup } from '../hibou.js';
import { jouerSon, sonDuCoup, sonActif, basculerSon } from '../sons.js';
import { CATEGORIES, ORDRE_CATEGORIES, FAUTES, pastille, iconeCategorie } from '../categories.js';
import { chancesBlancs, texteEval, phrasesDuCoup } from '../analyse.js';
import { voixDisponible, voixActive, basculerVoix, parlerBientot, taire, oublierDernier } from '../voix.js';
import { grapheEval, grapheTemps, formaterDuree, formaterHorloge } from '../graphiques.js';
import { ICONES, iconeCadence } from '../icones.js';
import { decouperOuverture } from '../ouvertures-fr.js';
import { couleurPrecision, formaterDate } from './accueil.js';


let conteneur = null;
let idPartie = null;
let ply = 0;                 // 0 = position de départ, 1 = après le 1er coup...
let onglet = 'bilan';
let orientation = 'w';
let donnees = null;          // { positions, coups, evals?, analyse? }
let ecouteClavier = null;

// La variante : les coups que TU essaies sur l'échiquier
//   base   : le coup de la partie d'où tu es parti
//   coups  : les coups essayés (chacun est classé par Stockfish)
//   index  : combien de ces coups sont affichés
let variante = null;

let selection = null;        // la case de la pièce choisie (ex. "e2")
let coupDuMoteur = false;    // vrai pendant qu'on joue le coup de la flèche jaune
let glisse = null;           // la pièce qu'on est en train de glisser
let aDire = null;            // ce que le coach va dire à voix haute { texte, cle }


export function afficher(nouveauConteneur, id, plyDemande) {
    quitter();
    conteneur = nouveauConteneur;

    if (id !== idPartie) {
        idPartie = id;
        ply = 0;
        onglet = 'bilan';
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
        // Espace : jouer le prochain meilleur coup (la flèche jaune)
        if (evenement.key === ' ' && variante && evenement.target.tagName !== 'BUTTON') {
            const coup = coupAffiche();
            if (coup && !coup.enCours && coup.prochain) {
                evenement.preventDefault();
                faireAction('jouer-prochain');
            }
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
    taire();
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
        dessinerCorps();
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

    // Un seul coup en avant : on fait glisser la pièce (avec le son)
    let animer = null;
    if (variante === null && nouveauPly === ply + 1) {
        animer = animationDuCoup(donnees.coups[ply]);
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
            dessinerPosition(animationDuCoup(coup));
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
    jouerSon(sonDuCoup(m.san));

    // Glissée à la main : pas besoin d'animer. Cliquée : on anime.
    let animer = { de: de, a: a };
    if (parGlisse) {
        animer = null;
    }

    // « Réessayer » : rejouer le même coup que dans la partie ne compte pas
    if (variante && variante.reessai && variante.index === 0 && donnees.positions[variante.base + 1] === fenApres) {
        variante.reessai.message = 'C\'est le coup que tu avais joué (<b>' + echapper(m.san) + '</b>) ! Essaie autre chose.';
        jouerSon('erreur');
        dessinerPosition();
        return;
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
        enCours: true,
        parMoteur: coupDuMoteur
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
            if (variante !== varianteDuCoup) {
                return;
            }
            // Petit son de réussite (ou pas) quand on réessaie
            if (variante.reessai && variante.coups[0] === coup) {
                if (BONNES.indexOf(coup.categorie) !== -1) {
                    jouerSon('succes');
                } else {
                    jouerSon('erreur');
                }
            } else if (coup.categorie === 'brillant') {
                jouerSon('brillant');
            }
            if (coupAffiche() === coup) {
                dessinerCorps();
                dessinerCoachMini();
                redessinerPlateau();
                mettreAJourBarreEval();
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
        + '<button class="coach-mini" id="coach-mini"></button>'
        + '<div class="joueur" id="joueur-haut"></div>'
        + '<div class="zone-plateau">'
        + '<div class="barre-eval" id="barre-eval"><div class="barre-eval-blanc"></div><span class="barre-eval-texte"></span></div>'
        + '<div class="plateau-cadre"><div class="plateau" id="plateau"></div><div class="choix-promotion" id="choix-promotion"></div></div>'
        + '</div>'
        + '<div class="joueur" id="joueur-bas"></div>'
        + barreDeControles('controles controles-plateau')
        + '</div>'

        + '<div class="colonne-panneau panneau-bilan" id="panneau"></div>'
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

    // Mode variante : la flèche jaune montre le prochain meilleur coup
    if (variante && variante.index > 0 && coup && !coup.enCours && coup.prochain) {
        options.flecheProchain = { de: coup.prochain.de, a: coup.prochain.a };
    }

    if (selection) {
        options.selection = selection;
        options.cibles = ciblesDe(selection);
        options.fleche = null;
        options.flecheProchain = null;
    }

    return options;
}


// Redessine seulement l'échiquier (ex. quand on choisit une pièce)
function redessinerPlateau(enTrainDeGlisser) {
    const options = optionsPlateau();
    options.enTrainDeGlisser = enTrainDeGlisser === true;
    dessinerEchiquier(conteneur.querySelector('#plateau'), options);
}


// La barre d'évaluation à gauche de l'échiquier
function mettreAJourBarreEval() {
    const barre = conteneur.querySelector('#barre-eval');
    if (!barre) {
        return;
    }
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

    mettreAJourBarreEval();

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

    // Le panneau de droite (le hibou, le graphique, la liste...)
    dessinerCorps();
    dessinerCoachMini();
}


// Téléphone : une petite bulle au-dessus de l'échiquier (le détail est plus bas)
function dessinerCoachMini() {
    const mini = conteneur.querySelector('#coach-mini');
    if (!mini) {
        return;
    }
    const coup = coupAffiche();
    let contenu = '';

    if (variante && variante.reessai && variante.index === 0) {
        contenu = '<span>À toi : trouve un meilleur coup</span>';
    } else if (coup && coup.enCours) {
        contenu = '<span class="rond-chargement mini"></span><span><b>' + echapper(coup.san) + '</b> · je regarde…</span>';
    } else if (coup && coup.categorie && CATEGORIES[coup.categorie]) {
        const info = CATEGORIES[coup.categorie];
        contenu = iconeCategorie(coup.categorie, 22) + '<span style="color:' + info.couleur + '"><b>' + sanAvecFigurine(coup.san) + '</b> ' + info.phrase + '</span>';
        // En variante : le prochain meilleur coup (la flèche jaune)
        if (variante && coup.prochain) {
            contenu = contenu + '<span class="puce-prochain" data-jouer-prochain>' + ICONES.suivant + 'Jouer ' + echapper(coup.prochain.san) + '</span>';
        }
    } else if (enModeResume() && donnees.analyse) {
        contenu = '<span>Ton bilan est prêt : appuie sur <b>Commencer le bilan</b></span>';
    } else if (coup) {
        contenu = '<span><b>' + echapper(coup.san) + '</b></span>';
    } else {
        contenu = '<span>Début de la partie</span>';
    }

    mini.innerHTML = '<span class="coach-mini-hibou">' + hibou(coup && coup.categorie ? humeurDuCoup(coup.categorie) : 'content') + '</span>'
        + contenu + '<span class="coach-mini-fleche">▾</span>';
    mini.onclick = function (evenement) {
        // La puce jaune : on joue le prochain meilleur coup, sans bouger l'écran
        if (evenement.target.closest('[data-jouer-prochain]')) {
            const c = coupAffiche();
            if (c && c.prochain) {
                coupDuMoteur = true;
                jouerCoupUci(c.prochain.uci);
                coupDuMoteur = false;
            }
            return;
        }
        const panneau = conteneur.querySelector('#panneau');
        if (panneau) {
            panneau.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };
}


// Le son + l'animation quand un coup avance d'un cran
function animationDuCoup(coup) {
    jouerSon(sonDuCoup(coup.san));
    if (coup.categorie === 'brillant' && !coup.enCours) {
        jouerSon('brillant');
    }

    const animer = { de: coup.de, a: coup.a };
    if (coup.prise) {
        let couleurPrise = 'w';
        if (coup.couleur === 'w') {
            couleurPrise = 'b';
        }
        animer.prise = couleurPrise + coup.prise.toUpperCase();
    }
    if (coup.categorie === 'brillant' || coup.categorie === 'genial') {
        animer.eclat = coup.categorie;
    }
    return animer;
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

    // Petit avatar : la première lettre du pseudo, sur la couleur de ses pièces
    const initiale = (joueur.nom || '?').charAt(0).toUpperCase();
    let classeAvatar = 'avatar-joueur avatar-' + couleur;
    if (aLeTrait) {
        classeAvatar = classeAvatar + ' a-le-trait';
    }

    return '<span class="' + classeAvatar + '">' + echapper(initiale) + '</span>'
        + '<b>' + echapper(joueur.nom) + '</b>'
        + '<span class="elo">' + echapper(joueur.elo) + '</span>'
        + (estMoi ? '<span class="etiquette-toi">toi</span>' : '')
        + precision
        + htmlCaptures(fenAffichee(), couleur)
        + (horloge !== null ? '<span class="' + classeHorloge + '">' + formaterHorloge(horloge) + '</span>' : '');
}


// -------------------------------------------------------------
//  Le panneau de droite
//
//   ┌ entête : « Bilan de la partie » + bouton du son
//   ├ onglets : Bilan · Coups · Temps
//   ├ corps (défile) : le hibou coach, le graphique, la liste...
//   └ pied (ne bouge JAMAIS) : boutons ◀ ▶ + gros bouton
// -------------------------------------------------------------

const BONNES = ['meilleur', 'brillant', 'genial', 'theorie', 'force', 'excellent'];


// Au début de la partie (et pas dans une variante) : on montre le résumé
function enModeResume() {
    return ply === 0 && variante === null;
}


function dessinerPanneau() {
    const panneau = conteneur.querySelector('#panneau');
    if (!panneau) {
        return;
    }

    const onglets = [
        { cle: 'bilan', nom: 'Bilan' },
        { cle: 'coups', nom: 'Coups' },
        { cle: 'temps', nom: 'Temps' }
    ];
    let boutonsOnglets = '';
    for (let i = 0; i < onglets.length; i++) {
        boutonsOnglets = boutonsOnglets + '<button class="onglet' + (onglets[i].cle === onglet ? ' actif' : '')
            + '" data-onglet-partie="' + onglets[i].cle + '">' + onglets[i].nom + '</button>';
    }

    // L'entête : sur ordinateur, on y met aussi l'adversaire et le résultat
    const partie = trouverPartie(idPartie);
    const joueurs = moiEtAdversaire(partie);
    let titreResultat = 'Défaite';
    if (partie.resultat === 'victoire') {
        titreResultat = 'Victoire';
    }
    if (partie.resultat === 'nulle') {
        titreResultat = 'Nulle';
    }

    panneau.innerHTML = '<div class="panneau-entete">'
        + '<a href="#/" class="bouton-son seulement-ordi" title="Retour à tes parties">' + ICONES.retour + '</a>'
        + '<div class="panneau-titre">'
        + '<span class="seulement-ordi titre-partie-panneau">'
        + '<span class="ligne-titre"><span class="badge-resultat resultat-' + partie.resultat + '">' + titreResultat + '</span>'
        + '<span>vs <b>' + echapper(joueurs.adversaire.nom) + '</b></span></span>'
        + '<span class="sous-titre-panneau">' + (NOMS_CADENCES[partie.cadence] || '') + ' · ' + formaterDate(partie.fin)
        + (partie.raison ? ' · ' + echapper(partie.raison) : '') + '</span>'
        + '</span>'
        + '<span class="seulement-mobile"><img src="img/logo.svg" alt="" width="22" height="22">Bilan de la partie</span>'
        + '</div>'
        + '<a class="bouton-son seulement-ordi" href="' + echapper(partie.url) + '" target="_blank" rel="noopener" title="Voir sur chess.com">' + ICONES.lien + '</a>'
        + '<button class="bouton-son" id="bouton-son" title="Activer / couper le son">' + (sonActif() ? ICONES.son : ICONES.sonCoupe) + '</button>'
        + '</div>'
        + '<div class="onglets-partie">' + boutonsOnglets + '</div>'
        + '<div class="panneau-corps" id="corps"></div>'
        + '<div class="panneau-pied">'
        + barreDeControles('controles controles-panneau')
        + '<div class="rangee-pied" id="rangee-pied">'
        + '<div class="pied-gauche" id="pied-gauche"></div>'
        + '<button class="bouton-suivant" id="bouton-suivant"></button>'
        + '</div>'
        + '</div>';

    const boutons = panneau.querySelectorAll('[data-onglet-partie]');
    for (let i = 0; i < boutons.length; i++) {
        boutons[i].addEventListener('click', function () {
            onglet = boutons[i].getAttribute('data-onglet-partie');
            dessinerPanneau();
        });
    }

    panneau.querySelector('#bouton-son').addEventListener('click', function () {
        const actif = basculerSon();
        panneau.querySelector('#bouton-son').innerHTML = actif ? ICONES.son : ICONES.sonCoupe;
        if (actif) {
            jouerSon('coup');
        }
    });

    panneau.querySelector('#bouton-suivant').addEventListener('click', actionBoutonSuivant);
    brancherControles(panneau);
    dessinerCorps();
}


// Le gros bouton du bas change selon le moment
function texteBoutonSuivant() {
    if (variante) {
        if (reessaiReussi()) {
            return 'Continuer →';
        }
        return '↩ Retour';
    }
    if (enModeResume()) {
        if (donnees.analyse) {
            return 'Commencer le bilan';
        }
        return 'Rejouer la partie';
    }
    if (ply >= donnees.positions.length - 1) {
        return 'Voir le résumé';
    }
    return 'Suivant';
}


function actionBoutonSuivant() {
    if (variante) {
        if (reessaiReussi()) {
            faireAction('continuer');
            return;
        }
        retourALaPartie();
        return;
    }
    if (ply >= donnees.positions.length - 1) {
        allerA(0);
        return;
    }
    avancer();
}


// « Réessayer » : tu viens de trouver un bon coup
function reessaiReussi() {
    if (!variante || !variante.reessai || variante.index !== 1) {
        return false;
    }
    const coup = variante.coups[0];
    return coup && !coup.enCours && BONNES.indexOf(coup.categorie) !== -1;
}


// Les boutons de gauche dans le pied (ils ne bougent jamais de place) :
// Meilleur coup / Réessayer, ou Jouer le coup jaune, ou Voir la solution
function boutonsPiedGauche(partie) {
    const coup = coupAffiche();

    if (variante) {
        // On attend ton coup (Réessayer)
        if (variante.reessai && variante.index === 0) {
            return '<button class="bouton-pied" data-action="solution">' + ICONES.etoile + '<span>Voir la solution</span></button>';
        }
        if (!coup) {
            return '<span class="pied-info">Bouge une pièce</span>';
        }
        // Stockfish réfléchit
        if (coup.enCours) {
            return '<button class="bouton-pied bouton-pied-jaune" disabled><span class="rond-chargement mini"></span><span>Je réfléchis…</span></button>';
        }
        // Réessayer raté
        if (variante.reessai && variante.index === 1 && !reessaiReussi()) {
            return '<button class="bouton-pied" data-action="reessayer-encore">' + ICONES.reessayer + '<span>Réessayer</span></button>'
                + '<button class="bouton-pied" data-action="solution">' + ICONES.etoile + '<span>Solution</span></button>';
        }
        // Le prochain meilleur coup (la flèche jaune)
        if (coup.prochain) {
            return '<button class="bouton-pied bouton-pied-jaune" data-action="jouer-prochain" title="Jouer le prochain meilleur coup (Espace)">'
                + ICONES.suivant + '<span>Jouer <b>' + echapper(coup.prochain.san) + '</b></span><kbd class="touche seulement-ordi">Espace</kbd></button>';
        }
        return '<span class="pied-info">Fin de la ligne</span>';
    }

    // Dans la partie : Meilleur coup / Réessayer après une faute
    if (coup && donnees.analyse && !enModeResume() && BONNES.indexOf(coup.categorie) === -1 && coup.meilleurUci) {
        let html = '<button class="bouton-pied" data-action="meilleur">' + ICONES.etoile + '<span>Meilleur</span></button>';
        if (coup.couleur === partie.couleur) {
            html = html + '<button class="bouton-pied bouton-pied-fort" data-action="reessayer">' + ICONES.reessayer + '<span>Réessayer</span></button>';
        }
        return html;
    }

    // Sinon : où on en est dans la partie
    const total = donnees.positions.length - 1;
    return '<span class="pied-info">Coup <b>' + Math.ceil(ply / 2) + '</b> / ' + Math.ceil(total / 2) + '</span>';
}


// Met à jour le pied (appelé à chaque changement de coup)
function dessinerPied() {
    const partie = trouverPartie(idPartie);
    const rangee = conteneur.querySelector('#rangee-pied');
    const gauche = conteneur.querySelector('#pied-gauche');
    const suivant = conteneur.querySelector('#bouton-suivant');
    if (!rangee || !gauche || !suivant) {
        return;
    }

    // Le résumé : un seul gros bouton sur toute la largeur
    const plein = enModeResume() && !variante;
    rangee.classList.toggle('rangee-pleine', plein);
    if (plein) {
        gauche.innerHTML = '';
    } else {
        gauche.innerHTML = boutonsPiedGauche(partie);
    }

    suivant.textContent = texteBoutonSuivant();
    suivant.classList.toggle('bouton-suivant-fort', (enModeResume() && donnees.analyse !== null && !variante) || reessaiReussi());

    const actions = gauche.querySelectorAll('[data-action]');
    for (let i = 0; i < actions.length; i++) {
        actions[i].addEventListener('click', function () {
            faireAction(actions[i].getAttribute('data-action'));
        });
    }
}


function dessinerCorps() {
    const corps = conteneur.querySelector('#corps');
    if (!corps) {
        return;
    }
    const partie = trouverPartie(idPartie);
    aDire = null;

    if (onglet === 'coups') {
        corps.innerHTML = blocGraphe() + '<div class="carte-verre bloc-liste">' + listeDesCoups(false) + '</div>';
    } else if (onglet === 'temps') {
        corps.innerHTML = '<div class="carte-verre bloc-temps">' + ongletTemps(partie) + '</div>';
    } else if (enModeResume()) {
        corps.innerHTML = contenuResume(partie);
    } else {
        corps.innerHTML = contenuCoup(partie);
    }

    dessinerPied();

    brancherCorps(corps);

    // Le coach dit la bulle à voix haute (si la voix est allumée)
    if (aDire && onglet === 'bilan') {
        parlerBientot(aDire.texte, aDire.cle);
    }

    // La liste des coups : le coup affiché reste visible
    const actif = corps.querySelector('.coup-liste.actif');
    const liste = corps.querySelector('.liste-coups');
    if (actif && liste) {
        const haut = actif.offsetTop - liste.offsetTop;
        liste.scrollTop = haut - liste.clientHeight / 2 + 16;
    }
}


function brancherCorps(corps) {
    const graphe = corps.querySelector('#graphe');
    if (graphe) {
        graphe.addEventListener('click', function (evenement) {
            const svg = graphe.querySelector('svg');
            const zone = svg.getBoundingClientRect();
            const n = parseInt(svg.getAttribute('data-n'));
            const fraction = (evenement.clientX - zone.left) / zone.width;
            allerA(Math.round(fraction * n));
        });
    }

    const cliquables = corps.querySelectorAll('[data-ply]');
    for (let i = 0; i < cliquables.length; i++) {
        cliquables[i].addEventListener('click', function () {
            allerA(parseInt(cliquables[i].getAttribute('data-ply')));
        });
    }

    const actions = corps.querySelectorAll('[data-action]');
    for (let i = 0; i < actions.length; i++) {
        actions[i].addEventListener('click', function () {
            faireAction(actions[i].getAttribute('data-action'));
        });
    }

    const etiquettes = corps.querySelectorAll('[data-index-variante]');
    for (let i = 0; i < etiquettes.length; i++) {
        etiquettes[i].addEventListener('click', function () {
            variante.index = parseInt(etiquettes[i].getAttribute('data-index-variante'));
            selection = null;
            dessinerPosition();
        });
    }
}


// -------------------------------------------------------------
//  Petites aides pour écrire les coups comme chess.com
// -------------------------------------------------------------

// « Nf3 » -> l'image du cavalier + « f3 » (les pions et les roques restent en texte)
function sanAvecFigurine(san) {
    const lettre = san.charAt(0);
    if ('KQRBN'.indexOf(lettre) === -1) {
        return '<span class="san">' + echapper(san) + '</span>';
    }
    return '<span class="san"><img class="figurine" src="' + imagePiece('w' + lettre) + '" alt="' + lettre + '" draggable="false">'
        + echapper(san.slice(1)) + '</span>';
}


// L'évaluation avec 2 chiffres après la virgule (« +2.60 »), comme chess.com
function evalPrecise(ev) {
    if (!ev) {
        return '';
    }
    if (ev.t === 'mat') {
        return texteEval(ev);
    }
    const pions = ev.v / 100;
    if (pions > 0) {
        return '+' + pions.toFixed(2);
    }
    return pions.toFixed(2);
}


// Les phrases d'un coup de la partie (refaites avec les explications d'aujourd'hui)
function phrasesDe(index) {
    if (!donnees.analyse) {
        return null;
    }
    return phrasesDuCoup(donnees.analyse, index);
}


// -------------------------------------------------------------
//  Le hibou et sa bulle
// -------------------------------------------------------------
function bulleCoach(humeur, contenu, couleur) {
    let style = '';
    if (couleur) {
        style = ' style="--c:' + couleur + '"';
    }
    let boutonVoix = '';
    if (voixDisponible()) {
        const active = voixActive();
        boutonVoix = '<button class="coach-voix' + (active ? ' active' : '') + '" data-action="voix" title="' + (active ? 'Couper la voix du coach' : 'Faire parler le coach') + '" aria-label="Voix du coach">'
            + (active ? ICONES.son : ICONES.sonCoupe) + '</button>';
    }
    return '<div class="coach">'
        + '<div class="coach-gauche"><div class="coach-hibou">' + hibou(humeur) + '</div>' + boutonVoix + '</div>'
        + '<div class="bulle"' + style + '>' + contenu + '</div>'
        + '</div>';
}


function blocGraphe() {
    if (!donnees.evals) {
        return '';
    }
    return '<div class="carte-verre bloc-graphe" id="graphe" title="Clique pour aller à ce moment">'
        + grapheEval(donnees.evals, donnees.coups, ply) + '</div>';
}


// La boîte verte : le meilleur coup + pourquoi + la suite prévue
function boiteMeilleurCoup(coup, phrases) {
    let pourquoi = coup.pourquoiMeilleur;
    let suite = coup.suiteMeilleure;
    if (phrases) {
        pourquoi = phrases.pourquoiMeilleur;
        suite = phrases.suiteMeilleure;
    }
    let html = '<div class="coach-meilleur">'
        + '<div class="coach-meilleur-tete"><span class="fleche-verte"></span>Meilleur coup : <b>' + sanAvecFigurine(coup.meilleurSan) + '</b></div>';
    if (pourquoi) {
        html = html + '<p class="coach-pourquoi">' + echapper(pourquoi) + '</p>';
    }
    if (suite) {
        html = html + '<p class="coach-suite">Suite : ' + echapper(suite) + '</p>';
    }
    return html + '</div>';
}


// La boîte jaune : le prochain meilleur coup (après ton coup de variante)
function boiteProchainCoup(coup, partie) {
    const prochain = coup.prochain;
    if (!prochain) {
        return '';
    }
    let qui = 'pour l\'adversaire';
    if (prochain.couleur === partie.couleur) {
        qui = 'pour toi';
    }
    let suite = '';
    if (prochain.suite && prochain.suite.length > 0) {
        suite = '<p class="coach-suite">Suite possible : ' + echapper(prochain.san + ' ' + prochain.suite.join(' ')) + '</p>';
    }
    return '<div class="coach-prochain">'
        + '<div class="coach-prochain-tete"><span class="fleche-jaune"></span>'
        + '<span>Prochain meilleur coup <span class="qui-prochain">' + qui + '</span> : <b>' + echapper(prochain.san) + '</b></span></div>'
        + suite
        + '</div>';
}


// Une phrase de résumé selon ta précision et tes coups marquants
function phraseResume(partie) {
    const analyse = donnees.analyse;
    const p = analyse.precision[partie.couleur];
    const compte = analyse.compte[partie.couleur];
    let phrase;

    if (compte.brillant) {
        phrase = 'Un coup brillant dans cette partie ! Bravo, c\'est rare.';
    } else if (p >= 90) {
        phrase = 'Superbe partie, très précise !';
    } else if (p >= 80) {
        phrase = 'Belle partie ! Juste quelques petits moments à revoir.';
    } else if (p >= 65) {
        phrase = 'Partie correcte, mais il y a des moments importants à revoir.';
    } else {
        phrase = 'Partie difficile. On va regarder tes erreurs ensemble, coup par coup.';
    }

    const fautes = (compte.gaffe || 0) + (compte.erreur || 0) + (compte.rate || 0);
    if (fautes > 0 && !compte.brillant) {
        let combien = fautes + ' grosses fautes';
        if (fautes === 1) {
            combien = 'une grosse faute';
        }
        phrase = phrase + ' Tu as fait ' + combien + ' : on va voir comment les éviter.';
    }
    return phrase;
}


// --- Le résumé (au début) ---
function contenuResume(partie) {
    if (!donnees.analyse) {
        return bulleCoach('neutre', '<p class="bulle-texte">Je regarde ta partie avec Stockfish… En attendant, tu peux déjà la rejouer avec les flèches.</p>')
            + blocAttente(partie);
    }

    const analyse = donnees.analyse;
    let ouverture = '';
    if (analyse.ouverture && analyse.ouverture.nom) {
        const nom = decouperOuverture(analyse.ouverture.nom);
        ouverture = '<p class="bulle-petit">Ouverture : <b>' + echapper(nom.famille) + '</b></p>';
    }

    const humeur = analyse.compte[partie.couleur].brillant || analyse.precision[partie.couleur] >= 80 ? 'bravo' : 'content';
    aDire = { texte: phraseResume(partie), cle: 'resume|' + idPartie };

    return bulleCoach(humeur, '<p class="bulle-texte">' + phraseResume(partie) + '</p>' + ouverture)
        + blocGraphe()
        + '<div class="carte-verre bloc-resume">' + ongletResume(partie) + '</div>';
}


// --- Un coup (pendant le bilan) ---
function contenuCoup(partie) {
    if (variante) {
        return contenuVariante(partie) + blocGraphe();
    }

    const coup = coupAffiche();

    if (!donnees.analyse) {
        return bulleCoach('neutre', '<div class="bulle-tete"><span class="bulle-titre"><b>' + echapper(coup.san) + '</b></span></div>'
            + '<p class="bulle-texte">L\'explication arrive dès que l\'analyse est finie.</p>')
            + blocAttente(partie)
            + '<div class="carte-verre bloc-liste">' + listeDesCoups(true) + '</div>';
    }

    const info = CATEGORIES[coup.categorie];
    let qui = 'Adversaire';
    if (coup.couleur === partie.couleur) {
        qui = 'Toi';
    }
    let temps = '';
    if (coup.temps !== null && coup.temps !== undefined) {
        temps = ' · ' + formaterDuree(coup.temps);
    }

    const phrases = phrasesDe(ply - 1);
    let explication = coup.explication;
    if (phrases && phrases.explication) {
        explication = phrases.explication;
    }

    let meilleur = '';
    if (BONNES.indexOf(coup.categorie) === -1 && coup.meilleurSan) {
        meilleur = boiteMeilleurCoup(coup, phrases);
    }

    const contenu = '<div class="bulle-tete">' + iconeCategorie(coup.categorie, 30)
        + '<span class="bulle-titre"><b>' + sanAvecFigurine(coup.san) + '</b> ' + info.phrase + '</span>'
        + '<span class="puce-eval">' + evalPrecise(coup.evalApres) + '</span></div>'
        + '<p class="bulle-texte">' + echapper(explication) + '</p>'
        + meilleur
        + '<p class="bulle-qui">' + qui + ' · coup ' + Math.ceil(ply / 2) + temps + '</p>';

    aDire = { texte: coup.san + ' ' + info.phrase + '. ' + explication, cle: 'coup|' + idPartie + '|' + ply };

    // Comme chess.com : la bulle, la liste des coups, puis le graphique
    return bulleCoach(humeurDuCoup(coup.categorie), contenu, info.couleur)
        + '<div class="carte-verre bloc-liste bloc-liste-bilan">' + listeDesCoups(true) + '</div>'
        + blocGraphe();
}


// --- Une variante (tes essais, le meilleur coup, ou « Réessayer ») ---
function contenuVariante(partie) {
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

    let titreBandeau = 'Variante';
    if (variante.reessai) {
        titreBandeau = 'Réessayer';
    }
    const bandeau = '<div class="bandeau-variante">'
        + '<span class="badge-variante">' + titreBandeau + '</span>'
        + (etiquettes ? '<div class="etiquettes-variante">' + etiquettes + '</div>' : '')
        + '</div>';

    // a) « Réessayer » : on attend ton coup
    if (variante.reessai && variante.index === 0) {
        const joue = variante.reessai.coupJoue;
        let texte = 'À toi ! Trouve un meilleur coup que <b>' + echapper(joue.san) + '</b>. Bouge une pièce sur l\'échiquier.';
        if (variante.reessai.message) {
            texte = variante.reessai.message;
        }
        return bandeau
            + bulleCoach('neutre', '<p class="bulle-texte">' + texte + '</p>');
    }

    // b) Stockfish réfléchit
    if (coup.enCours) {
        return bandeau
            + bulleCoach('neutre', '<div class="bulle-tete"><span class="rond-chargement"></span>'
                + '<span class="bulle-titre"><b>' + echapper(coup.san) + '</b> <span class="discret">· je regarde ton coup…</span></span></div>');
    }

    if (coup.echec || !coup.categorie) {
        return bandeau
            + bulleCoach('neutre', '<p class="bulle-texte">Impossible d\'analyser ce coup pour le moment.</p>');
    }

    const info = CATEGORIES[coup.categorie];
    const estBon = BONNES.indexOf(coup.categorie) !== -1;
    let meilleur = '';
    if (!estBon && coup.meilleurSan) {
        meilleur = boiteMeilleurCoup(coup);
    }

    // Ce que le coach dit pour un essai
    aDire = {
        texte: coup.san + ' ' + info.phrase + '. ' + (coup.explication || ''),
        cle: 'essai|' + idPartie + '|' + variante.base + '|' + variante.index + '|' + coup.san
    };
    if (variante.reessai && variante.index === 1) {
        aDire.texte = (estBon ? 'Bien joué ! ' : 'Pas encore. ') + aDire.texte;
    }

    // c) Résultat d'un « Réessayer »
    if (variante.reessai && variante.index === 1) {
        if (estBon) {
            return bandeau
                + bulleCoach('bravo', '<div class="bulle-tete">' + iconeCategorie(coup.categorie, 30)
                    + '<span class="bulle-titre">Bien joué ! <b>' + echapper(coup.san) + '</b> ' + info.phrase + '.</span></div>'
                    + '<p class="bulle-texte">' + echapper(coup.explication) + '</p>', info.couleur)
                + boiteProchainCoup(coup, partie);
        }
        return bandeau
            + bulleCoach('inquiet', '<div class="bulle-tete">' + iconeCategorie(coup.categorie, 30)
                + '<span class="bulle-titre">Pas encore… <b>' + echapper(coup.san) + '</b> ' + info.phrase + '.</span></div>'
                + '<p class="bulle-texte">' + echapper(coup.explication) + '</p>', info.couleur);
    }

    // d) Un coup de variante normal
    let source = 'Ton essai';
    if (coup.parMoteur) {
        source = 'Coup de Stockfish';
    }
    let qui = source + ' · pour l\'adversaire';
    if (coup.couleur === partie.couleur) {
        qui = source + ' · pour toi';
    }
    return bandeau
        + bulleCoach(humeurDuCoup(coup.categorie), '<div class="bulle-tete">' + iconeCategorie(coup.categorie, 30)
            + '<span class="bulle-titre"><b>' + sanAvecFigurine(coup.san) + '</b> ' + info.phrase + '</span>'
            + '<span class="puce-eval">' + evalPrecise(coup.evalApres) + '</span></div>'
            + '<p class="bulle-texte">' + echapper(coup.explication) + '</p>'
            + meilleur
            + '<p class="bulle-qui">' + qui + '</p>', info.couleur)
        + boiteProchainCoup(coup, partie);
}


// -------------------------------------------------------------
//  Les boutons d'action : Meilleur coup, Réessayer, Solution...
// -------------------------------------------------------------
function faireAction(action) {
    if (action === 'voix') {
        const active = basculerVoix();
        oublierDernier();
        dessinerCorps();          // redessine le bouton (et redit la bulle si on vient d'allumer)
        if (!active) {
            taire();
        }
        return;
    }

    // Sur téléphone, l'échiquier est plus haut : on remonte pour le voir
    if (window.innerWidth <= 1020 && action !== 'relancer') {
        const zone = conteneur.querySelector('.colonne-plateau');
        if (zone && zone.getBoundingClientRect().top < 0) {
            zone.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    if (action === 'meilleur') {
        // On revient juste avant ton coup et on joue le meilleur à la place
        const coup = donnees.coups[ply - 1];
        ply = ply - 1;
        variante = null;
        jouerCoupUci(coup.meilleurUci);
        return;
    }

    if (action === 'reessayer') {
        const coup = donnees.coups[ply - 1];
        ply = ply - 1;
        variante = { base: ply, coups: [], index: 0, reessai: { coupJoue: coup, message: '' } };
        selection = null;
        dessinerPosition();
        return;
    }

    if (action === 'reessayer-encore') {
        variante.coups = [];
        variante.index = 0;
        variante.reessai.message = '';
        selection = null;
        dessinerPosition();
        return;
    }

    if (action === 'solution') {
        const meilleurUci = variante.reessai.coupJoue.meilleurUci;
        variante.coups = [];
        variante.index = 0;
        jouerCoupUci(meilleurUci);
        return;
    }

    if (action === 'jouer-prochain') {
        const coup = coupAffiche();
        if (coup && coup.prochain) {
            coupDuMoteur = true;
            jouerCoupUci(coup.prochain.uci);
            coupDuMoteur = false;
        }
        return;
    }

    if (action === 'relancer') {
        ajouterALaFile(idPartie, true);
        return;
    }

    if (action === 'continuer') {
        // On reprend le bilan au coup qui suit ton erreur
        const base = variante.base;
        variante = null;
        ply = base + 1;
        allerA(Math.min(base + 2, donnees.positions.length - 1));
    }
}


// Joue un coup donné en notation "e2e4" (ex. le meilleur coup)
function jouerCoupUci(uci) {
    if (!uci) {
        return;
    }
    let promotion = null;
    if (uci.length > 4) {
        promotion = uci[4];
    }
    jouerCoup(uci.slice(0, 2), uci.slice(2, 4), promotion, false);
}


// Environ combien de temps dure l'analyse d'une partie
function dureeAnalyse() {
    if (etat.reglages.profondeur >= 22) {
        return '2 à 4 minutes';
    }
    if (etat.reglages.profondeur >= 18) {
        return '40 secondes à 2 minutes';
    }
    return '10 à 40 secondes';
}


function blocAttente(partie) {
    if (!estAnalysable(partie)) {
        return '<div class="carte-verre bloc-attente"><b>Variante non prise en charge</b><p>Seules les parties d\'échecs classiques peuvent être analysées.</p></div>';
    }

    if (etat.erreursAnalyse[partie.id]) {
        return '<div class="carte-verre bloc-attente"><b>L\'analyse a échoué</b><p>Ça arrive rarement. Tu peux réessayer.</p>'
            + '<button class="bouton-principal" data-action="relancer">Réessayer</button></div>';
    }

    if (etat.enCours === partie.id) {
        const pourcentage = Math.round(etat.progression * 100);
        return '<div class="carte-verre bloc-attente" data-progression-grande>'
            + '<div class="bloc-attente-tete"><span class="rond-chargement"></span><b>Stockfish analyse ta partie…</b><span class="grande-progression-texte">' + pourcentage + ' %</span></div>'
            + '<div class="grande-barre"><span class="grande-barre-remplie" style="width:' + pourcentage + '%"></span></div>'
            + '<p class="discret">Profondeur ' + etat.reglages.profondeur + ' · ça prend environ ' + dureeAnalyse() + '.</p>'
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
            + '<span class="moment-texte">' + echapper((phrasesDe(i) || c).explication) + '</span>'
            + '</button>';
    }
    if (moments !== '') {
        html = html + '<h3 class="titre-petit">Moments clés</h3><div class="moments">' + moments + '</div>';
    }

    html = html + '<p class="note-moteur">Stockfish 19 · profondeur ' + analyse.profondeur + ' · analysé dans ton navigateur</p>';
    return html;
}


// --- La liste des coups (deux colonnes, avec les icônes) ---
// Les catégories qu'on montre dans la liste (comme chess.com : seulement les coups marquants)
const MARQUANTES = ['brillant', 'genial', 'imprecision', 'erreur', 'rate', 'gaffe'];

function listeDesCoups(compacte) {
    let html = '<div class="liste-coups' + (compacte ? ' liste-compacte' : '') + '">';

    for (let i = 0; i < donnees.coups.length; i = i + 2) {
        html = html + '<div class="rangee-coups"><span class="numero">' + (i / 2 + 1) + '.</span>';
        for (let k = i; k < i + 2; k++) {
            if (k >= donnees.coups.length) {
                html = html + '<span></span>';
                continue;
            }
            const c = donnees.coups[k];
            let icone = '';
            let classe = '';
            if (donnees.analyse && c.categorie) {
                if (MARQUANTES.indexOf(c.categorie) !== -1 || !compacte) {
                    icone = iconeCategorie(c.categorie, 18);
                }
                if (MARQUANTES.indexOf(c.categorie) !== -1) {
                    classe = ' marquant';
                }
            }
            let style = '';
            if (classe !== '') {
                style = ' style="--couleur-coup:' + CATEGORIES[c.categorie].couleur + '"';
            }
            html = html + '<button class="coup-liste' + classe + (ply === k + 1 && !variante ? ' actif' : '') + '" data-ply="' + (k + 1) + '"' + style + '>'
                + '<span class="place-icone">' + icone + '</span>' + sanAvecFigurine(c.san)
                + (c.temps !== null && c.temps !== undefined && !compacte ? '<span class="temps-coup">' + formaterDuree(c.temps) + '</span>' : '')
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
