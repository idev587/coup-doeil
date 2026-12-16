// =============================================================
//  vues/ouvertures.js
//  3 pages :
//    #/ouvertures                 -> Mes ouvertures : par ouverture puis
//                                    par variante, est-ce que tu as bien
//                                    appliqué la théorie ? (+ tes parties)
//    #/ouvertures/catalogue       -> les ouvertures conseillées
//    #/ouvertures/catalogue/<id>  -> une fiche : les lignes à apprendre
//                                    sur l'échiquier + l'entraînement
// =============================================================

import { Chess } from '../../vendor/chess.js';
import { etat, echapper } from '../etat.js';
import { decouperOuverture, traduireVariante } from '../ouvertures-fr.js';
import { couleurPrecision, formaterDate } from './accueil.js';
import { CATALOGUE, trouverDansCatalogue, catalogueDeLaFamille } from '../catalogue.js';
import { analyserOuverture, ecrireLigne } from '../analyse-ouvertures.js';
import { dessinerEchiquier, caseSousLePoint, imagePiece } from '../echiquier.js';
import { jouerSon, sonDuCoup } from '../sons.js';
import { iconeCategorie, CATEGORIES } from '../categories.js';
import { ICONES } from '../icones.js';
import { lireReglage, ecrireReglage } from '../stockage.js';


let conteneur = null;
let page = 'mes';               // 'mes', 'catalogue' ou 'fiche'

// --- « Mes ouvertures » ---
let couleur = 'b';
let cadence = 'toutes';
const ouvertes = {};            // familles ouvertes
let varianteOuverte = null;     // la variante dont on montre les parties

