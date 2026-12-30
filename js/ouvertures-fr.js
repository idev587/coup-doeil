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


// Les noms de variantes les plus courants, en français.
// (Si on ne connaît pas le nom, on garde l'anglais de lichess.)
const VARIANTES = {
    "Bishop's Gambit": 'Gambit du fou',
    "Knight's Gambit": 'Gambit du cavalier',
    "Bishop's Variation": 'Variante du fou',
    "Knight Variation": 'Variante du cavalier',
    "Two Knights Variation": 'Variante des deux cavaliers',
    "Two Knights Attack": 'Attaque des deux cavaliers',
    "Two Knights Defense": 'Défense des deux cavaliers',
    "Queen's Knight": 'Cavalier dame',
    "Advance Variation": "Variante d'avance",
    "Exchange Variation": "Variante d'échange",
    "Classical Variation": 'Variante classique',
    "Classical Defense": 'Défense classique',
    "Main Line": 'Ligne principale',
    "Normal Variation": 'Variante normale',
    "Tarrasch Variation": 'Variante Tarrasch',
    "Winawer Variation": 'Variante Winawer',
    "Steinitz Variation": 'Variante Steinitz',
    "Rubinstein Variation": 'Variante Rubinstein',
    "MacCutcheon Variation": 'Variante MacCutcheon',
    "King's Indian Attack": 'Attaque est-indienne',
    "Chigorin Variation": 'Variante Tchigorine',
    "La Bourdonnais Variation": 'Variante La Bourdonnais',
    "Steiner Variation": 'Variante Steiner',
    "Franco-Sicilian Defense": 'Défense franco-sicilienne',
    "Panov Attack": 'Attaque Panov',
    "Panov-Botvinnik Attack": 'Attaque Panov-Botvinnik',
    "Alapin Variation": 'Variante Alapin',
    "Smith-Morra Gambit": 'Gambit Smith-Morra',
    "Najdorf Variation": 'Variante Najdorf',
    "Dragon Variation": 'Variante du dragon',
    "Closed": 'Fermée',
    "Open": 'Ouverte',
    "Giuoco Piano": 'Giuoco piano',
    "Giuoco Pianissimo": 'Giuoco pianissimo',
    "Evans Gambit": 'Gambit Evans',
    "Fried Liver Attack": 'Attaque du foie frit',
    "Berlin Defense": 'Défense berlinoise',
    "Morphy Defense": 'Défense Morphy',
    "Accelerated London System": 'Système de Londres accéléré',
    "London System": 'Système de Londres',
    "Wayward Queen Attack": 'Attaque de la dame (coup du berger)',
    "Mieses Variation": 'Variante Mieses',
    "Spanish Variation": 'Variante espagnole',
    "Symmetrical Variation": 'Variante symétrique',
    "Hungarian Defense": 'Défense hongroise',
    "Paulsen Attack": 'Attaque Paulsen',
    "Modern Variation": 'Variante moderne',
    "Fianchetto Variation": 'Variante en fianchetto',
    "Czech Variation": 'Variante tchèque',
    "Tartakower Defense": 'Défense Tartakower',
    "Harrwitz Attack": 'Attaque Harrwitz',
    "Colle System": 'Système Colle',
    "Zukertort Variation": 'Variante Zukertort',
    "Poisoned Pawn Variation": 'Variante du pion empoisonné',
    "Milner-Barry Gambit": 'Gambit Milner-Barry',
    "Open Variation": 'Variante ouverte',
    "Closed Variation": 'Variante fermée',
    "Burn Variation": 'Variante Burn',
    "Guimard Variation": 'Variante Guimard',
    "Alekhine-Chatard Attack": 'Attaque Alekhine-Chatard',
    "Short Variation": 'Variante Short',
    "Bronstein Variation": 'Variante Bronstein',
    "Karpov Variation": 'Variante Karpov',
    "Smyslov Variation": 'Variante Smyslov',
    "Gurgenidze Counterattack": 'Contre-attaque Gurgenidze',
    "Exchange Variation, Rubinstein Variation": "Variante d'échange, variante Rubinstein",
    "Semi-Slav Defense": 'Défense semi-slave',
    "Orthodox Defense": 'Défense orthodoxe',
    "Lasker Defense": 'Défense Lasker',
    "Ragozin Defense": 'Défense Ragozin',
    "Semi-Tarrasch Defense": 'Défense semi-Tarrasch',
    "Tarrasch Defense": 'Défense Tarrasch',
    "Vienna Variation": 'Variante viennoise',
    "Cambridge Springs Defense": 'Défense de Cambridge Springs',
    "Marshall Attack": 'Attaque Marshall',
    "Marshall Gambit": 'Gambit Marshall',
    "Schliemann Defense": 'Défense Schliemann',
    "Cozio Defense": 'Défense Cozio',
    "Steinitz Defense": 'Défense Steinitz',
    "Bird Defense": 'Défense Bird',
    "Classical Variation, Normal Variation": 'Variante classique, variante normale'
};


// Pour un nom inconnu : "Xyz Variation" -> "Variante Xyz", "Xyz Attack" -> "Attaque Xyz"...
const MOTS_DE_FIN = [
    [' Variation', 'Variante '],
    [' Attack', 'Attaque '],
    [' Gambit', 'Gambit '],
    [' Defense', 'Défense '],
    [' Countergambit', 'Contre-gambit '],
    [' Counterattack', 'Contre-attaque '],
    [' System', 'Système '],
    [' Opening', 'Ouverture '],
    [' Trap', 'Piège ']
];

function traduireMots(texte) {
    // "Alekhine Gambit Accepted" -> "Gambit Alekhine accepté"
    if (/ Gambit Accepted$/.test(texte)) {
        return 'Gambit ' + texte.replace(/ Gambit Accepted$/, '') + ' accepté';
    }
    if (/ Gambit Declined$/.test(texte)) {
        return 'Gambit ' + texte.replace(/ Gambit Declined$/, '') + ' refusé';
    }
    for (let i = 0; i < MOTS_DE_FIN.length; i++) {
        const fin = MOTS_DE_FIN[i][0];
        if (texte.length > fin.length && texte.slice(-fin.length) === fin) {
            return MOTS_DE_FIN[i][1] + texte.slice(0, -fin.length);
        }
    }
    return texte;
}


// "Advance Variation, Paulsen Attack" -> "Variante d'avance, attaque Paulsen"
export function traduireVariante(variante) {
    if (!variante) {
        return '';
    }
    const morceaux = variante.split(',');
    const traduits = [];
    for (let i = 0; i < morceaux.length; i++) {
        const texte = morceaux[i].trim();
        let fr = VARIANTES[texte] || traduireMots(texte);
        if (i > 0 && fr !== texte) {
            fr = fr.charAt(0).toLowerCase() + fr.slice(1);
        }
        traduits.push(fr);
    }
    return traduits.join(', ');
}
