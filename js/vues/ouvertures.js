// =============================================================
//  vues/ouvertures.js
//  3 pages :
//    #/ouvertures                 -> Mes ouvertures : par ouverture puis
//                                    par variante, est-ce que tu as bien
//                                    appliqué la théorie ? (+ tes parties)
//    #/ouvertures/catalogue       -> les ouvertures conseillées
//                                    + quoi jouer avec les Noirs
//    #/ouvertures/catalogue/<id>  -> une fiche : TOUTES les variantes
//                                    (avec leurs noms), et l'entraînement
//                                    sur la variante que tu choisis
// =============================================================

import { Chess } from '../../vendor/chess.js';
import { etat, echapper } from '../etat.js';
import { decouperOuverture, traduireVariante } from '../ouvertures-fr.js';
import { couleurPrecision, formaterDate } from './accueil.js';
import { CATALOGUE, GUIDE_NOIRS, COMPRENDRE, trouverDansCatalogue, catalogueDeLaFamille } from '../catalogue.js';
import { analyserOuverture, ecrireLigne } from '../analyse-ouvertures.js';
import { dessinerEchiquier, caseSousLePoint, imagePiece } from '../echiquier.js';
import { jouerSon, sonDuCoup } from '../sons.js';
import { iconeCategorie, CATEGORIES } from '../categories.js';
import { ICONES } from '../icones.js';
import { lireReglage, ecrireReglage } from '../stockage.js';
import { expliquerCoup, numeroDuCoupTexte } from '../explications.js';
import { analyserCoupEssaye, evaluerPourAffichage, meilleurCoupDe } from '../explorateur.js';
import { chancesBlancs, texteEval } from '../analyse.js';
import { htmlCaptures } from '../capturees.js';


// Une variante est « maîtrisée » après 3 parties de suite sans erreur
const SERIE_POUR_MAITRISER = 3;

let conteneur = null;
let page = 'mes';               // 'mes', 'catalogue' ou 'fiche'

// --- « Mes ouvertures » ---
let couleur = 'b';
let cadence = 'toutes';
const ouvertes = {};            // familles ouvertes
let varianteOuverte = null;     // la variante dont on montre les parties

// --- La fiche d'une ouverture ---
let fiche = null;               // l'ouverture du catalogue
let lignes = [];                // toutes ses variantes (les essentielles + celles de lichess)
let chargementLignes = false;
let ligne = null;               // la variante choisie
let mode = 'comprendre';        // 'comprendre', 'apprendre' ou 'entrainement'
let demoActive = null;           // l'exemple de « Comprendre » montré sur l'échiquier
let indexCoup = 0;              // le coup affiché (mode apprendre)
let recherche = '';             // le texte de la recherche
const groupesOuverts = {};      // les groupes de variantes ouverts
let selection = null;           // la pièce choisie (entraînement)
let glisse = null;              // la pièce qu'on fait glisser
let entrainement = null;        // l'état de l'entraînement
let exploration = null;         // le mode libre : tu joues d'autres coups que la variante
                                //   depart       : combien de coups de la variante sont joués quand tu en sors
                                //   coupVariante : le coup que la variante voulait (ou null)
                                //   avecErreur   : vrai si tu en es sorti par erreur pendant l'entraînement
                                //   coups        : les coups joués en mode libre (classés par Stockfish)
const evaluations = {};         // position -> évaluation de Stockfish (pour la barre)
let coupDuMoteur = false;       // vrai pendant qu'on joue le coup de la flèche jaune
let minuterie = null;
let ecouteClavier = null;


export function afficher(nouveauConteneur, parametre, parametre2) {
    conteneur = nouveauConteneur;
    arreterMinuterie();

    if (parametre === 'catalogue' && parametre2) {
        const trouvee = trouverDansCatalogue(parametre2);
        if (trouvee) {
            page = 'fiche';
            if (fiche !== trouvee) {
                ouvrirFiche(trouvee);
            }
        } else {
            page = 'catalogue';
        }
    } else if (parametre === 'catalogue') {
        page = 'catalogue';
    } else {
        page = 'mes';
    }

    if (!ecouteClavier) {
        ecouteClavier = function (evenement) {
            if (page !== 'fiche' || !ligne) {
                return;
            }
            if (evenement.target && evenement.target.tagName === 'INPUT') {
                return;
            }
            // Mode libre : ← annule le dernier coup, Espace joue le coup de Stockfish
            if (exploration) {
                if (evenement.key === 'ArrowLeft') {
                    annulerCoupLibre();
                    evenement.preventDefault();
                }
                if (evenement.key === ' ') {
                    jouerMeilleurCoup();
                    evenement.preventDefault();
                }
                return;
            }
            // Variante finie : Espace joue le meilleur coup (et continue la partie)
            if (finDeVariante() && evenement.key === ' ') {
                jouerMeilleurCoup();
                evenement.preventDefault();
                return;
            }
            if (mode === 'entrainement') {
                return;
            }
            if (evenement.key === 'ArrowRight') {
                allerAuCoup(indexCoup + 1);
                evenement.preventDefault();
            }
            if (evenement.key === 'ArrowLeft') {
                allerAuCoup(indexCoup - 1);
                evenement.preventDefault();
            }
        };
        document.addEventListener('keydown', ecouteClavier);
    }

    dessiner();
}


export function quitter() {
    arreterMinuterie();
    arreterGlisse();
    if (ecouteClavier) {
        document.removeEventListener('keydown', ecouteClavier);
        ecouteClavier = null;
    }
}


export function mettreAJour(type) {
    if (page === 'fiche') {
        return;     // la fiche ne dépend pas des analyses en cours
    }
    if (type === 'parties' || type === 'analyse') {
        dessiner();
    }
}


function arreterMinuterie() {
    if (minuterie) {
        clearTimeout(minuterie);
        minuterie = null;
    }
}


function dessiner() {
    if (!conteneur) {
        return;
    }
    if (page === 'fiche') {
        dessinerFiche();
    } else if (page === 'catalogue') {
        dessinerCatalogue();
    } else {
        dessinerMesOuvertures();
    }
}


// Les deux onglets en haut de la page
function ongletsPage() {
    return '<div class="onglets-ouvertures">'
        + '<a href="#/ouvertures" class="' + (page === 'mes' ? 'actif' : '') + '">' + ICONES.cible + 'Mes ouvertures</a>'
        + '<a href="#/ouvertures/catalogue" class="' + (page !== 'mes' ? 'actif' : '') + '">' + ICONES.livre + 'Catalogue</a>'
        + '</div>';
}


// =============================================================
//  1) MES OUVERTURES
// =============================================================

// Une ligne de stats vide
function nouvellesStats(nom) {
    return {
        nom: nom, total: 0, v: 0, n: 0, d: 0,
        suivies: 0, connues: 0,
        sommeTheorie: 0,
        sommePrecision: 0, nbPrecision: 0,
        parties: []
    };
}


function ajouterAuxStats(s, partie, info) {
    s.total++;
    if (partie.resultat === 'victoire') {
        s.v++;
    } else if (partie.resultat === 'nulle') {
        s.n++;
    } else {
        s.d++;
    }
    if (info.suivie !== null) {
        s.connues++;
        if (info.suivie) {
            s.suivies++;
        }
    }
    s.sommeTheorie = s.sommeTheorie + info.mesCoupsTheorie;
    if (info.precisionOuverture !== null) {
        s.sommePrecision = s.sommePrecision + info.precisionOuverture;
        s.nbPrecision++;
    }
    s.parties.push({ partie: partie, info: info });
}