// --- La fiche d'une ouverture ---
let fiche = null;               // l'ouverture du catalogue
let mode = 'apprendre';         // 'apprendre' ou 'entrainement'
let indexLigne = 0;             // la variante choisie
let indexCoup = 0;              // le coup affiché dans la variante
let selection = null;           // la pièce choisie (entraînement)
let glisse = null;              // la pièce qu'on fait glisser
let entrainement = null;        // l'état de l'entraînement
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
                fiche = trouvee;
                mode = 'apprendre';
                indexLigne = 0;
                indexCoup = debutDeLigne(0);
                entrainement = null;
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
            if (page !== 'fiche' || mode !== 'apprendre') {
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

// Ce que tu as déjà réussi à l'entraînement (noms des variantes)
function variantesReussies(id) {
    return lireReglage('entrainement-' + id, []);
}


// Tes stats sur les parties qui correspondent à une ouverture du catalogue
function tesStats(ouverture) {
    const s = nouvellesStats(ouverture.nom);
    for (let i = 0; i < etat.parties.length; i++) {
        const partie = etat.parties[i];
        if (partie.couleur !== ouverture.couleur || partie.regles !== 'chess' || !partie.pgn) {
            continue;
        }
        const info = analyserOuverture(partie);
        if (ouverture.familles.indexOf(info.famille) !== -1 && commenceComme(partie, ouverture)) {
            ajouterAuxStats(s, partie, info);
        }
    }
    return s;
}


// La partie commence-t-elle par les premiers coups de cette ouverture ?
// (ex. pour l'italienne : 1.e4 e5 ; pour la sicilienne 2.c3 : 1.e4 c5)
function commenceComme(partie, ouverture) {
    const premiers = ouverture.variantes[0].coups.split(' ').slice(0, 2);
    const info = analyserOuverture(partie);
    // La ligne de la variante (ex. "1.e4 e6 2.Nf3") commence par les 2 premiers coups ?
    const debut = '1.' + premiers[0] + ' ' + premiers[1];
    if (info.ligne && info.ligne.length >= debut.length) {
        return info.ligne.indexOf(debut) === 0;
    }
    return true;
}


function carteCatalogue(o) {
    const reussies = variantesReussies(o.id);
    const s = tesStats(o);
    let stats = '<span class="discret">Jamais jouée dans tes parties chargées</span>';
    if (s.total > 0) {
        stats = '<span><b>' + s.total + '</b> partie' + (s.total > 1 ? 's' : '') + '</span>'
            + '<span>Score <b>' + score(s) + ' %</b></span>'
            + '<span>Théorie ' + texteTheorie(s) + '</span>';
    }

    let pions = '';
    for (let i = 0; i < o.variantes.length; i++) {
        const fait = reussies.indexOf(o.variantes[i].nom) !== -1;
        pions = pions + '<span class="point-progres' + (fait ? ' fait' : '') + '"></span>';
    }

    return '<a class="carte-catalogue carte-verre" href="#/ouvertures/catalogue/' + o.id + '">'
        + '<div class="cc-tete"><span class="pion-' + (o.couleur === 'w' ? 'blanc' : 'noir') + '"></span>'
        + '<b>' + echapper(o.nom) + '</b><span class="etiquette-style">' + echapper(o.style) + '</span></div>'
        + '<p class="cc-resume">' + echapper(o.resume) + '</p>'
        + '<div class="cc-stats">' + stats + '</div>'
        + '<div class="cc-pied"><span class="cc-progres">' + pions + '<span>' + reussies.length + ' / ' + o.variantes.length + ' variantes réussies</span></span>'
        + '<span class="cc-ouvrir">Ouvrir ' + ICONES.suivant + '</span></div>'
        + '</a>';
}


function dessinerCatalogue() {
    const groupes = [
        { titre: 'Avec les Noirs, contre 1.e4', filtre: function (o) { return o.couleur === 'b' && o.contre === '1.e4'; } },
        { titre: 'Avec les Noirs, contre 1.d4', filtre: function (o) { return o.couleur === 'b' && o.contre === '1.d4'; } },
        { titre: 'Avec les Blancs', filtre: function (o) { return o.couleur === 'w'; } }
    ];

    let html = '';
    for (let g = 0; g < groupes.length; g++) {
        let cartes = '';
        for (let i = 0; i < CATALOGUE.length; i++) {
            if (groupes[g].filtre(CATALOGUE[i])) {
                cartes = cartes + carteCatalogue(CATALOGUE[i]);
            }
        }
        html = html + '<h2 class="titre-section-simple">' + groupes[g].titre + '</h2><div class="grille-catalogue">' + cartes + '</div>';
    }

    conteneur.innerHTML = '<div class="page page-ouvertures">'
        + ongletsPage()
        + '<div class="entete-page"><div><div class="surtitre">Apprendre</div><h1>Catalogue d\'ouvertures</h1>'
        + '<p class="discret">Des ouvertures solides pour ton niveau. Chaque fiche montre quoi jouer selon le coup de l\'adversaire, et tu peux t\'entraîner.</p></div></div>'
        + '<section class="carte-verre bloc-explication">'
        + '<div class="explication-icone">' + ICONES.livre + '</div>'
        + '<div><b>Ouverture ou variante ?</b>'
        + '<p>L\'<b>ouverture</b>, c\'est ton choix (ex. la défense française : 1.e4 e6). La <b>variante</b>, c\'est ce que l\'adversaire choisit ensuite '
        + '(ex. s\'il joue 2.Nf3, c\'est la « variante du cavalier »). Pour chaque variante, il y a des coups théoriques à connaître.</p></div>'
        + '</section>'
        + html
        + '</div>';
}


// =============================================================
//  3) LA FICHE D'UNE OUVERTURE
// =============================================================

function coupsDeLaLigne(index) {
    return fiche.variantes[index].coups.split(' ');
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


// Le coup où une variante quitte la ligne de base (on commence là)
function debutDeLigne(index) {
    const coups = coupsDeLaLigne(index);
    const base = fiche.base.split(' ');
    let commun = 0;
    while (commun < base.length && commun < coups.length && coups[commun] === base[commun]) {
        commun++;
    }
    return commun;
}


function allerAuCoup(nouvelIndex) {
    const coups = coupsDeLaLigne(indexLigne);
    if (nouvelIndex < 0 || nouvelIndex > coups.length || nouvelIndex === indexCoup) {
        return;
    }
    const avance = nouvelIndex === indexCoup + 1;
    indexCoup = nouvelIndex;
    if (avance) {
        jouerSon(sonDuCoup(coups[indexCoup - 1]));
    }
    dessinerPlateauFiche(avance);
    dessinerPanneauFiche();
}


// --- L'arbre des coups (pour l'entraînement) ---
// Pour un début de partie donné, les coups suivants possibles dans le catalogue
function suitesPossibles(coupsJoues) {
    const suites = [];
    for (let i = 0; i < fiche.variantes.length; i++) {
        const coups = coupsDeLaLigne(i);
        if (coups.length <= coupsJoues.length) {
            continue;
        }
        let pareil = true;
        for (let k = 0; k < coupsJoues.length; k++) {
            if (coups[k] !== coupsJoues[k]) {
                pareil = false;
                break;
            }
        }
        if (pareil) {
            suites.push({ san: coups[coupsJoues.length], ligne: i });
        }
    }
    return suites;
}


// Les variantes encore possibles avec ces coups
function variantesPossibles(coupsJoues) {
    const liste = [];
    for (let i = 0; i < fiche.variantes.length; i++) {
        const coups = coupsDeLaLigne(i);
        let pareil = coups.length >= coupsJoues.length;
        for (let k = 0; k < coupsJoues.length && pareil; k++) {
            if (coups[k] !== coupsJoues[k]) {
                pareil = false;
            }
        }
        if (pareil) {
            liste.push(i);
        }
    }
    return liste;
}


function commencerEntrainement() {
    arreterMinuterie();
    selection = null;
    entrainement = {
        coups: [],
        message: null,      // { type: 'bon' | 'faux' | 'fini' | 'indice', texte }
        attendu: null,      // le coup théorique quand tu t'es trompé
        erreurs: 0,
        fini: false
    };
    // Avec les Noirs, l'adversaire commence
    if (fiche.couleur === 'b') {
        minuterie = setTimeout(jouerCoupAdverse, 500);
    }
    dessinerFiche();
}


// L'adversaire choisit une suite (de préférence une variante pas encore réussie)
function jouerCoupAdverse() {
    minuterie = null;
    if (!entrainement || entrainement.fini) {
        return;
    }
    const suites = suitesPossibles(entrainement.coups);
    if (suites.length === 0) {
        finirLigne();
        return;
    }

    const reussies = variantesReussies(fiche.id);
    const pasEncore = [];
    for (let i = 0; i < suites.length; i++) {
        if (reussies.indexOf(fiche.variantes[suites[i].ligne].nom) === -1) {
            pasEncore.push(suites[i]);
        }
    }
    let choix = suites;
    if (pasEncore.length > 0) {
        choix = pasEncore;
    }
    const suite = choix[Math.floor(Math.random() * choix.length)];

    entrainement.coups.push(suite.san);
    jouerSon(sonDuCoup(suite.san));

    if (suitesPossibles(entrainement.coups).length === 0) {
        finirLigne();
        return;
    }
    dessinerPlateauFiche(true);
    dessinerPanneauFiche();
}


// Tu viens de jouer un coup à l'entraînement
function essayerCoup(de, a) {
    const fen = positionApres(entrainement.coups, entrainement.coups.length).fen;
    const jeu = new Chess(fen);
    let m = null;
    try {
        m = jeu.move({ from: de, to: a, promotion: 'q' });
    } catch (erreur) {
        selection = null;
        dessinerPlateauFiche(false);
        return;
    }
    selection = null;

    const suites = suitesPossibles(entrainement.coups);
    let bon = false;
    for (let i = 0; i < suites.length; i++) {
        if (suites[i].san === m.san) {
            bon = true;
        }
    }

    if (!bon) {
        // Pas le coup de la théorie : on ne le joue pas, on montre le bon
        entrainement.erreurs++;
        entrainement.attendu = suites.length > 0 ? suites[0].san : null;
        entrainement.message = {
            type: 'faux',
            texte: '<b>' + echapper(m.san) + '</b> n\'est pas le coup de la théorie. Le bon coup : <b>' + echapper(entrainement.attendu || '?') + '</b> (flèche jaune). Essaie-le !'
        };
        jouerSon('erreur');
        dessinerPlateauFiche(false);
        dessinerPanneauFiche();
        return;
    }

    entrainement.coups.push(m.san);
    entrainement.attendu = null;
    entrainement.message = { type: 'bon', texte: '<b>' + echapper(m.san) + '</b> : c\'est la théorie !' };
    jouerSon(sonDuCoup(m.san));

    if (suitesPossibles(entrainement.coups).length === 0) {
        finirLigne();
        return;
    }
    dessinerPlateauFiche(true);
    dessinerPanneauFiche();
    minuterie = setTimeout(jouerCoupAdverse, 600);
}


function finirLigne() {
    const possibles = variantesPossibles(entrainement.coups);
    let nom = '';
    if (possibles.length > 0) {
        nom = fiche.variantes[possibles[0]].nom;
    }
    entrainement.fini = true;

    // On retient la variante réussie (seulement sans erreur)
    let texte = 'Ligne terminée : <b>' + echapper(nom) + '</b>.';
    if (entrainement.erreurs === 0) {
        const reussies = variantesReussies(fiche.id);
        if (nom && reussies.indexOf(nom) === -1) {
            reussies.push(nom);
            ecrireReglage('entrainement-' + fiche.id, reussies);
        }
        texte = 'Parfait, aucune erreur ! Variante réussie : <b>' + echapper(nom) + '</b>.';
        jouerSon('succes');
    } else {
        texte = texte + ' Avec ' + entrainement.erreurs + ' erreur' + (entrainement.erreurs > 1 ? 's' : '') + ' : refais-la sans faute pour la valider.';
        jouerSon('fin');
    }
    entrainement.message = { type: 'fini', texte: texte };
    dessinerFiche();
}


// --- Le dessin de la fiche ---
function dessinerFiche() {
    conteneur.innerHTML = '<div class="page page-fiche">'
        + '<div class="grille-fiche">'
        + '<div class="colonne-plateau-fiche">'
        + '<div class="tete-plateau-fiche" id="tete-plateau-fiche"></div>'
        + '<div class="plateau-cadre"><div class="plateau" id="plateau-fiche"></div></div>'
        + '<div class="controles controles-fiche" id="controles-fiche"></div>'
        + '</div>'
        + '<div class="panneau-fiche carte-verre" id="panneau-fiche"></div>'
        + '</div>'
        + '</div>';

    const plateau = conteneur.querySelector('#plateau-fiche');
    plateau.addEventListener('pointerdown', surAppuiFiche);

    dessinerPlateauFiche(false);
    dessinerPanneauFiche();
}


function fenAffichee() {
    if (mode === 'entrainement' && entrainement) {
        return positionApres(entrainement.coups, entrainement.coups.length);
    }
    return positionApres(coupsDeLaLigne(indexLigne), indexCoup);
}


function dessinerPlateauFiche(animer) {
    const plateau = conteneur.querySelector('#plateau-fiche');
    if (!plateau) {
        return;
    }
    const pos = fenAffichee();
    const options = { fen: pos.fen, orientation: fiche.couleur };

    if (pos.dernier) {
        options.de = pos.dernier.from;
        options.a = pos.dernier.to;
        if (animer) {
            options.animer = { de: pos.dernier.from, a: pos.dernier.to, prise: pos.dernier.captured ? (pos.dernier.color === 'w' ? 'b' : 'w') + pos.dernier.captured.toUpperCase() : null };
        }
    }

    // La flèche jaune : le coup suivant de la ligne (ou le bon coup à l'entraînement)
    if (mode === 'apprendre') {
        const coups = coupsDeLaLigne(indexLigne);
        if (indexCoup < coups.length) {
            const jeu = new Chess(pos.fen);
            const suivant = jeu.move(coups[indexCoup]);
            options.flecheProchain = { de: suivant.from, a: suivant.to };
        }
    } else if (entrainement && entrainement.attendu) {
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
    }

    dessinerEchiquier(plateau, options);

    // Au-dessus de l'échiquier : qui joue
    const tete = conteneur.querySelector('#tete-plateau-fiche');
    if (tete) {
        const trait = pos.fen.split(' ')[1];
        let texte = '';
        if (mode === 'entrainement') {
            if (entrainement && entrainement.fini) {
                texte = '<span class="point-trait fini"></span>Ligne terminée';
            } else if (trait === fiche.couleur) {
                texte = '<span class="point-trait a-toi"></span>À toi de jouer le coup de la théorie';
            } else {
                texte = '<span class="point-trait"></span>L\'adversaire réfléchit…';
            }
        } else {
            texte = '<span class="point-trait"></span>' + (trait === 'w' ? 'Aux Blancs' : 'Aux Noirs') + ' · coup ' + Math.max(0, indexCoup) + ' / ' + coupsDeLaLigne(indexLigne).length;
        }
        tete.innerHTML = texte;
    }

    // Sous l'échiquier : les boutons
    const controles = conteneur.querySelector('#controles-fiche');
    if (controles) {
        if (mode === 'apprendre') {
            const total = coupsDeLaLigne(indexLigne).length;
            controles.innerHTML = '<button class="bouton-rond" data-aller-fiche="debut" title="Début"' + (indexCoup === 0 ? ' disabled' : '') + '>' + ICONES.debut + '</button>'
                + '<button class="bouton-rond bouton-rond-grand" data-aller-fiche="precedent" title="Coup précédent (←)"' + (indexCoup === 0 ? ' disabled' : '') + '>' + ICONES.precedent + '</button>'
                + '<button class="bouton-rond bouton-rond-grand" data-aller-fiche="suivant" title="Coup suivant (→)"' + (indexCoup >= total ? ' disabled' : '') + '>' + ICONES.suivant + '</button>'
                + '<button class="bouton-rond" data-aller-fiche="fin" title="Fin"' + (indexCoup >= total ? ' disabled' : '') + '>' + ICONES.fin + '</button>';
        } else {
            controles.innerHTML = '<button class="bouton-pied" data-action-fiche="indice"' + (entrainement && !entrainement.fini && !entrainement.attendu ? '' : ' disabled') + '>' + ICONES.etoile + '<span>Indice</span></button>'
                + '<button class="bouton-pied bouton-pied-fort" data-action-fiche="recommencer">' + ICONES.reessayer + '<span>' + (entrainement && entrainement.fini ? 'Une autre ligne' : 'Recommencer') + '</span></button>';
        }
        brancherControlesFiche(controles);
    }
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
                allerAuCoup(coupsDeLaLigne(indexLigne).length);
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
    if (action === 'indice' && entrainement && !entrainement.fini) {
        const suites = suitesPossibles(entrainement.coups);
        if (suites.length > 0) {
            entrainement.attendu = suites[0].san;
            entrainement.message = { type: 'indice', texte: 'Le coup de la théorie est montré par la flèche jaune.' };
            dessinerPlateauFiche(false);
            dessinerPanneauFiche();
        }
        return;
    }
    if (action === 'recommencer') {
        commencerEntrainement();
        return;
    }
    if (action === 'apprendre') {
        arreterMinuterie();
        mode = 'apprendre';
        selection = null;
        dessinerFiche();
        return;
    }
    if (action === 'entrainement') {
        mode = 'entrainement';
        commencerEntrainement();
    }
}


// La ligne de coups de la variante choisie, en petites étiquettes cliquables
function etiquettesCoups() {
    const coups = coupsDeLaLigne(indexLigne);
    let html = '';
    for (let i = 0; i < coups.length; i++) {
        let numero = '';
        if (i % 2 === 0) {
            numero = (i / 2 + 1) + '.';
        }
        const estMonCoup = (i % 2 === 0 ? 'w' : 'b') === fiche.couleur;
        html = html + '<button class="etiquette-coup-fiche' + (i === indexCoup - 1 ? ' actif' : '') + (estMonCoup ? ' a-moi' : '') + '" data-coup-fiche="' + (i + 1) + '">'
            + numero + echapper(coups[i]) + '</button>';
    }
    return html;
}


function dessinerPanneauFiche() {
    const panneau = conteneur.querySelector('#panneau-fiche');
    if (!panneau) {
        return;
    }
    const reussies = variantesReussies(fiche.id);

    let html = '<div class="fiche-tete">'
        + '<a href="#/ouvertures/catalogue" class="bouton-son" title="Retour au catalogue">' + ICONES.retour + '</a>'
        + '<div><div class="fiche-titre"><span class="pion-' + (fiche.couleur === 'w' ? 'blanc' : 'noir') + '"></span>' + echapper(fiche.nom) + '</div>'
        + '<div class="fiche-sous-titre">' + (fiche.couleur === 'w' ? 'Avec les Blancs' : 'Avec les Noirs') + ' · contre ' + echapper(fiche.contre) + ' · ' + echapper(fiche.style) + '</div></div>'
        + '</div>'
        + '<div class="onglets-fiche">'
        + '<button class="' + (mode === 'apprendre' ? 'actif' : '') + '" data-action-fiche="apprendre">' + ICONES.livre + 'Apprendre</button>'
        + '<button class="' + (mode === 'entrainement' ? 'actif' : '') + '" data-action-fiche="entrainement">' + ICONES.cible + 'S\'entraîner</button>'
        + '</div>'
        + '<div class="fiche-corps">';

    if (mode === 'apprendre') {
        const v = fiche.variantes[indexLigne];
        html = html + '<p class="fiche-resume">' + echapper(fiche.resume) + '</p>'
            + '<ul class="fiche-idees">';
        for (let i = 0; i < fiche.idees.length; i++) {
            html = html + '<li>' + echapper(fiche.idees[i]) + '</li>';
        }
        html = html + '</ul>'
            + '<div class="bloc-ligne-choisie">'
            + '<div class="blc-tete"><span class="fleche-jaune"></span><b>' + echapper(v.nom) + '</b></div>'
            + '<p class="blc-si">' + echapper(v.si) + '</p>'
            + '<div class="etiquettes-coups-fiche">' + etiquettesCoups() + '</div>'
            + '<p class="blc-idee">' + echapper(v.idee) + '</p>'
            + '</div>'
            + '<div class="titre-liste-variantes">Les variantes <span class="discret">· selon le coup de l\'adversaire</span></div>'
            + '<div class="liste-variantes-fiche">';
        for (let i = 0; i < fiche.variantes.length; i++) {
            const va = fiche.variantes[i];
            const fait = reussies.indexOf(va.nom) !== -1;
            html = html + '<button class="variante-fiche' + (i === indexLigne ? ' actif' : '') + '" data-ligne-fiche="' + i + '">'
                + '<span class="vf-nom">' + echapper(va.nom) + (fait ? '<span class="vf-fait" title="Réussie à l\'entraînement">' + ICONES.coche + '</span>' : '') + '</span>'
                + '<span class="vf-si">' + echapper(va.si) + '</span>'
                + '</button>';
        }
        html = html + '</div>';
    } else {
        // L'entraînement
        let message = '';
        if (entrainement && entrainement.message) {
            message = '<div class="message-entrainement ' + entrainement.message.type + '">' + entrainement.message.texte + '</div>';
        } else if (fiche.couleur === 'w') {
            message = '<div class="message-entrainement">Tu as les Blancs : joue ton premier coup.</div>';
        } else {
            message = '<div class="message-entrainement">Tu as les Noirs : l\'adversaire commence.</div>';
        }

        let variante = '';
        if (entrainement) {
            const possibles = variantesPossibles(entrainement.coups);
            if (possibles.length === 1 && entrainement.coups.length > 2) {
                const v = fiche.variantes[possibles[0]];
                variante = '<div class="bloc-ligne-choisie"><div class="blc-tete"><span class="fleche-jaune"></span><b>' + echapper(v.nom) + '</b></div>'
                    + '<p class="blc-si">' + echapper(v.si) + '</p><p class="blc-idee">' + echapper(v.idee) + '</p></div>';
            }
        }

        let liste = '';
        for (let i = 0; i < fiche.variantes.length; i++) {
            const fait = reussies.indexOf(fiche.variantes[i].nom) !== -1;
            liste = liste + '<li class="' + (fait ? 'fait' : '') + '">' + (fait ? ICONES.coche : '<span class="rond-vide"></span>') + echapper(fiche.variantes[i].nom) + '</li>';
        }

        html = html + '<p class="fiche-resume">L\'adversaire joue une variante au hasard (celles que tu n\'as pas encore réussies d\'abord). Toi, tu dois jouer le coup de la théorie. Une variante est réussie quand tu la joues sans erreur.</p>'
            + message
            + '<div class="ligne-jouee">' + (entrainement && entrainement.coups.length ? echapper(ecrireLigne(entrainement.coups, entrainement.coups.length)) : '<span class="discret">Aucun coup joué</span>') + '</div>'
            + variante
            + '<div class="titre-liste-variantes">Variantes réussies <span class="discret">· ' + reussies.length + ' / ' + fiche.variantes.length + '</span></div>'
            + '<ul class="liste-reussies">' + liste + '</ul>';
    }

    // Tes parties dans cette ouverture
    const s = tesStats(fiche);
    if (s.total > 0) {
        html = html + '<div class="tes-stats-fiche"><b>Dans tes parties</b>'
            + '<span>' + s.total + ' partie' + (s.total > 1 ? 's' : '') + ' · score ' + score(s) + ' % · théorie ' + texteTheorie(s) + ' · précision ' + textePrecision(s) + '</span>'
            + '<a href="#/ouvertures">Voir le détail dans Mes ouvertures ' + ICONES.suivant + '</a></div>';
    }

    html = html + '</div>';
    panneau.innerHTML = html;

    // Les clics du panneau
    const actions = panneau.querySelectorAll('[data-action-fiche]');
    for (let i = 0; i < actions.length; i++) {
        actions[i].addEventListener('click', function () {
            faireActionFiche(actions[i].getAttribute('data-action-fiche'));
        });
    }
    const lignes = panneau.querySelectorAll('[data-ligne-fiche]');
    for (let i = 0; i < lignes.length; i++) {
        lignes[i].addEventListener('click', function () {
            indexLigne = parseInt(lignes[i].getAttribute('data-ligne-fiche'));
            // On se place là où la variante quitte la ligne de base
            indexCoup = debutDeLigne(indexLigne);
            dessinerPlateauFiche(false);
            dessinerPanneauFiche();
            if (window.innerWidth <= 1020) {
                conteneur.querySelector('.colonne-plateau-fiche').scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }
    const etiquettes = panneau.querySelectorAll('[data-coup-fiche]');
    for (let i = 0; i < etiquettes.length; i++) {
        etiquettes[i].addEventListener('click', function () {
            indexCoup = parseInt(etiquettes[i].getAttribute('data-coup-fiche'));
            dessinerPlateauFiche(false);
            dessinerPanneauFiche();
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
    if (mode !== 'entrainement' || !entrainement || entrainement.fini || minuterie) {
        return;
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
    if (fen.split(' ')[1] !== fiche.couleur) {
        return;
    }

    if (selection && nomCase !== selection && estUneCible(selection, nomCase, fen)) {
        essayerCoup(selection, nomCase);
        return;
    }

    const jeu = new Chess(fen);
    const piece = jeu.get(nomCase);
    if (piece && piece.color === fiche.couleur) {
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
        essayerCoup(de, nomCase);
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
