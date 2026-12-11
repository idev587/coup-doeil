// =============================================================
//  ouvertures-fr.js
//  Traduit les noms d'ouvertures (anglais -> français)
//  et trouve la "famille" d'une ouverture.
// =============================================================

const FAMILLES = {
    "Sicilian Defense": 'Défense sicilienne',
    "French Defense": 'Défense française',
    "Caro-Kann Defense": 'Défense Caro-Kann',
    "Italian Game": 'Partie italienne',
    "Ruy Lopez": 'Partie espagnole',
    "Scotch Game": 'Partie écossaise',
    "Queen's Gambit Declined": 'Gambit dame refusé',
    "Queen's Gambit Accepted": 'Gambit dame accepté',
    "Queen's Gambit": 'Gambit dame',
    "Slav Defense": 'Défense slave',
    "Semi-Slav Defense": 'Défense semi-slave',
    "King's Indian Defense": 'Défense est-indienne',
    "King's Indian Attack": 'Attaque est-indienne',
    "Nimzo-Indian Defense": 'Défense nimzo-indienne',
    "Queen's Indian Defense": 'Défense ouest-indienne',
    "Bogo-Indian Defense": 'Défense bogo-indienne',
    "Old Indian Defense": 'Ancienne défense indienne',
    "Indian Defense": 'Défense indienne',
    "Grünfeld Defense": 'Défense Grünfeld',
    "Benoni Defense": 'Défense Benoni',
    "Benko Gambit": 'Gambit Benko',
    "Budapest Defense": 'Défense de Budapest',
    "Tarrasch Defense": 'Défense Tarrasch',
    "Dutch Defense": 'Défense hollandaise',
    "English Opening": 'Ouverture anglaise',
    "Réti Opening": 'Ouverture Réti',
    "Zukertort Opening": 'Ouverture Zukertort',
    "Catalan Opening": 'Ouverture catalane',
    "Scandinavian Defense": 'Défense scandinave',
    "Pirc Defense": 'Défense Pirc',
    "Modern Defense": 'Défense moderne',
    "Alekhine Defense": 'Défense Alekhine',
    "Philidor Defense": 'Défense Philidor',
    "Petrov's Defense": 'Défense Petrov',
    "Russian Game": 'Défense Petrov',
    "King's Gambit Accepted": 'Gambit du roi accepté',
    "King's Gambit Declined": 'Gambit du roi refusé',
    "King's Gambit": 'Gambit du roi',
    "Vienna Game": 'Partie viennoise',
    "Bishop's Opening": 'Ouverture du fou',
    "Four Knights Game": 'Partie des quatre cavaliers',
    "Three Knights Opening": 'Partie des trois cavaliers',
    "King's Pawn Game": 'Partie du pion roi',
    "King's Knight Opening": 'Ouverture du cavalier roi',
    "Queen's Pawn Game": 'Partie du pion dame',
    "Center Game": 'Partie du centre',
    "Danish Gambit": 'Gambit danois',
    "Ponziani Opening": 'Ouverture Ponziani',
    "Owen Defense": 'Défense Owen',
    "Englund Gambit": 'Gambit Englund',
    "Elephant Gambit": "Gambit de l'éléphant",
    "Latvian Gambit": 'Gambit letton',
    "Nimzowitsch Defense": 'Défense Nimzowitsch',
    "Bird Opening": 'Ouverture Bird',
    "Trompowsky Attack": 'Attaque Trompowsky',
    "Hungarian Opening": 'Ouverture hongroise',
    "Polish Opening": 'Ouverture polonaise',
    "Nimzo-Larsen Attack": 'Attaque Nimzo-Larsen',
    "Van't Kruijs Opening": "Ouverture Van't Kruijs",
    "Blackmar-Diemer Gambit": 'Gambit Blackmar-Diemer',
    "Rapport-Jobava System": 'Système Jobava',
    "Grob Opening": 'Ouverture Grob',
    "Amar Opening": 'Ouverture Amar',
    "Barnes Opening": 'Ouverture Barnes',
    "Saragossa Opening": 'Ouverture Saragosse',
    "Mieses Opening": 'Ouverture Mieses',
    "Kadas Opening": 'Ouverture Kadas',
    "Clemenz Opening": 'Ouverture Clemenz',
    "Ware Opening": 'Ouverture Ware',
    "Anderssen Opening": 'Ouverture Anderssen',
    "Durkin Opening": 'Ouverture Durkin',
    "Sodium Attack": 'Attaque Sodium',
    "St. George Defense": 'Défense Saint-Georges',
    "Borg Defense": 'Défense Borg',
    "Rat Defense": 'Défense du rat',
    "Mikenas Defense": 'Défense Mikenas',
    "Portuguese Opening": 'Ouverture portugaise',
    "Horwitz Defense": 'Défense Horwitz'
};


// Nom complet en anglais (lichess) -> { famille, variante } en français si possible
export function decouperOuverture(nom) {
    if (!nom) {
        return { famille: 'Ouverture inconnue', variante: '' };
    }

    // Les systèmes connus sont rangés à part (plus utile pour toi)
    if (nom.indexOf('London System') !== -1 || nom.indexOf('Jobava London') !== -1) {
        return { famille: 'Système de Londres', variante: nom };
    }
    if (nom.indexOf('Colle System') !== -1) {
        return { famille: 'Système Colle', variante: nom };
    }
    if (nom.indexOf('Stonewall') !== -1 && nom.indexOf('Dutch') === -1) {
        return { famille: 'Système Stonewall', variante: nom };
    }

    let famille = nom;
    let variante = '';
    const deuxPoints = nom.indexOf(':');

    if (deuxPoints !== -1) {
        famille = nom.slice(0, deuxPoints);
        variante = nom.slice(deuxPoints + 1).trim();
    }

    if (FAMILLES[famille]) {
        famille = FAMILLES[famille];
    }

    return { famille: famille, variante: variante };
}


// Si le livre ne trouve rien, on se sert du lien chess.com
// ex. ".../openings/Caro-Kann-Defense-Advance-Variation-3...c5"
export function nomDepuisLienChessCom(lien) {
    if (!lien) {
        return '';
    }

    const morceaux = lien.split('/openings/');
    if (morceaux.length < 2) {
        return '';
    }

    let texte = decodeURIComponent(morceaux[1]);
    // On coupe là où les coups commencent (un chiffre suivi d'un point)
    const coupe = texte.search(/-\d+\./);
    if (coupe !== -1) {
        texte = texte.slice(0, coupe);
    }

    return texte.split('-').join(' ');
}