// Toutes tes parties de cette couleur, rangées par ouverture puis variante
function regrouper(couleurChoisie, cadenceChoisie) {
    const familles = {};

    for (let i = 0; i < etat.parties.length; i++) {
        const partie = etat.parties[i];
        if (partie.couleur !== couleurChoisie || partie.regles !== 'chess' || !partie.pgn) {
            continue;
        }
        if (cadenceChoisie !== 'toutes' && partie.cadence !== cadenceChoisie) {
            continue;
        }

        const info = analyserOuverture(partie);
        if (!familles[info.famille]) {
            familles[info.famille] = nouvellesStats(info.famille);
            familles[info.famille].variantes = {};
        }
        const f = familles[info.famille];
        ajouterAuxStats(f, partie, info);

        const nomVariante = info.variante || 'Ligne principale';
        if (!f.variantes[nomVariante]) {
            f.variantes[nomVariante] = nouvellesStats(nomVariante);
            f.variantes[nomVariante].ligne = info.ligne;
        }
        ajouterAuxStats(f.variantes[nomVariante], partie, info);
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
function score(s) {
    return Math.round(((s.v + s.n * 0.5) / s.total) * 100);
}


function texteTheorie(s) {
    if (s.connues === 0) {
        return '<span class="discret">–</span>';
    }
    const pourcentage = Math.round((s.suivies / s.connues) * 100);
    let classe = 'theorie-moyenne';
    if (pourcentage >= 70) {
        classe = 'theorie-bonne';
    } else if (pourcentage < 40) {
        classe = 'theorie-mauvaise';
    }
    return '<b class="' + classe + '">' + pourcentage + ' %</b>';
}


function textePrecision(s) {
    if (s.nbPrecision === 0) {
        return '<span class="discret">–</span>';
    }
    const p = s.sommePrecision / s.nbPrecision;
    return '<b style="color:' + couleurPrecision(p) + '">' + p.toFixed(1) + '</b>';
}


function barreResultats(s) {
    const v = (s.v / s.total) * 100;
    const n = (s.n / s.total) * 100;
    const d = (s.d / s.total) * 100;
    return '<span class="barre-vnd">'
        + '<span class="vnd-v" style="width:' + v + '%"></span>'
        + '<span class="vnd-n" style="width:' + n + '%"></span>'
        + '<span class="vnd-d" style="width:' + d + '%"></span>'
        + '</span>';
}


// Le nom d'une variante : en français si on le connaît, avec l'anglais en petit
function nomVariante(nom) {
    const fr = traduireVariante(nom);
    if (fr !== nom) {
        return echapper(fr) + ' <span class="nom-anglais">' + echapper(nom) + '</span>';
    }
    return echapper(nom);
}


// Une de tes parties dans la liste d'une variante
function lignePartie(element) {
    const partie = element.partie;
    const info = element.info;
    const adversaire = partie.couleur === 'w' ? partie.noirs : partie.blancs;
    const leNom = adversaire ? adversaire.nom : '?';

    let symbole = 'D';
    if (partie.resultat === 'victoire') {
        symbole = 'V';
    } else if (partie.resultat === 'nulle') {
        symbole = 'N';
    }

    // Ce qui s'est passé avec la théorie
    let theorie = '';
    let plyLien = 0;
    if (!info.sortie) {
        theorie = '<span class="pastille-theorie ok">' + ICONES.coche + 'Théorie suivie jusqu\'au bout</span>';
    } else if (!info.sortie.parMoi) {
        plyLien = info.sortie.ply + 1;
        theorie = '<span class="pastille-theorie ok">' + ICONES.coche + 'Théorie suivie</span>'
            + '<span class="detail-theorie">L\'adversaire en est sorti avec ' + echapper(info.sortie.numero + info.sortie.san) + '</span>';
    } else {
        plyLien = info.sortie.ply + 1;
        const leBonCoup = info.sortie.theorie.length > 0
            ? ' · la théorie : <b>' + echapper(info.sortie.theorie.join(' ou ')) + '</b>'
            : '';
        if (info.suivie === null) {
            theorie = '<span class="pastille-theorie attente">' + ICONES.sablier + 'À analyser</span>'
                + '<span class="detail-theorie">Tu en es sorti avec ' + echapper(info.sortie.numero + info.sortie.san) + leBonCoup + '</span>';
        } else if (info.suivie) {
            theorie = '<span class="pastille-theorie ok">' + ICONES.coche + 'Théorie suivie</span>'
                + '<span class="detail-theorie">Tu en es sorti avec ' + echapper(info.sortie.numero + info.sortie.san) + ', aussi bon que la théorie</span>';
        } else {
            const cat = CATEGORIES[info.sortie.categorie];
            theorie = '<span class="pastille-theorie rate">' + iconeCategorie(info.sortie.categorie, 14) + 'Sorti de la théorie</span>'
                + '<span class="detail-theorie">Tu en es sorti avec <b>' + echapper(info.sortie.numero + info.sortie.san) + '</b>'
                + (cat ? ' (' + cat.nom.toLowerCase() + ')' : '') + leBonCoup + '</span>';
        }
    }

    let precision = '<span class="discret">–</span>';
    if (info.precisionOuverture !== null) {
        precision = '<b style="color:' + couleurPrecision(info.precisionOuverture) + '">' + info.precisionOuverture.toFixed(0) + '</b>';
    }

    return '<a class="ligne-partie-ouverture resultat-' + partie.resultat + '" href="#/partie/' + encodeURIComponent(partie.id) + '/' + plyLien + '">'
        + '<span class="resultat-rond petit">' + symbole + '</span>'
        + '<span class="lpo-infos"><b>' + echapper(leNom) + '</b><span class="discret"> · ' + formaterDate(partie.fin) + '</span>'
        + '<span class="lpo-theorie">' + theorie + '</span></span>'
        + '<span class="lpo-precision">' + precision + '<span class="discret">ouverture</span></span>'
        + '</a>';
}


function dessinerMesOuvertures() {
    if (etat.chargement && etat.parties.length === 0) {
        conteneur.innerHTML = '<div class="page"><div class="chargement-page"><span class="rond-chargement"></span>Chargement de tes parties…</div></div>';
        return;
    }

    const liste = regrouper(couleur, cadence);

    // Résumé : théorie suivie en tout, meilleure et pire ouverture
    const total = nouvellesStats('tout');
    for (let i = 0; i < liste.length; i++) {
        total.total = total.total + liste[i].total;
        total.suivies = total.suivies + liste[i].suivies;
        total.connues = total.connues + liste[i].connues;
        total.sommePrecision = total.sommePrecision + liste[i].sommePrecision;
        total.nbPrecision = total.nbPrecision + liste[i].nbPrecision;
    }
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

    let resume = '<section class="tuiles tuiles-ouvertures">'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Théorie suivie</span><b class="tuile-valeur">' + texteTheorie(total) + '</b>'
        + '<span class="tuile-note">des parties où on peut juger (' + total.connues + ')</span></div>'
        + '<div class="tuile carte-verre"><span class="tuile-titre">Précision dans l\'ouverture</span><b class="tuile-valeur">' + textePrecision(total) + '</b>'
        + '<span class="tuile-note">tes 10 premiers coups</span></div>';
    if (meilleure && pire && meilleure !== pire) {
        resume = resume
            + '<div class="tuile carte-verre tuile-bonne"><span class="tuile-titre">Ta meilleure</span><b class="tuile-texte">' + echapper(meilleure.nom) + '</b><span class="tuile-note">' + score(meilleure) + ' % de score · ' + meilleure.total + ' parties</span></div>'
            + '<div class="tuile carte-verre tuile-mauvaise"><span class="tuile-titre">À travailler</span><b class="tuile-texte">' + echapper(pire.nom) + '</b><span class="tuile-note">' + score(pire) + ' % de score · ' + pire.total + ' parties</span></div>';
    }
    resume = resume + '</section>';

    // Le tableau
    let lignes = '';
    for (let i = 0; i < liste.length; i++) {
        const f = liste[i];
        const cleFamille = couleur + '|' + f.nom;
        const estOuverte = ouvertes[cleFamille] === true;
        const aApprendre = catalogueDeLaFamille(f.nom, couleur);

        lignes = lignes + '<div class="ligne-ouverture' + (estOuverte ? ' ouverte' : '') + '" data-famille="' + echapper(f.nom) + '" role="button" tabindex="0">'
            + '<span class="ouv-nom"><span class="chevron">' + ICONES.suivant + '</span><span class="ouv-nom-texte">' + echapper(f.nom) + '</span>'
            + (aApprendre ? '<a class="lien-apprendre" href="#/ouvertures/catalogue/' + aApprendre.id + '" title="Apprendre cette ouverture">' + ICONES.livre + 'Apprendre</a>' : '')
            + '</span>'
            + '<span class="ouv-nombre">' + f.total + '</span>'
            + '<span class="ouv-barre">' + barreResultats(f) + '</span>'
            + '<span class="ouv-score">' + score(f) + ' %</span>'
            + '<span class="ouv-theorie">' + texteTheorie(f) + '</span>'
            + '<span class="ouv-precision">' + textePrecision(f) + '</span>'
            + '</div>';

        if (estOuverte) {
            const variantes = [];
            for (const cle in f.variantes) {
                variantes.push(f.variantes[cle]);
            }
            variantes.sort(function (a, b) {
                return b.total - a.total;
            });

            lignes = lignes + '<div class="variantes">'
                + '<p class="aide-variantes">La variante dépend du coup de l\'adversaire. Clique sur une variante pour voir tes parties.</p>';
            for (let k = 0; k < variantes.length; k++) {
                const va = variantes[k];
                const cleVariante = cleFamille + '|' + va.nom;
                const varOuverte = varianteOuverte === cleVariante;
                lignes = lignes + '<div class="ligne-variante' + (varOuverte ? ' ouverte' : '') + '" data-variante="' + echapper(cleVariante) + '" role="button" tabindex="0">'
                    + '<span class="ouv-nom"><span class="chevron">' + ICONES.suivant + '</span><span class="nom-et-ligne">' + nomVariante(va.nom)
                    + (va.ligne ? '<span class="ligne-coups">' + echapper(va.ligne) + '</span>' : '') + '</span></span>'
                    + '<span class="ouv-nombre">' + va.total + '</span>'
                    + '<span class="ouv-barre">' + barreResultats(va) + '</span>'
                    + '<span class="ouv-score">' + score(va) + ' %</span>'
                    + '<span class="ouv-theorie">' + texteTheorie(va) + '</span>'
                    + '<span class="ouv-precision">' + textePrecision(va) + '</span>'
                    + '</div>';

                if (varOuverte) {
                    lignes = lignes + '<div class="parties-variante">';
                    for (let p = 0; p < va.parties.length; p++) {
                        lignes = lignes + lignePartie(va.parties[p]);
                    }
                    lignes = lignes + '</div>';
                }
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
        + ongletsPage()
        + '<div class="entete-page"><div><div class="surtitre">Statistiques</div><h1>Mes ouvertures</h1>'
        + '<p class="discret">As-tu bien appliqué la théorie ? Clique sur une ouverture pour voir ses variantes, puis sur une variante pour voir tes parties.</p></div></div>'
        + '<div class="barre-filtres">'
        + '<div class="interrupteur">'
        + '<button class="' + (couleur === 'w' ? 'actif' : '') + '" data-couleur="w"><span class="pion-blanc"></span>Avec les Blancs</button>'
        + '<button class="' + (couleur === 'b' ? 'actif' : '') + '" data-couleur="b"><span class="pion-noir"></span>Avec les Noirs</button>'
        + '</div>'
        + '<div class="filtres">' + puces + '</div>'
        + '</div>'
        + resume
        + '<div class="carte-verre tableau-ouvertures tableau-6">'
        + '<div class="entete-tableau"><span class="ouv-nom">Ouverture</span><span class="ouv-nombre" data-court="Nb">Parties</span><span class="ouv-barre">V / N / D</span><span class="ouv-score">Score</span>'
        + '<span class="ouv-theorie" title="Les parties où tu n\'es pas sorti de la théorie avec un coup moins bon">Théorie</span>'
        + '<span class="ouv-precision" title="Ta précision sur tes 10 premiers coups">Précision</span></div>'
        + lignes
        + '</div>'
        + '<p class="note-bas discret"><b>Théorie suivie</b> : tu n\'as pas quitté la théorie avec un coup moins bon (si l\'adversaire en sort le premier, c\'est bon pour toi). '
        + '<b>Précision</b> : la précision de tes 10 premiers coups. Les parties pas encore analysées par Stockfish comptent seulement si l\'adversaire est sorti de la théorie le premier.</p>'
        + '</div>';

    brancherMesOuvertures();
}


function brancherMesOuvertures() {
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
        familles[i].addEventListener('click', function (evenement) {
            if (evenement.target.closest('.lien-apprendre')) {
                return;     // le lien « Apprendre » ouvre la fiche
            }
            const cle = couleur + '|' + familles[i].getAttribute('data-famille');
            ouvertes[cle] = !ouvertes[cle];
            dessiner();
        });
    }

    const variantes = conteneur.querySelectorAll('[data-variante]');
    for (let i = 0; i < variantes.length; i++) {
        variantes[i].addEventListener('click', function () {
            const cle = variantes[i].getAttribute('data-variante');
            if (varianteOuverte === cle) {
                varianteOuverte = null;
            } else {
                varianteOuverte = cle;
            }
            dessiner();
        });
    }
}


// =============================================================
//  2) LE CATALOGUE
// =============================================================

// Ta progression sur une ouverture : { cle de variante: { serie, reussites } }
function lireMaitrise(id) {
    return lireReglage('maitrise-' + id, {});
}


function estMaitrisee(maitrise, cle) {
    return maitrise[cle] && maitrise[cle].serie >= SERIE_POUR_MAITRISER;
}


function nombreMaitrisees(id) {
    const maitrise = lireMaitrise(id);
    let n = 0;
    for (const cle in maitrise) {
        if (maitrise[cle].serie >= SERIE_POUR_MAITRISER) {
            n++;
        }
    }
    return n;
}


// Tes stats sur les parties qui correspondent à une ouverture du catalogue
function tesStats(ouverture) {
    const s = nouvellesStats(ouverture.nom);
    const premiers = ouverture.variantes[0].coups.split(' ').slice(0, 2);
    const debut = '1.' + premiers[0] + ' ' + premiers[1];
    for (let i = 0; i < etat.parties.length; i++) {
        const partie = etat.parties[i];
        if (partie.couleur !== ouverture.couleur || partie.regles !== 'chess' || !partie.pgn) {
            continue;
        }
        const info = analyserOuverture(partie);
        if (ouverture.familles.indexOf(info.famille) === -1) {
            continue;
        }
        if (info.ligne && info.ligne.length >= debut.length && info.ligne.indexOf(debut) !== 0) {
            continue;
        }
        ajouterAuxStats(s, partie, info);
    }
    return s;
}


function carteCatalogue(o) {
    const s = tesStats(o);
    let stats = '<span class="discret">Jamais jouée dans tes parties chargées</span>';
    if (s.total > 0) {
        stats = '<span><b>' + s.total + '</b> partie' + (s.total > 1 ? 's' : '') + '</span>'
            + '<span>Score <b>' + score(s) + ' %</b></span>'
            + '<span>Théorie ' + texteTheorie(s) + '</span>';
    }
    const maitrisees = nombreMaitrisees(o.id);

    return '<a class="carte-catalogue carte-verre" href="#/ouvertures/catalogue/' + o.id + '">'
        + '<div class="cc-tete"><span class="pion-' + (o.couleur === 'w' ? 'blanc' : 'noir') + '"></span>'
        + '<b>' + echapper(o.nom) + '</b><span class="etiquette-style">' + echapper(o.style) + '</span></div>'
        + '<div class="cc-coups">' + echapper(texteCoups(o.base.split(' '), 0, o.base.split(' ').length)) + '</div>'
        + '<p class="cc-resume">' + echapper(o.resume) + '</p>'
        + '<div class="cc-stats">' + stats + '</div>'
        + '<div class="cc-pied"><span class="cc-progres">' + ICONES.coche + '<b>' + maitrisees + '</b> variante' + (maitrisees > 1 ? 's' : '') + ' maîtrisée' + (maitrisees > 1 ? 's' : '') + '</span>'
        + '<span class="cc-ouvrir">Ouvrir ' + ICONES.suivant + '</span></div>'
        + '</a>';
}


function grilleDe(filtre) {
    let cartes = '';
    for (let i = 0; i < CATALOGUE.length; i++) {
        if (filtre(CATALOGUE[i])) {
            cartes = cartes + carteCatalogue(CATALOGUE[i]);
        }
    }
    return '<div class="grille-catalogue">' + cartes + '</div>';
}


// Le guide : avec les Noirs, quoi jouer contre chaque ouverture des Blancs
function blocGuideNoirs() {
    let lignesGuide = '';
    for (let i = 0; i < GUIDE_NOIRS.length; i++) {
        const g = GUIDE_NOIRS[i];
        lignesGuide = lignesGuide + '<div class="ligne-guide">'
            + '<div class="lg-blancs"><span class="pion-blanc"></span><span><b>' + echapper(g.blancs) + '</b><span class="lg-coups">' + echapper(g.coups) + '</span></span></div>'
            + '<div class="lg-fleche">' + ICONES.suivant + '</div>'
            + '<div class="lg-toi"><span class="pion-noir"></span><span><b>' + echapper(g.toi) + '</b><span class="lg-coups">' + echapper(g.tesCoups) + '</span></span></div>'
            + '<div class="lg-pourquoi">' + echapper(g.pourquoi) + '<span class="lg-autre">Autre bon choix : ' + echapper(g.autre) + '</span></div>'
            + '<div class="lg-lien">' + (g.fiche ? '<a class="lien-apprendre gros" href="#/ouvertures/catalogue/' + g.fiche + '">' + ICONES.livre + 'Apprendre</a>' : '') + '</div>'
            + '</div>';
    }
    return '<h2 class="titre-section-simple" id="guide-noirs">Avec les Noirs : quoi jouer contre chaque ouverture des Blancs</h2>'
        + '<p class="intro-section">Avec les Noirs, c\'est l\'adversaire qui commence : il choisit son ouverture, et toi tu réponds. '
        + 'Voici la meilleure réponse pour toi contre chaque ouverture blanche (pensée pour aller avec ta défense française : souvent les mêmes pions e6 et d5).</p>'
        + '<div class="carte-verre guide-noirs">'
        + '<div class="ligne-guide entete-guide"><div>Les Blancs jouent</div><div></div><div>Tu joues</div><div>Pourquoi</div><div></div></div>'
        + lignesGuide
        + '</div>';
}


function dessinerCatalogue() {
    conteneur.innerHTML = '<div class="page page-ouvertures">'
        + ongletsPage()
        + '<div class="entete-page"><div><div class="surtitre">Apprendre</div><h1>Catalogue d\'ouvertures</h1>'
        + '<p class="discret">Des ouvertures solides pour ton niveau. Dans chaque fiche : toutes les variantes avec leur nom, et un entraînement variante par variante.</p></div></div>'
        + '<section class="carte-verre bloc-explication">'
        + '<div class="explication-icone">' + ICONES.livre + '</div>'
        + '<div class="explication-points">'
        + '<p><b>Avec les Blancs</b>, tu choisis ton premier coup (1.e4 ou 1.d4). Les Noirs choisissent ensuite leur défense, et selon leur réponse, ton ouverture change de nom.</p>'
        + '<p><b>Avec les Noirs</b>, l\'adversaire commence : tu choisis ta réponse (ta défense) contre son ouverture.</p>'
        + '<p><b>Une variante</b>, c\'est une suite précise de coups dans une ouverture, avec son nom (ex. variante Winawer, variante d\'avance). Elle dépend des coups des deux joueurs.</p>'
        + '</div>'
        + '</section>'
        + '<h2 class="titre-section-simple">Avec les Blancs · si tu commences par 1.e4</h2>'
        + '<p class="intro-section">Les Noirs répondent 1...e5 → tu joues la <b>partie italienne</b>. Ils répondent 1...c5 (la sicilienne) → tu joues la <b>sicilienne Alapin</b>.</p>'
        + grilleDe(function (o) { return o.couleur === 'w' && o.premier === '1.e4'; })
        + '<h2 class="titre-section-simple">Avec les Blancs · si tu commences par 1.d4</h2>'
        + '<p class="intro-section">Deux choix : le <b>système de Londres</b> (les mêmes coups contre tout) ou le <b>gambit dame</b> (plus classique).</p>'
        + grilleDe(function (o) { return o.couleur === 'w' && o.premier === '1.d4'; })
        + '<h2 class="titre-section-simple">Avec les Noirs · quand les Blancs jouent 1.e4</h2>'
        + grilleDe(function (o) { return o.couleur === 'b' && o.contre === '1.e4'; })
        + '<h2 class="titre-section-simple">Avec les Noirs · quand les Blancs jouent 1.d4</h2>'
        + grilleDe(function (o) { return o.couleur === 'b' && o.contre === '1.d4'; })
        + blocGuideNoirs()
        + '</div>';
}


// =============================================================
//  3) LA FICHE D'UNE OUVERTURE
// =============================================================

// "French Defense: Winawer Variation, Poisoned Pawn" -> la famille en français + les morceaux
function lireNom(nomEn) {
    let familleEn = nomEn;
    let reste = '';
    const deuxPoints = nomEn.indexOf(':');
    if (deuxPoints !== -1) {
        familleEn = nomEn.slice(0, deuxPoints).trim();
        reste = nomEn.slice(deuxPoints + 1).trim();
    }
    const parties = [];
    if (reste) {
        const morceaux = reste.split(',');
        for (let i = 0; i < morceaux.length; i++) {
            parties.push(morceaux[i].trim());
        }
    }
    return { familleFr: decouperOuverture(familleEn).famille, parties: parties };
}


// Les essentielles (le catalogue) + toutes les variantes nommées (fichier data/variantes)
function ouvrirFiche(nouvelle) {
    fiche = nouvelle;
    mode = 'comprendre';
    demoActive = null;
    entrainement = null;
    recherche = '';
    lignes = [];

    // a) Les essentielles
    for (let i = 0; i < fiche.variantes.length; i++) {
        const v = fiche.variantes[i];
        lignes.push({
            cle: 'e:' + v.coups,
            essentielle: true,
            nomFr: v.nom,
            nomEn: v.nomEn || '',
            groupe: 'Les essentielles',
            titre: v.nom,
            coups: v.coups.split(' '),
            theorie: v.coups.split(' ').length,
            suite: 'catalogue',
            si: v.si,
            idee: v.idee
        });
    }
    choisirLigne(lignes[0]);
    if (COMPRENDRE[fiche.id]) {
        montrerDemo('base');
    }

    // b) Toutes les variantes nommées
    chargementLignes = true;
    const pourQui = fiche;
    fetch('data/variantes/' + fiche.id + '.json')
        .then(function (reponse) {
            return reponse.json();
        })
        .then(function (donnees) {
            if (fiche !== pourQui) {
                return;
            }
            ajouterLignes(donnees.lignes);
            chargementLignes = false;
            if (page === 'fiche') {
                dessinerListeFiche();
            }
        })
        .catch(function (erreur) {
            console.error(erreur);
            chargementLignes = false;
            if (page === 'fiche') {
                dessinerListeFiche();
            }
        });
}


function ajouterLignes(liste) {
    const plusieursFamilles = fiche.familles.length > 1;
    for (let i = 0; i < liste.length; i++) {
        const l = liste[i];
        const nom = lireNom(l.nom);

        let groupe = 'Ligne de base';
        let titre = 'Ligne de base';
        if (nom.parties.length > 0) {
            groupe = traduireVariante(nom.parties[0]);
            titre = traduireVariante(nom.parties.join(', '));
        }
        if (plusieursFamilles) {
            groupe = nom.familleFr + (nom.parties.length > 0 ? ' · ' + traduireVariante(nom.parties[0]) : '');
            titre = nom.familleFr + (nom.parties.length > 0 ? ' · ' + traduireVariante(nom.parties.join(', ')) : '');
        }

        lignes.push({
            // la clé : le nom + les coups de la variante (deux variantes peuvent avoir la même suite)
            cle: l.nom + '|' + l.coups.split(' ').slice(0, l.theorie).join(' '),
            essentielle: false,
            nomFr: titre,
            nomEn: l.nom,
            groupe: groupe,
            titre: titre,
            sousTitre: nom.parties.length > 1 ? traduireVariante(nom.parties.slice(1).join(', ')) : '',
            coups: l.coups.split(' '),
            theorie: l.theorie,
            suite: l.suite
        });
    }
}


// Où commencer à montrer une variante : juste avant le coup qui lui donne son nom
function debutDeLigne(l) {
    if (l.essentielle) {
        const base = fiche.base.split(' ');
        let commun = 0;
        while (commun < base.length && commun < l.coups.length && l.coups[commun] === base[commun]) {
            commun++;
        }
        return commun;
    }
    return Math.max(0, l.theorie - 1);
}


function choisirLigne(l) {
    ligne = l;
    indexCoup = debutDeLigne(l);
    exploration = null;
    arreterMinuterie();
    selection = null;
    if (mode === 'entrainement') {
        commencerEntrainement();
    }
}


// "3.Nc3 Bb4" : les coups d'une ligne, avec les numéros
function texteCoups(coups, debut, fin) {
    let texte = '';
    for (let i = debut; i < fin && i < coups.length; i++) {
        if (i % 2 === 0) {
            texte = texte + (i / 2 + 1) + '.' + coups[i] + ' ';
        } else if (i === debut) {
            texte = texte + (Math.floor(i / 2) + 1) + '...' + coups[i] + ' ';
        } else {
            texte = texte + coups[i] + ' ';
        }
    }
    return texte.trim();
}


// Qui a choisi cette variante ? (le dernier coup qui lui donne son nom)
function quiChoisit(l) {
    const dernier = l.theorie - 1;
    const couleurDuCoup = (dernier % 2 === 0) ? 'w' : 'b';
    if (couleurDuCoup === fiche.couleur) {
        return 'toi';
    }
    return 'adversaire';
}


function allerAuCoup(nouvelIndex) {
    if (nouvelIndex < 0 || nouvelIndex > ligne.coups.length) {
        return;
    }
    // On était en mode libre : on revient sur la variante
    if (exploration) {
        exploration = null;
        indexCoup = nouvelIndex;
        dessinerPlateauFiche(false);
        dessinerHautFiche();
        return;
    }
    if (nouvelIndex === indexCoup) {
        return;
    }
    const avance = nouvelIndex === indexCoup + 1;
    indexCoup = nouvelIndex;
    if (avance) {
        jouerSon(sonDuCoup(ligne.coups[indexCoup - 1]));
    }
    dessinerPlateauFiche(avance);
    dessinerHautFiche();
}


// La position après les N premiers coups d'une liste
function positionApres(coups, combien) {
    const jeu = new Chess();
    let dernier = null;
    for (let i = 0; i < combien && i < coups.length; i++) {
        dernier = jeu.move(coups[i]);
    }
    return { fen: jeu.fen(), dernier: dernier };
}


// --- L'entraînement sur UNE variante : l'adversaire joue toujours les mêmes coups ---
function commencerEntrainement() {
    arreterMinuterie();
    selection = null;
    exploration = null;
    entrainement = {
        index: 0,           // combien de coups sont joués
        message: null,      // { type: 'bon' | 'faux' | 'fini' | 'indice', texte }
        attendu: null,      // le bon coup à montrer (flèche jaune)
        erreurs: 0,
        fini: false
    };
    if (fiche.couleur === 'b') {
        minuterie = setTimeout(jouerCoupAdverse, 500);
    }
    dessinerFiche();
}


function jouerCoupAdverse() {
    minuterie = null;
    if (!entrainement || entrainement.fini) {
        return;
    }
    if (entrainement.index >= ligne.coups.length) {
        finirLigne();
        return;
    }
    const san = ligne.coups[entrainement.index];
    entrainement.index++;
    jouerSon(sonDuCoup(san));
    if (entrainement.index >= ligne.coups.length) {
        finirLigne();
        return;
    }
    dessinerPlateauFiche(true);
    dessinerHautFiche();
}


// Tu bouges une pièce sur l'échiquier de la fiche
function jouerCoupFiche(de, a) {
    const liste = coupsAffiches();
    const avant = positionApres(liste, liste.length);
    const jeu = new Chess(avant.fen);
    const nbLegaux = jeu.moves().length;
    let m = null;
    try {
        m = jeu.move({ from: de, to: a, promotion: 'q' });
    } catch (erreur) {
        selection = null;
        dessinerPlateauFiche(false);
        return;
    }
    selection = null;

    // 1) Déjà en mode libre : on ajoute le coup
    if (exploration) {
        ajouterCoupLibre(m, avant.fen, jeu.fen(), nbLegaux);
        return;
    }

    // 2) Pendant l'entraînement
    if (mode === 'entrainement' && entrainement && !entrainement.fini) {
        const attendu = ligne.coups[entrainement.index];
        if (m.san === attendu) {
            coupJusteEntrainement(m);
            return;
        }
        // Un autre coup : il est joué quand même (mode libre), mais compte comme une erreur
        entrainement.erreurs++;
        entrainement.attendu = null;
        entrainement.message = null;
        commencerExploration(entrainement.index, attendu, true);
        ajouterCoupLibre(m, avant.fen, jeu.fen(), nbLegaux);
        return;
    }

    // 3) Comprendre / Variantes (ou entraînement terminé)
    let depart = indexCoup;
    if (mode === 'entrainement' && entrainement) {
        depart = entrainement.index;
    }
    if (mode !== 'entrainement' && depart < ligne.coups.length && m.san === ligne.coups[depart]) {
        allerAuCoup(indexCoup + 1);     // c'est le coup de la variante : on avance
        return;
    }
    commencerExploration(depart, ligne.coups[depart] || null, false);
    ajouterCoupLibre(m, avant.fen, jeu.fen(), nbLegaux);
}


// Le bon coup pendant l'entraînement
function coupJusteEntrainement(m) {
    entrainement.index++;
    entrainement.attendu = null;
    let texte = '<b>' + echapper(m.san) + '</b> : bien joué, c\'est la théorie !';
    if (entrainement.index > ligne.theorie) {
        texte = '<b>' + echapper(m.san) + '</b> : bien joué, c\'est la suite conseillée !';
    }
    entrainement.message = { type: 'bon', texte: texte };
    jouerSon(sonDuCoup(m.san));

    if (entrainement.index >= ligne.coups.length) {
        finirLigne();
        return;
    }
    dessinerPlateauFiche(true);
    dessinerHautFiche();
    minuterie = setTimeout(jouerCoupAdverse, 550);
}


// =============================================================
//  Le mode libre : tu sors de la variante pour tester
//  (tu joues les deux camps, Stockfish classe chaque coup,
//   la flèche jaune montre le meilleur coup, ◀ revient en arrière)
// =============================================================

// Les coups (en SAN) jusqu'à la position affichée
function coupsAffiches() {
    let base = indexCoup;
    if (mode === 'entrainement' && entrainement) {
        base = entrainement.index;
    }
    if (exploration) {
        base = exploration.depart;
    }
    const liste = ligne.coups.slice(0, base);
    if (exploration) {
        for (let i = 0; i < exploration.coups.length; i++) {
            liste.push(exploration.coups[i].san);
        }
    }
    return liste;
}


function commencerExploration(depart, coupVariante, avecErreur) {
    arreterMinuterie();
    exploration = {
        depart: depart,
        coupVariante: coupVariante,
        avecErreur: avecErreur,
        coups: []
    };
}


function ajouterCoupLibre(m, fenAvant, fenApres, nbLegaux) {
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
    let precedent = null;
    if (exploration.coups.length > 0) {
        precedent = exploration.coups[exploration.coups.length - 1];
    }
    exploration.coups.push(coup);

    if (exploration.avecErreur && exploration.coups.length === 1) {
        jouerSon('erreur');
    } else {
        jouerSon(sonDuCoup(m.san));
    }
    dessinerPlateauFiche(true);
    dessinerHautFiche();

    // Stockfish classe le coup (une ou deux secondes)
    const explorationDuCoup = exploration;
    analyserCoupEssaye(coup, precedent,
        function () {
            return exploration === explorationDuCoup && exploration.coups.indexOf(coup) !== -1;
        },
        function () {
            if (exploration === explorationDuCoup && exploration.coups[exploration.coups.length - 1] === coup) {
                dessinerPlateauFiche(false);
            }
        });
}


// ◀ : enlève le dernier coup du mode libre (et revient à la variante s'il n'en reste plus)
function annulerCoupLibre() {
    if (!exploration) {
        return;
    }
    if (exploration.coups.length > 0) {
        exploration.coups.pop();
    }
    if (exploration.coups.length === 0) {
        retourVariante();
        return;
    }
    dessinerPlateauFiche(false);
    dessinerHautFiche();
}


// Retour à la variante : on revient où on en était
function retourVariante() {
    if (!exploration) {
        return;
    }
    const e = exploration;
    exploration = null;
    selection = null;
    if (mode === 'entrainement' && entrainement && !entrainement.fini) {
        const attendu = ligne.coups[entrainement.index];
        if (e.avecErreur) {
            entrainement.attendu = attendu;
            entrainement.message = { type: 'indice', texte: 'Retour à la variante. Joue maintenant le coup de la variante : <b>' + echapper(attendu) + '</b> (flèche jaune).' };
        } else {
            entrainement.message = { type: 'bon', texte: 'Retour à la variante : à toi de jouer le coup de la variante.' };
        }
    }
    dessinerPlateauFiche(false);
    dessinerHautFiche();
}


// Le meilleur coup de Stockfish dans la position affichée (ou null s'il n'est pas encore calculé)
function meilleurAffiche() {
    const fen = fenAffichee().fen;
    if (!evaluations[fen] || !evaluations[fen].lignes || evaluations[fen].lignes.length === 0) {
        return null;
    }
    return meilleurCoupDe(fen, evaluations[fen]);
}


// Le bouton « Jouer X » (ou Espace) : joue le coup de la flèche jaune
function jouerMeilleurCoup() {
    if (!exploration && !finDeVariante()) {
        return;
    }
    const meilleur = meilleurAffiche();
    if (!meilleur) {
        return;
    }
    coupDuMoteur = true;
    jouerCoupFiche(meilleur.de, meilleur.a);
    coupDuMoteur = false;
}


function finirLigne() {
    entrainement.fini = true;
    const maitrise = lireMaitrise(fiche.id);
    const avant = maitrise[ligne.cle] || { serie: 0, reussites: 0 };

    let texte = '';
    if (entrainement.erreurs === 0) {
        avant.serie++;
        avant.reussites++;
        if (avant.serie >= SERIE_POUR_MAITRISER) {
            texte = 'Parfait, aucune erreur ! <b>Variante maîtrisée</b> (' + avant.serie + ' fois de suite sans faute).';
        } else {
            texte = 'Parfait, aucune erreur ! Encore <b>' + (SERIE_POUR_MAITRISER - avant.serie) + '</b> fois sans faute pour la maîtriser.';
        }
        jouerSon('succes');
    } else {
        avant.serie = 0;
        texte = 'Ligne terminée avec ' + entrainement.erreurs + ' erreur' + (entrainement.erreurs > 1 ? 's' : '') + '. Recommence : il faut ' + SERIE_POUR_MAITRISER + ' fois de suite sans faute pour la maîtriser.';
        jouerSon('fin');
    }
    maitrise[ligne.cle] = avant;
    ecrireReglage('maitrise-' + fiche.id, maitrise);

    entrainement.message = { type: 'fini', texte: texte };
    dessinerPlateauFiche(false);
    dessinerHautFiche();
    dessinerListeFiche();
}


// La prochaine variante pas encore maîtrisée (dans la liste visible)
function varianteSuivante() {
    const visibles = lignesFiltrees();
    const maitrise = lireMaitrise(fiche.id);
    let position = visibles.indexOf(ligne);
    for (let n = 1; n <= visibles.length; n++) {
        const l = visibles[(position + n) % visibles.length];
        if (!estMaitrisee(maitrise, l.cle)) {
            return l;
        }
    }
    return visibles[(position + 1) % visibles.length];
}


// --- Le dessin de la fiche ---
function dessinerFiche() {
    conteneur.innerHTML = '<div class="page page-fiche' + (mode === 'entrainement' ? ' en-entrainement' : '') + '">'
        + '<div class="grille-fiche">'
        + '<div class="colonne-plateau-fiche">'
        + '<div class="rangee-captures" id="captures-haut"></div>'
        + '<div class="zone-plateau zone-plateau-fiche">'
        + '<div class="barre-eval sans-eval" id="barre-eval-fiche" title="Évaluation de Stockfish"><div class="barre-eval-blanc"></div><span class="barre-eval-texte"></span></div>'
        + '<div class="plateau-cadre"><div class="plateau" id="plateau-fiche"></div></div>'
        + '</div>'
        + '<div class="rangee-captures" id="captures-bas"></div>'
        + '<div class="bulle-coup bulle-plateau" aria-live="polite"></div>'
        + '<div class="controles controles-fiche" id="controles-fiche"></div>'
        + '</div>'
        + '<div class="panneau-fiche carte-verre" id="panneau-fiche">'
        + '<div class="fiche-tete">'
        + '<a href="#/ouvertures/catalogue" class="bouton-retour-fiche" title="Retour au catalogue">' + ICONES.retour + '</a>'
        + '<div><div class="fiche-titre"><span class="pion-' + (fiche.couleur === 'w' ? 'blanc' : 'noir') + '"></span>' + echapper(fiche.nom) + '</div>'
        + '<div class="fiche-sous-titre">' + (fiche.couleur === 'w' ? 'Avec les Blancs' : 'Avec les Noirs') + ' · ' + echapper(fiche.style) + '</div></div>'
        + '</div>'
        + '<div class="onglets-fiche trois">'
        + '<button class="' + (mode === 'comprendre' ? 'actif' : '') + '" data-action-fiche="comprendre">' + ICONES.ampoule + 'Comprendre</button>'
        + '<button class="' + (mode === 'apprendre' ? 'actif' : '') + '" data-action-fiche="apprendre">' + ICONES.livre + 'Variantes</button>'
        + '<button class="' + (mode === 'entrainement' ? 'actif' : '') + '" data-action-fiche="entrainement">' + ICONES.cible + 'S\'entraîner</button>'
        + '</div>'
        + '<div class="bulle-coup bulle-panneau" aria-live="polite"></div>'
        + '<div class="fiche-corps" id="fiche-corps">'
        + '<div id="fiche-haut"></div>'
        + '<div id="fiche-liste"></div>'
        + '</div>'
        + '</div>'
        + '</div>'
        + '</div>';

    const plateau = conteneur.querySelector('#plateau-fiche');
    plateau.addEventListener('pointerdown', surAppuiFiche);

    const onglets = conteneur.querySelectorAll('.onglets-fiche [data-action-fiche]');
    for (let i = 0; i < onglets.length; i++) {
        onglets[i].addEventListener('click', function () {
            faireActionFiche(onglets[i].getAttribute('data-action-fiche'));
        });
    }

    dessinerPlateauFiche(false);
    dessinerHautFiche();
    dessinerListeFiche();
}


// =============================================================
//  La bulle : explique le dernier coup joué
//  (sous l'échiquier sur téléphone, en haut du panneau sur ordinateur)
// =============================================================
function dessinerBulle(pos) {
    const bulles = conteneur.querySelectorAll('.bulle-coup');
    if (bulles.length === 0) {
        return;
    }
    if (exploration) {
        dessinerBulleLibre(bulles, pos);
        return;
    }
    const trait = pos.fen.split(' ')[1];
    const joues = (mode === 'entrainement' && entrainement) ? entrainement.index : indexCoup;

    // 1) La ligne du haut : où on en est
    let etatTexte = '';
    if (mode === 'entrainement') {
        if (entrainement && entrainement.fini) {
            etatTexte = '<span class="point-trait fini"></span>Variante terminée';
        } else if (trait === fiche.couleur) {
            etatTexte = '<span class="point-trait a-toi"></span>À toi : joue le coup de la variante';
        } else {
            etatTexte = '<span class="point-trait"></span>L\'adversaire joue…';
        }
    } else {
        etatTexte = '<span class="point-trait"></span>' + (trait === 'w' ? 'Aux Blancs' : 'Aux Noirs') + ' · coup ' + indexCoup + ' / ' + ligne.coups.length;
    }

    // L'étiquette : théorie, nom de la variante ou suite conseillée (seulement pour les variantes)
    let etiquette = '';
    if (joues > 0 && !ligne.demo) {
        const i = joues - 1;
        if (i === ligne.theorie - 1) {
            etiquette = '<span class="bulle-tag nom">Donne son nom à la variante</span>';
        } else if (i < ligne.theorie) {
            etiquette = '<span class="bulle-tag">Théorie</span>';
        } else {
            etiquette = '<span class="bulle-tag suite">Suite conseillée</span>';
        }
    }

    // 2) Le message de l'entraînement (bien joué, erreur, fini)
    let message = '';
    if (mode === 'entrainement' && entrainement) {
        if (entrainement.message) {
            message = '<div class="message-entrainement ' + entrainement.message.type + '">' + entrainement.message.texte + '</div>';
        } else if (joues === 0) {
            message = '<div class="message-entrainement">' + (fiche.couleur === 'w' ? 'Tu as les Blancs : joue ton premier coup.' : 'Tu as les Noirs : l\'adversaire commence.') + '</div>';
        }
    }

    // 3) L'explication du dernier coup
    let explication = '';
    if (joues === 0) {
        if (mode !== 'entrainement') {
            explication = '<div class="bc-titre"><span class="bulle-coup-nom depart">Départ</span></div>'
                + '<p class="bc-texte">Appuie sur <b>▶</b> (ou la flèche <b>→</b> du clavier) : chaque coup sera expliqué ici. La flèche jaune montre le prochain coup.</p>';
        }
    } else {
        const e = expliquerCoup(ligne.coups, joues - 1, { ouverture: fiche.id, couleurToi: fiche.couleur });
        explication = '<div class="bc-titre">'
            + '<span class="bulle-coup-nom ' + (e.couleur === 'w' ? 'blanc' : 'noir') + '">' + e.numero + echapper(e.san) + '</span>'
            + '<span class="bc-qui ' + (e.toi ? 'toi' : '') + '">' + (e.toi ? 'Toi' : 'L\'adversaire') + '</span>'
            + (e.mat ? '<span class="bulle-tag mat">Mat</span>' : '')
            + '</div>'
            + '<p class="bc-texte">' + echapper(e.texte) + '</p>';
    }

    // 4) Variante finie : le meilleur coup suivant (pour continuer la partie)
    let suite = '';
    if (finDeVariante() && !new Chess(pos.fen).isGameOver()) {
        const meilleur = meilleurAffiche();
        let qui = 'de l\'adversaire';
        if (trait === fiche.couleur) {
            qui = 'pour toi';
        }
        if (meilleur) {
            suite = '<p class="bc-meilleur"><span class="pastille-jaune"></span>Variante finie. Meilleur coup ' + qui + ' maintenant : <b>'
                + echapper(meilleur.san) + '</b> (flèche jaune). Joue-le pour continuer la partie.</p>';
        } else {
            suite = '<p class="bc-meilleur calcul">Variante finie. Stockfish cherche le meilleur coup suivant…</p>';
        }
    }

    const html = '<div class="bulle-etat">' + etatTexte + etiquette + '</div>'
        + message
        + suite
        + '<div class="bulle-contenu">' + explication + '</div>';

    remplirBulles(bulles, html, mode + '|' + coupsAffiches().join(' '));
}


// Met le texte dans les bulles. Si c'est toujours le même coup
// (ex. Stockfish vient de finir), pas d'animation et on garde le défilement.
function remplirBulles(bulles, html, cle) {
    for (let i = 0; i < bulles.length; i++) {
        const meme = bulles[i].getAttribute('data-cle') === cle;
        if (meme && bulles[i].getAttribute('data-html') === html) {
            continue;
        }
        const defilement = bulles[i].scrollTop;
        bulles[i].classList.toggle('meme-coup', meme);
        bulles[i].innerHTML = html;
        bulles[i].setAttribute('data-cle', cle);
        bulles[i].setAttribute('data-html', html);
        bulles[i].scrollTop = meme ? defilement : 0;
    }
}


// La bulle du mode libre : ce que la variante voulait, ton coup expliqué,
// l'avis de Stockfish et le meilleur coup maintenant
function dessinerBulleLibre(bulles, pos) {
    const liste = coupsAffiches();
    const jeu = new Chess(pos.fen);
    const trait = jeu.turn();
    const dernier = dernierCoupLibre();

    const etat = '<span class="point-trait libre"></span><span>Mode libre<span class="cache-telephone"> · tu joues les deux camps</span></span>'
        + '<span class="bulle-tag libre">Hors variante</span>';

    // Ce que la variante voulait
    let rappel = '';
    if (exploration.coupVariante) {
        rappel = 'Le coup de la variante : <b>' + numeroDuCoupTexte(exploration.depart) + echapper(exploration.coupVariante) + '</b>'
            + (exploration.avecErreur ? ' · pour l\'entraînement, ça compte comme une erreur.' : '.')
            + ' <b>Annuler</b> = revenir en arrière.';
    } else {
        rappel = 'La variante est finie : tu joues librement. <b>Annuler</b> revient en arrière.';
    }
    const message = '<div class="message-entrainement libre">' + rappel + '</div>';

    let contenu = '';
    if (!dernier) {
        contenu = '<p class="bc-texte">Joue n\'importe quel coup, pour les deux camps. Stockfish te dit s\'il est bon, et la flèche jaune montre le meilleur coup.</p>';
    } else {
        const e = expliquerCoup(liste, liste.length - 1, { ouverture: fiche.id, couleurToi: fiche.couleur });

        // L'avis de Stockfish sur le coup
        let verdict = '';
        if (dernier.enCours) {
            verdict = '<span class="bc-verdict calcul">Stockfish réfléchit…</span>';
        } else if (dernier.categorie && CATEGORIES[dernier.categorie]) {
            const c = CATEGORIES[dernier.categorie];
            verdict = '<span class="bc-verdict" style="--couleur-verdict:' + c.couleur + '">' + iconeCategorie(dernier.categorie, 18) + echapper(c.nom) + '</span>';
        }

        contenu = '<div class="bc-titre">'
            + '<span class="bulle-coup-nom ' + (e.couleur === 'w' ? 'blanc' : 'noir') + '">' + e.numero + echapper(e.san) + '</span>'
            + '<span class="bc-qui ' + (e.toi ? 'toi' : '') + '">' + (e.toi ? 'Toi' : 'L\'adversaire') + '</span>'
            + verdict
            + (e.mat ? '<span class="bulle-tag mat">Mat</span>' : '')
            + '</div>';

        // Le meilleur coup maintenant (la flèche jaune) : juste sous le coup, pour le voir tout de suite
        if (!jeu.isGameOver()) {
            const meilleur = meilleurAffiche();
            if (meilleur) {
                contenu = contenu + '<p class="bc-meilleur"><span class="pastille-jaune"></span>Meilleur coup maintenant pour les ' + (trait === 'w' ? 'Blancs' : 'Noirs')
                    + ' : <b>' + echapper(meilleur.san) + '</b> (flèche jaune)</p>';
            } else {
                contenu = contenu + '<p class="bc-meilleur calcul">Stockfish cherche le meilleur coup…</p>';
            }
        }

        contenu = contenu + '<p class="bc-texte">' + echapper(e.texte) + '</p>';
        if (!dernier.enCours && dernier.explication) {
            contenu = contenu + '<p class="bc-stockfish">' + echapper(dernier.explication) + '</p>';
        }
    }

    const html = '<div class="bulle-etat">' + etat + '</div>'
        + message
        + '<div class="bulle-contenu">' + contenu + '</div>';
    remplirBulles(bulles, html, 'libre|' + liste.join(' '));
}


function fenAffichee() {
    const liste = coupsAffiches();
    return positionApres(liste, liste.length);
}


function dessinerPlateauFiche(animer) {
    const plateau = conteneur.querySelector('#plateau-fiche');
    if (!plateau) {
        return;
    }
    const racine = conteneur.querySelector('.page-fiche');
    if (racine) {
        racine.classList.toggle('en-exploration', exploration !== null);
        racine.classList.toggle('en-fin-variante', finDeVariante());
    }

    const pos = fenAffichee();
    const options = { fen: pos.fen, orientation: fiche.couleur };

    // Stockfish évalue la position (pour la barre et la flèche jaune du mode libre)
    demanderEvaluation(pos.fen);

    if (pos.dernier) {
        options.de = pos.dernier.from;
        options.a = pos.dernier.to;
        if (animer) {
            options.animer = { de: pos.dernier.from, a: pos.dernier.to, prise: pos.dernier.captured ? (pos.dernier.color === 'w' ? 'b' : 'w') + pos.dernier.captured.toUpperCase() : null };
        }
    }

    if (exploration) {
        // Mode libre : la pastille du dernier coup, la flèche verte (ce qu'il fallait jouer)
        // et la flèche jaune (le meilleur coup maintenant)
        const dernier = dernierCoupLibre();
        if (dernier && !dernier.enCours && dernier.categorie) {
            options.categorie = dernier.categorie;
            const bonnes = ['meilleur', 'brillant', 'genial', 'theorie', 'force'];
            if (bonnes.indexOf(dernier.categorie) === -1 && dernier.meilleurUci) {
                options.fleche = { de: dernier.meilleurUci.slice(0, 2), a: dernier.meilleurUci.slice(2, 4) };
            }
        }
        if (dernier) {
            const meilleur = meilleurAffiche();
            if (meilleur) {
                options.flecheProchain = { de: meilleur.de, a: meilleur.a };
            }
        }
    } else if (finDeVariante()) {
        // La variante est finie : la flèche jaune montre le meilleur coup de Stockfish
        const meilleur = meilleurAffiche();
        if (meilleur) {
            options.flecheProchain = { de: meilleur.de, a: meilleur.a };
        }
    } else if (mode !== 'entrainement') {
        // La flèche jaune : le coup suivant de la ligne
        if (indexCoup < ligne.coups.length) {
            const jeu = new Chess(pos.fen);
            const suivant = jeu.move(ligne.coups[indexCoup]);
            options.flecheProchain = { de: suivant.from, a: suivant.to };
        }
    } else if (entrainement && entrainement.attendu) {
        // À l'entraînement : le bon coup (après une erreur ou un indice)
        const jeu = new Chess(pos.fen);
        try {
            const attendu = jeu.move(entrainement.attendu);
            options.flecheProchain = { de: attendu.from, a: attendu.to };
        } catch (erreur) {
            // rien
        }
    }

    if (selection) {
        options.selection = selection;
        options.cibles = ciblesDe(selection, pos.fen);
        options.enTrainDeGlisser = glisse !== null;
        options.fleche = null;
        options.flecheProchain = null;
    }

    dessinerEchiquier(plateau, options);

    // La barre d'évaluation (Stockfish)
    mettreAJourBarreFiche(pos.fen);

    // Les pièces capturées : l'adversaire en haut, toi en bas (comme sur chess.com)
    dessinerCaptures(pos.fen);

    // La bulle : ce qui vient de se passer, expliqué
    dessinerBulle(pos);

    // Sous l'échiquier : les boutons
    const controles = conteneur.querySelector('#controles-fiche');
    if (controles) {
        controles.classList.remove('trois-boutons');
        if (exploration) {
            // Mode libre : annuler, jouer le coup de Stockfish, revenir à la variante
            const meilleur = meilleurAffiche();
            let texteMeilleur = 'Stockfish…';
            if (meilleur) {
                texteMeilleur = 'Jouer ' + meilleur.san;
            }
            controles.classList.add('trois-boutons');
            controles.innerHTML = '<button class="bouton-pied" data-action-fiche="annuler-libre" title="Annuler le dernier coup (←)">' + ICONES.precedent + '<span>Annuler</span></button>'
                + '<button class="bouton-pied bouton-pied-jaune" data-action-fiche="jouer-meilleur" title="Jouer le coup de la flèche jaune (Espace)"' + (meilleur ? '' : ' disabled') + '>' + ICONES.eclair + '<span>' + echapper(texteMeilleur) + '</span></button>'
                + '<button class="bouton-pied bouton-pied-fort" data-action-fiche="retour-variante" title="Revenir à la variante">' + ICONES.livre + '<span>Variante</span></button>';
        } else if (mode !== 'entrainement' && indexCoup >= ligne.coups.length && ligne.coups.length > 0) {
            // Fin de la variante : on peut continuer avec le meilleur coup
            controles.innerHTML = '<button class="bouton-rond" data-aller-fiche="debut" title="Début">' + ICONES.debut + '</button>'
                + '<button class="bouton-rond bouton-rond-grand" data-aller-fiche="precedent" title="Coup précédent (←)">' + ICONES.precedent + '</button>'
                + boutonContinuer();
        } else if (mode !== 'entrainement') {
            const total = ligne.coups.length;
            controles.innerHTML = '<button class="bouton-rond" data-aller-fiche="debut" title="Début"' + (indexCoup === 0 ? ' disabled' : '') + '>' + ICONES.debut + '</button>'
                + '<button class="bouton-rond bouton-rond-grand" data-aller-fiche="precedent" title="Coup précédent (←)"' + (indexCoup === 0 ? ' disabled' : '') + '>' + ICONES.precedent + '</button>'
                + '<button class="bouton-rond bouton-rond-grand" data-aller-fiche="suivant" title="Coup suivant (→)"' + (indexCoup >= total ? ' disabled' : '') + '>' + ICONES.suivant + '</button>'
                + '<button class="bouton-rond" data-aller-fiche="fin" title="Fin"' + (indexCoup >= total ? ' disabled' : '') + '>' + ICONES.fin + '</button>';
        } else if (entrainement && entrainement.fini) {
            controles.classList.add('trois-boutons');
            controles.innerHTML = '<button class="bouton-pied" data-action-fiche="recommencer">' + ICONES.reessayer + '<span><span class="texte-long">Recommencer</span><span class="texte-court">Refaire</span></span></button>'
                + boutonContinuer()
                + (ligne.demo
                    ? '<button class="bouton-pied bouton-pied-fort" data-action-fiche="comprendre">' + ICONES.ampoule + '<span><span class="texte-long">Retour à Comprendre</span><span class="texte-court">Comprendre</span></span></button>'
                    : '<button class="bouton-pied bouton-pied-fort" data-action-fiche="suivante">' + ICONES.suivant + '<span><span class="texte-long">Variante suivante</span><span class="texte-court">Suivante</span></span></button>');
        } else {
            const aToi = pos.fen.split(' ')[1] === fiche.couleur && !minuterie;
            controles.classList.add('trois-boutons');
            controles.innerHTML = '<button class="bouton-pied" data-action-fiche="indice"' + (entrainement && !entrainement.attendu && aToi ? '' : ' disabled') + '>' + ICONES.etoile + '<span>Indice</span></button>'
                + '<button class="bouton-pied" data-action-fiche="explorer" title="Jouer librement pour tester, sans erreur"' + (aToi ? '' : ' disabled') + '>' + ICONES.loupe + '<span>Mode libre</span></button>'
                + '<button class="bouton-pied" data-action-fiche="recommencer">' + ICONES.reessayer + '<span><span class="texte-long">Recommencer</span><span class="texte-court">Refaire</span></span></button>';
        }
        brancherControlesFiche(controles);
    }
}


// Les deux rangées de pièces capturées (avec le « +N » de celui qui a plus de matériel)
function dessinerCaptures(fen) {
    const haut = conteneur.querySelector('#captures-haut');
    const bas = conteneur.querySelector('#captures-bas');
    if (!haut || !bas) {
        return;
    }
    let couleurAdversaire = 'w';
    if (fiche.couleur === 'w') {
        couleurAdversaire = 'b';
    }
    haut.innerHTML = '<span class="qui-captures"><span class="carre-couleur carre-' + couleurAdversaire + '"></span>Adversaire</span>'
        + htmlCaptures(fen, couleurAdversaire);
    bas.innerHTML = '<span class="qui-captures toi"><span class="carre-couleur carre-' + fiche.couleur + '"></span>Toi</span>'
        + htmlCaptures(fen, fiche.couleur);
}


// Vrai quand la variante est finie (entraînement réussi ou dernier coup affiché) :
// on montre alors le meilleur coup suivant, pour continuer la partie
function finDeVariante() {
    if (!ligne || exploration) {
        return false;
    }
    if (mode === 'entrainement') {
        return entrainement !== null && entrainement.fini;
    }
    return indexCoup >= ligne.coups.length;
}


// Le bouton jaune « Jouer X » de la fin de variante (le meilleur coup de Stockfish)
function boutonContinuer() {
    const meilleur = meilleurAffiche();
    const jeu = new Chess(fenAffichee().fen);
    if (jeu.isGameOver()) {
        return '';
    }
    let texte = 'Stockfish…';
    if (meilleur) {
        texte = 'Jouer ' + meilleur.san;
    }
    return '<button class="bouton-pied bouton-pied-jaune" data-action-fiche="jouer-meilleur" title="Continuer la partie avec le meilleur coup (Espace)"' + (meilleur ? '' : ' disabled') + '>'
        + ICONES.eclair + '<span>' + echapper(texte) + '</span></button>';
}


// Le dernier coup joué en mode libre (ou null)
function dernierCoupLibre() {
    if (!exploration || exploration.coups.length === 0) {
        return null;
    }
    return exploration.coups[exploration.coups.length - 1];
}


// Demande à Stockfish d'évaluer une position (si ce n'est pas déjà fait)
function demanderEvaluation(fen) {
    if (evaluations[fen]) {
        return;
    }
    let pendantLAppel = true;
    evaluerPourAffichage(fen, function (resultat) {
        evaluations[fen] = resultat;
        if (pendantLAppel) {
            return;     // c'était déjà en mémoire : la suite du dessin s'en sert tout de suite
        }
        if (!ligne || page !== 'fiche' || !conteneur.querySelector('#plateau-fiche') || fenAffichee().fen !== fen) {
            return;     // on a changé de position entre-temps
        }
        if (exploration || finDeVariante()) {
            dessinerPlateauFiche(false);        // la flèche jaune et le bouton « Jouer X »
        } else {
            mettreAJourBarreFiche(fen);
        }
    });
    pendantLAppel = false;
}


// La barre d'évaluation à gauche de l'échiquier
function mettreAJourBarreFiche(fen) {
    const barre = conteneur.querySelector('#barre-eval-fiche');
    if (!barre) {
        return;
    }
    const evaluation = evaluations[fen];
    if (!evaluation || !evaluation.ev) {
        barre.classList.add('en-calcul');       // on garde l'ancienne valeur, grisée
        return;
    }
    const blancs = chancesBlancs(evaluation.ev);
    barre.classList.remove('sans-eval');
    barre.classList.remove('en-calcul');
    barre.classList.toggle('inversee', fiche.couleur === 'b');
    barre.querySelector('.barre-eval-blanc').style.height = blancs + '%';
    const texte = barre.querySelector('.barre-eval-texte');
    texte.textContent = texteEval(evaluation.ev).replace('+', '');
    texte.classList.toggle('cote-blanc', blancs >= 50);
    barre.setAttribute('title', 'Stockfish : ' + texteEval(evaluation.ev) + ' (pour les Blancs)');
}


function brancherControlesFiche(zone) {
    const boutons = zone.querySelectorAll('[data-aller-fiche]');
    for (let i = 0; i < boutons.length; i++) {
        boutons[i].addEventListener('click', function () {
            const action = boutons[i].getAttribute('data-aller-fiche');
            if (action === 'debut') {
                allerAuCoup(0);
            } else if (action === 'precedent') {
                allerAuCoup(indexCoup - 1);
            } else if (action === 'suivant') {
                allerAuCoup(indexCoup + 1);
            } else {
                allerAuCoup(ligne.coups.length);
            }
        });
    }
    const actions = zone.querySelectorAll('[data-action-fiche]');
    for (let i = 0; i < actions.length; i++) {
        actions[i].addEventListener('click', function () {
            faireActionFiche(actions[i].getAttribute('data-action-fiche'));
        });
    }
}


function faireActionFiche(action) {
    // Le mode libre
    if (action === 'annuler-libre') {
        annulerCoupLibre();
        return;
    }
    if (action === 'jouer-meilleur') {
        jouerMeilleurCoup();
        return;
    }
    if (action === 'retour-variante') {
        retourVariante();
        return;
    }
    if (action === 'explorer' && entrainement && !entrainement.fini && !exploration) {
        commencerExploration(entrainement.index, ligne.coups[entrainement.index], false);
        entrainement.attendu = null;
        dessinerPlateauFiche(false);
        dessinerHautFiche();
        return;
    }
    if (action === 'indice' && entrainement && !entrainement.fini) {
        entrainement.attendu = ligne.coups[entrainement.index];
        entrainement.erreurs++;
        entrainement.message = { type: 'indice', texte: 'Le bon coup est montré par la flèche jaune (un indice compte comme une erreur).' };
        dessinerPlateauFiche(false);
        dessinerHautFiche();
        return;
    }
    if (action === 'recommencer') {
        commencerEntrainement();
        return;
    }
    if (action === 'suivante') {
        choisirLigne(varianteSuivante());
        mode = 'entrainement';
        commencerEntrainement();
        return;
    }
    if (action === 'apprendre') {
        arreterMinuterie();
        mode = 'apprendre';
        selection = null;
        exploration = null;
        // Si l'échiquier montrait un exemple de « Comprendre », on revient aux variantes
        if (lignes.indexOf(ligne) === -1) {
            choisirLigne(lignes[0]);
        }
        dessinerFiche();
        return;
    }
    if (action === 'comprendre') {
        arreterMinuterie();
        mode = 'comprendre';
        selection = null;
        exploration = null;
        if (!demoActive) {
            montrerDemo('base');
        }
        dessinerFiche();
        return;
    }
    if (action === 'entrainement') {
        mode = 'entrainement';
        commencerEntrainement();
    }
}


// Les coups de la variante, en étiquettes : la théorie, puis la suite conseillée
function etiquettesCoups() {
    let html = '';
    for (let i = 0; i < ligne.coups.length; i++) {
        let numero = '';
        if (i % 2 === 0) {
            numero = (i / 2 + 1) + '.';
        }
        const estMonCoup = (i % 2 === 0 ? 'w' : 'b') === fiche.couleur;
        let classe = 'etiquette-coup-fiche';
        if (i === indexCoup - 1 && mode !== 'entrainement') {
            classe = classe + ' actif';
        }
        if (estMonCoup) {
            classe = classe + ' a-moi';
        }
        if (i >= ligne.theorie) {
            classe = classe + ' suite';
        }
        if (i === ligne.theorie && i > 0) {
            html = html + '<span class="separateur-suite">puis</span>';
        }
        html = html + '<button class="' + classe + '" data-coup-fiche="' + (i + 1) + '">' + numero + echapper(ligne.coups[i]) + '</button>';
    }
    return html;
}


// Le haut du panneau : la variante choisie (ou l'entraînement)
function dessinerHautFiche() {
    const zone = conteneur.querySelector('#fiche-haut');
    if (!zone) {
        return;
    }
    if (mode === 'comprendre') {
        dessinerComprendre(zone);
        return;
    }
    const maitrise = lireMaitrise(fiche.id);
    const etatLigne = maitrise[ligne.cle] || { serie: 0, reussites: 0 };
    const maitrisee = etatLigne.serie >= SERIE_POUR_MAITRISER;

    // Le nom officiel (anglais) en petit, si différent
    let nomOfficiel = '';
    if (ligne.nomEn && ligne.nomEn !== ligne.nomFr) {
        nomOfficiel = '<span class="blc-nom-en">' + echapper(ligne.nomEn) + '</span>';
    }

    // Qui choisit la variante, et avec quel coup
    let choix = '';
    if (ligne.si) {
        choix = '<p class="blc-si">' + echapper(ligne.si) + '</p>';
    } else {
        const qui = quiChoisit(ligne);
        const coupNom = texteCoups(ligne.coups, ligne.theorie - 1, ligne.theorie);
        choix = '<p class="blc-si">' + (qui === 'toi' ? 'Ton choix : ' : 'Quand l\'adversaire joue ') + '<b>' + echapper(coupNom) + '</b></p>';
    }

    let progres = '<span class="progres-ligne">' + ICONES.cible + 'Sans faute : <b>' + Math.min(etatLigne.serie, SERIE_POUR_MAITRISER) + ' / ' + SERIE_POUR_MAITRISER + '</b></span>';
    if (maitrisee) {
        progres = '<span class="progres-ligne fait">' + ICONES.coche + '<b>Maîtrisée</b></span>';
    }

    let legende = '';
    if (ligne.theorie < ligne.coups.length) {
        legende = '<p class="legende-suite"><span class="ex-theorie">1.e4</span> la variante (théorie) · <span class="ex-suite">Nf3</span> la suite conseillée'
            + (ligne.suite === 'stockfish' ? ' par Stockfish' : '') + '</p>';
    }

    let html = '<div class="bloc-ligne-choisie">'
        + '<div class="blc-tete"><span class="fleche-jaune"></span><div class="blc-noms"><b>' + echapper(ligne.titre) + '</b>' + nomOfficiel + '</div></div>'
        + choix
        + '<div class="etiquettes-coups-fiche">' + etiquettesCoups() + '</div>'
        + legende
        + (ligne.idee ? '<p class="blc-idee">' + echapper(ligne.idee) + '</p>' : '')
        + '<div class="blc-pied">' + progres
        + (mode === 'apprendre' ? '<button class="bouton-entrainer" data-action-fiche="entrainement">' + ICONES.cible + 'M\'entraîner sur cette variante</button>' : '')
        + '</div>'
        + '</div>';

    zone.innerHTML = html;

    const actions = zone.querySelectorAll('[data-action-fiche]');
    for (let i = 0; i < actions.length; i++) {
        actions[i].addEventListener('click', function () {
            faireActionFiche(actions[i].getAttribute('data-action-fiche'));
        });
    }
    const etiquettes = zone.querySelectorAll('[data-coup-fiche]');
    for (let i = 0; i < etiquettes.length; i++) {
        etiquettes[i].addEventListener('click', function () {
            if (mode === 'entrainement') {
                return;
            }
            exploration = null;
            indexCoup = parseInt(etiquettes[i].getAttribute('data-coup-fiche'));
            dessinerPlateauFiche(false);
            dessinerHautFiche();
        });
    }
}


// =============================================================
//  L'onglet « Comprendre » : la théorie pratique
// =============================================================

// Retrouve un exemple de « Comprendre » par son nom ('base', 'autre-2', 'punir-0', 'eviter-1', 'eviter-1-bonne')
function trouverDemo(id) {
    const c = COMPRENDRE[fiche.id];
    if (!c) {
        return null;
    }
    if (id === 'base') {
        return { titre: c.base.titreLigne, coups: c.base.ligne, depart: c.base.ligne.split(' ').length };
    }
    const morceaux = id.split('-');
    const numero = parseInt(morceaux[1]);
    if (morceaux[0] === 'autre') {
        const a = c.autres[numero];
        return { titre: 'Contre ' + a.si, coups: a.ligne, depart: 0 };
    }
    if (morceaux[0] === 'punir') {
        const p = c.punir[numero];
        return { titre: p.titre, coups: p.ligne, depart: p.depart };
    }
    if (morceaux[0] === 'eviter') {
        const e = c.eviter[numero];
        if (morceaux[2] === 'bonne') {
            return { titre: 'La bonne ligne · ' + e.titre, coups: e.bonneLigne, depart: e.depart };
        }
        return { titre: e.titre, coups: e.ligne, depart: e.depart };
    }
    return null;
}


// Une ligne « exemple » au même format que les variantes
function ligneDeDemo(id, demo) {
    const coups = demo.coups.split(' ');
    return {
        cle: 'c:' + demo.coups,
        essentielle: true,
        demo: id,
        nomFr: demo.titre,
        nomEn: '',
        groupe: 'Comprendre',
        titre: demo.titre,
        coups: coups,
        theorie: coups.length,
        suite: 'catalogue',
        si: '',
        idee: ''
    };
}


// Montre un exemple sur l'échiquier
function montrerDemo(id) {
    const demo = trouverDemo(id);
    if (!demo || !demo.coups) {
        return;
    }
    demoActive = id;
    exploration = null;
    ligne = ligneDeDemo(id, demo);
    indexCoup = Math.min(demo.depart || 0, ligne.coups.length);
}


// Les boutons d'un exemple : Voir (et S'entraîner)
function boutonsDemo(id, texteVoir, idEntrainement) {
    let html = '<div class="boutons-demo">'
        + '<button class="bouton-demo' + (demoActive === id ? ' actif' : '') + '" data-demo="' + id + '">' + ICONES.oeil + texteVoir + '</button>';
    if (idEntrainement) {
        html = html + '<button class="bouton-demo fort" data-entrainer-demo="' + idEntrainement + '">' + ICONES.cible + 'S\'entraîner</button>';
    }
    html = html + '</div>';
    // L'exemple choisi : ses coups, cliquables
    if (demoActive === id || demoActive === idEntrainement) {
        html = html + '<div class="etiquettes-coups-fiche demo">' + etiquettesCoups() + '</div>';
    }
    return html;
}


function dessinerComprendre(zone) {
    const corps = conteneur.querySelector('#fiche-corps');
    const defilement = corps ? corps.scrollTop : 0;
    const c = COMPRENDRE[fiche.id];
    if (!c) {
        zone.innerHTML = '<p class="discret">Pas encore de théorie pratique pour cette ouverture.</p>';
        return;
    }

    let html = '<div class="comprendre">';

    // 1) La base
    html = html + '<section class="bloc-comp">'
        + '<h3><span class="num-comp">1</span>La base à retenir</h3><ul class="points-comp">';
    for (let i = 0; i < c.base.points.length; i++) {
        html = html + '<li>' + echapper(c.base.points[i]) + '</li>';
    }
    html = html + '</ul>' + boutonsDemo('base', echapper(c.base.titreLigne), null) + '</section>';

    // 2) Si l'adversaire commence autrement
    html = html + '<section class="bloc-comp">'
        + '<h3><span class="num-comp">2</span>' + (fiche.couleur === 'b' ? 'Si l\'adversaire commence autrement' : 'Si les Noirs répondent autre chose') + '</h3>';
    for (let i = 0; i < c.autres.length; i++) {
        const a = c.autres[i];
        html = html + '<div class="ligne-autre">'
            + '<div class="la-si">' + echapper(a.si) + '</div>'
            + '<div class="la-faire">' + echapper(a.faire) + (a.ligne ? boutonsDemo('autre-' + i, 'Voir', null) : '') + '</div>'
            + '</div>';
    }
    html = html + '</section>';

    // 3) Le plan
    html = html + '<section class="bloc-comp">'
        + '<h3><span class="num-comp">3</span>Le plan pour la suite de la partie</h3><ul class="points-comp">';
    for (let i = 0; i < c.plan.length; i++) {
        html = html + '<li>' + echapper(c.plan[i]) + '</li>';
    }
    html = html + '</ul></section>';

    // 4) Ton style
    html = html + '<section class="bloc-comp ton-style">'
        + '<h3><span class="num-comp">4</span>Ton style dans cette ouverture</h3>'
        + '<p class="rappel-style">Ton style : tu prends le centre, tu roques d\'un côté, tu gardes les pions devant ton roi et tu pousses ceux de l\'autre côté pour attaquer.</p>'
        + '<ul class="points-comp">';
    for (let i = 0; i < c.style.length; i++) {
        html = html + '<li>' + echapper(c.style[i]) + '</li>';
    }
    html = html + '</ul></section>';

    // 5) Punir les erreurs de l'adversaire
    html = html + '<section class="bloc-comp">'
        + '<h3><span class="num-comp">5</span>Punir les erreurs de l\'adversaire</h3>';
    for (let i = 0; i < c.punir.length; i++) {
        const p = c.punir[i];
        html = html + '<div class="carte-comp bonne">'
            + '<b>' + echapper(p.titre) + '</b><p>' + echapper(p.texte) + '</p>'
            + boutonsDemo('punir-' + i, 'Voir', 'punir-' + i)
            + '</div>';
    }
    html = html + '</section>';

    // 6) Les pièges à éviter
    html = html + '<section class="bloc-comp">'
        + '<h3><span class="num-comp">6</span>Les pièges à éviter</h3>';
    for (let i = 0; i < c.eviter.length; i++) {
        const e = c.eviter[i];
        html = html + '<div class="carte-comp danger">'
            + '<b>' + echapper(e.titre) + '</b><p>' + echapper(e.texte) + '</p>'
            + (e.ligne ? boutonsDemo('eviter-' + i, 'Voir le piège', e.bonneLigne ? 'eviter-' + i + '-bonne' : null) : '')
            + '</div>';
    }
    html = html + '</section></div>';

    zone.innerHTML = html;
    if (corps) {
        corps.scrollTop = defilement;
    }

    // Voir un exemple sur l'échiquier
    const voirs = zone.querySelectorAll('[data-demo]');
    for (let i = 0; i < voirs.length; i++) {
        voirs[i].addEventListener('click', function () {
            montrerDemo(voirs[i].getAttribute('data-demo'));
            dessinerPlateauFiche(false);
            dessinerHautFiche();
            if (window.innerWidth <= 1020) {
                conteneur.querySelector('.colonne-plateau-fiche').scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    // S'entraîner sur un exemple (la punition, ou la bonne ligne d'un piège)
    const entrainer = zone.querySelectorAll('[data-entrainer-demo]');
    for (let i = 0; i < entrainer.length; i++) {
        entrainer[i].addEventListener('click', function () {
            montrerDemo(entrainer[i].getAttribute('data-entrainer-demo'));
            mode = 'entrainement';
            commencerEntrainement();
            if (window.innerWidth <= 1020) {
                conteneur.querySelector('.colonne-plateau-fiche').scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    const etiquettes = zone.querySelectorAll('[data-coup-fiche]');
    for (let i = 0; i < etiquettes.length; i++) {
        etiquettes[i].addEventListener('click', function () {
            exploration = null;
            indexCoup = parseInt(etiquettes[i].getAttribute('data-coup-fiche'));
            dessinerPlateauFiche(false);
            dessinerHautFiche();
        });
    }
}


// Les variantes qui correspondent à la recherche
function lignesFiltrees() {
    if (!recherche) {
        return lignes;
    }
    const mots = recherche.toLowerCase().split(' ');
    const resultat = [];
    for (let i = 0; i < lignes.length; i++) {
        const l = lignes[i];
        const texte = (l.titre + ' ' + l.nomEn + ' ' + l.coups.slice(0, l.theorie).join(' ')).toLowerCase();
        let ok = true;
        for (let k = 0; k < mots.length; k++) {
            if (mots[k] && texte.indexOf(mots[k]) === -1) {
                ok = false;
            }
        }
        if (ok) {
            resultat.push(l);
        }
    }
    return resultat;
}


// Une variante dans la liste
function elementLigne(l, maitrise) {
    const etatLigne = maitrise[l.cle];
    let badge = '<span class="badge-ligne"></span>';
    if (etatLigne && etatLigne.serie >= SERIE_POUR_MAITRISER) {
        badge = '<span class="badge-ligne fait" title="Maîtrisée">' + ICONES.coche + '</span>';
    } else if (etatLigne && etatLigne.serie > 0) {
        badge = '<span class="badge-ligne en-cours" title="Sans faute de suite">' + etatLigne.serie + '/' + SERIE_POUR_MAITRISER + '</span>';
    }

    let sous = '';
    if (l.essentielle) {
        sous = l.si;
    } else {
        const qui = quiChoisit(l);
        sous = texteCoups(l.coups, Math.max(0, l.theorie - 3), l.theorie) + (qui === 'toi' ? ' · ton choix' : ' · choix adverse');
    }

    let titre = l.titre;
    if (!l.essentielle && l.sousTitre) {
        titre = l.sousTitre;
    }

    return '<button class="variante-fiche' + (l === ligne ? ' actif' : '') + '" data-cle="' + echapper(l.cle) + '">'
        + badge
        + '<span class="vf-textes"><span class="vf-nom">' + echapper(titre) + '</span>'
        + '<span class="vf-si">' + echapper(sous) + '</span></span>'
        + '</button>';
}


// La liste des variantes : la recherche, les essentielles, puis toutes par groupe
function dessinerListeFiche() {
    const zone = conteneur.querySelector('#fiche-liste');
    if (!zone) {
        return;
    }
    if (mode === 'comprendre') {
        zone.innerHTML = '';
        return;
    }
    const corps = conteneur.querySelector('#fiche-corps');
    const defilement = corps ? corps.scrollTop : 0;
    const maitrise = lireMaitrise(fiche.id);
    const visibles = lignesFiltrees();

    // On range par groupe (dans l'ordre d'arrivée)
    const ordre = [];
    const groupes = {};
    for (let i = 0; i < visibles.length; i++) {
        const l = visibles[i];
        if (!groupes[l.groupe]) {
            groupes[l.groupe] = [];
            ordre.push(l.groupe);
        }
        groupes[l.groupe].push(l);
    }
    // Les gros groupes (les plus importants) d'abord, les essentielles toujours en premier
    ordre.sort(function (a, b) {
        if (a === 'Les essentielles') {
            return -1;
        }
        if (b === 'Les essentielles') {
            return 1;
        }
        return groupes[b].length - groupes[a].length;
    });

    let total = 0;
    let faites = 0;
    for (let i = 0; i < lignes.length; i++) {
        if (!lignes[i].essentielle) {
            total++;
            if (estMaitrisee(maitrise, lignes[i].cle)) {
                faites++;
            }
        }
    }

    let html = '<div class="tete-liste-fiche">'
        + '<div class="titre-liste-variantes">Toutes les variantes <span class="discret">· ' + (chargementLignes ? 'chargement…' : total + ' variantes · ' + faites + ' maîtrisées') + '</span></div>'
        + '<label class="recherche-variante">' + ICONES.loupe + '<input type="search" id="recherche-variante" placeholder="Chercher (ex. Winawer, avance, Nc3…)" value="' + echapper(recherche) + '"></label>'
        + '</div>';

    for (let g = 0; g < ordre.length; g++) {
        const nom = ordre[g];
        const liste = groupes[nom];
        let faitesGroupe = 0;
        for (let i = 0; i < liste.length; i++) {
            if (estMaitrisee(maitrise, liste[i].cle)) {
                faitesGroupe++;
            }
        }
        const contientLaLigne = liste.indexOf(ligne) !== -1;
        const ouvert = nom === 'Les essentielles' || recherche !== '' || groupesOuverts[nom] === true || (groupesOuverts[nom] === undefined && contientLaLigne);

        html = html + '<div class="groupe-variantes' + (ouvert ? ' ouvert' : '') + (nom === 'Les essentielles' ? ' essentielles' : '') + '">'
            + '<button class="tete-groupe" data-groupe="' + echapper(nom) + '">'
            + '<span class="chevron">' + ICONES.suivant + '</span>'
            + (nom === 'Les essentielles' ? '<span class="etoile-groupe">' + ICONES.etoile + '</span>' : '')
            + '<span class="tg-nom">' + echapper(nom) + '</span>'
            + '<span class="tg-compte">' + (faitesGroupe > 0 ? '<b>' + faitesGroupe + '</b>/' : '') + liste.length + '</span>'
            + '</button>';
        if (ouvert) {
            html = html + '<div class="liste-variantes-fiche">';
            for (let i = 0; i < liste.length; i++) {
                html = html + elementLigne(liste[i], maitrise);
            }
            html = html + '</div>';
        }
        html = html + '</div>';
    }

    if (visibles.length === 0) {
        html = html + '<p class="discret vide-recherche">Aucune variante ne correspond à « ' + echapper(recherche) + ' ».</p>';
    }

    zone.innerHTML = html;
    if (corps) {
        corps.scrollTop = defilement;
    }

    // La recherche
    const champ = zone.querySelector('#recherche-variante');
    champ.addEventListener('input', function () {
        recherche = champ.value.trim();
        const position = champ.selectionStart;
        dessinerListeFiche();
        const nouveau = conteneur.querySelector('#recherche-variante');
        nouveau.focus();
        nouveau.setSelectionRange(position, position);
    });

    // Ouvrir / fermer un groupe
    const tetes = zone.querySelectorAll('[data-groupe]');
    for (let i = 0; i < tetes.length; i++) {
        tetes[i].addEventListener('click', function () {
            const nom = tetes[i].getAttribute('data-groupe');
            const estOuvert = tetes[i].parentNode.classList.contains('ouvert');
            groupesOuverts[nom] = !estOuvert;
            dessinerListeFiche();
        });
    }

    // Choisir une variante
    const elements = zone.querySelectorAll('[data-cle]');
    for (let i = 0; i < elements.length; i++) {
        elements[i].addEventListener('click', function () {
            const cle = elements[i].getAttribute('data-cle');
            for (let k = 0; k < lignes.length; k++) {
                if (lignes[k].cle === cle) {
                    choisirLigne(lignes[k]);
                    break;
                }
            }
            if (mode === 'entrainement') {
                // choisirLigne a déjà relancé l'entraînement (et tout redessiné)
            } else {
                dessinerPlateauFiche(false);
                dessinerHautFiche();
                dessinerListeFiche();
            }
            if (window.innerWidth <= 1020) {
                conteneur.querySelector('.colonne-plateau-fiche').scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                const corpsFiche = conteneur.querySelector('#fiche-corps');
                if (corpsFiche) {
                    corpsFiche.scrollTo({ top: 0, behavior: 'smooth' });
                }
            }
        });
    }
}


// --- Bouger les pièces (entraînement) : cliquer ou faire glisser ---
function ciblesDe(nomCase, fen) {
    const jeu = new Chess(fen);
    const coups = jeu.moves({ square: nomCase, verbose: true });
    const cibles = [];
    for (let i = 0; i < coups.length; i++) {
        cibles.push({ nomCase: coups[i].to, prise: !!coups[i].captured });
    }
    return cibles;
}


function estUneCible(de, a, fen) {
    const cibles = ciblesDe(de, fen);
    for (let i = 0; i < cibles.length; i++) {
        if (cibles[i].nomCase === a) {
            return true;
        }
    }
    return false;
}


function surAppuiFiche(evenement) {
    if (!ligne || minuterie) {
        return;     // l'adversaire est en train de jouer
    }
    if (evenement.button !== undefined && evenement.button !== 0) {
        return;
    }
    const plateau = conteneur.querySelector('#plateau-fiche');
    const nomCase = caseSousLePoint(plateau, evenement.clientX, evenement.clientY, fiche.couleur);
    if (!nomCase) {
        return;
    }
    evenement.preventDefault();

    const fen = fenAffichee().fen;
    const trait = fen.split(' ')[1];
    // À l'entraînement (hors mode libre), tu ne joues que tes coups
    const entrainementEnCours = mode === 'entrainement' && entrainement && !entrainement.fini && !exploration;
    if (entrainementEnCours && trait !== fiche.couleur) {
        return;
    }

    if (selection && nomCase !== selection && estUneCible(selection, nomCase, fen)) {
        jouerCoupFiche(selection, nomCase);
        return;
    }

    const jeu = new Chess(fen);
    const piece = jeu.get(nomCase);
    if (piece && piece.color === trait) {
        selection = nomCase;
        commencerGlisse(evenement, piece, nomCase);
        return;
    }

    selection = null;
    dessinerPlateauFiche(false);
}


function commencerGlisse(evenement, piece, nomCase) {
    const plateau = conteneur.querySelector('#plateau-fiche');
    const taille = plateau.getBoundingClientRect().width / 8;
    const fantome = document.createElement('img');
    fantome.className = 'piece-glissee';
    fantome.src = imagePiece(piece.color + piece.type.toUpperCase());
    fantome.style.width = taille + 'px';
    fantome.style.height = taille + 'px';
    fantome.style.left = (evenement.clientX - taille / 2) + 'px';
    fantome.style.top = (evenement.clientY - taille / 2) + 'px';
    document.body.appendChild(fantome);

    glisse = { de: nomCase, fantome: fantome, taille: taille };
    window.addEventListener('pointermove', surDeplacement);
    window.addEventListener('pointerup', surRelache);
    window.addEventListener('pointercancel', arreterGlisse);
    dessinerPlateauFiche(false);
}


function surDeplacement(evenement) {
    if (!glisse) {
        return;
    }
    glisse.fantome.style.left = (evenement.clientX - glisse.taille / 2) + 'px';
    glisse.fantome.style.top = (evenement.clientY - glisse.taille / 2) + 'px';
}


function surRelache(evenement) {
    if (!glisse) {
        return;
    }
    const de = glisse.de;
    arreterGlisse();
    const plateau = conteneur.querySelector('#plateau-fiche');
    if (!plateau) {
        return;
    }
    const nomCase = caseSousLePoint(plateau, evenement.clientX, evenement.clientY, fiche.couleur);
    const fen = fenAffichee().fen;
    if (nomCase && nomCase !== de && estUneCible(de, nomCase, fen)) {
        jouerCoupFiche(de, nomCase);
        return;
    }
    // Simple clic : la pièce reste choisie
    dessinerPlateauFiche(false);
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
