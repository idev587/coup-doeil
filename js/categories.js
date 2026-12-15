// =============================================================
//  categories.js
//  Les catégories de coups : nom, couleur et symbole.
//  L'ordre ici est l'ordre d'affichage dans le bilan.
// =============================================================

export const CATEGORIES = {
    brillant:    { nom: 'Brillant',       couleur: '#17b3a6', symbole: '!!', phrase: 'est brillant' },
    genial:      { nom: 'Excellent',      couleur: '#4f86d9', symbole: '!',  phrase: 'est excellent' },
    meilleur:    { nom: 'Meilleur',       couleur: '#5eae3a', symbole: '★',  phrase: 'est le meilleur coup' },
    excellent:   { nom: 'Très bien',      couleur: '#86bb45', symbole: '✦',  phrase: 'est très bien' },
    bon:         { nom: 'Bon',            couleur: '#8fa77f', symbole: '✓',  phrase: 'est un bon coup' },
    theorie:     { nom: 'Théorique',      couleur: '#a9825a', symbole: '≡',  phrase: 'est un coup théorique' },
    force:       { nom: 'Forcé',          couleur: '#7d8699', symbole: '→',  phrase: 'est forcé' },
    imprecision: { nom: 'Imprécision',    couleur: '#e9b52f', symbole: '?!', phrase: 'est une imprécision' },
    erreur:      { nom: 'Erreur',         couleur: '#ee8a32', symbole: '?',  phrase: 'est une erreur' },
    rate:        { nom: 'Occasion ratée', couleur: '#e8566c', symbole: '✕',  phrase: 'rate une occasion' },
    gaffe:       { nom: 'Gaffe',          couleur: '#d93a30', symbole: '??', phrase: 'est une gaffe' }
};

export const ORDRE_CATEGORIES = [
    'brillant', 'genial', 'meilleur', 'excellent', 'bon', 'theorie',
    'imprecision', 'erreur', 'rate', 'gaffe'
];

// Les catégories qu'on considère comme des "fautes"
export const FAUTES = ['imprecision', 'erreur', 'rate', 'gaffe'];

// Les catégories à montrer comme des points sur le graphique
export const MARQUANTES = ['brillant', 'genial', 'erreur', 'rate', 'gaffe'];


// -------------------------------------------------------------
//  Les icônes (dessinées en SVG) : un rond en dégradé + un symbole blanc
// -------------------------------------------------------------

// Mélange une couleur avec du blanc (pour le haut du dégradé)
function eclaircir(hex, quantite) {
    const r = parseInt(hex.slice(1, 3), 16);
    const v = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const nr = Math.round(r + (255 - r) * quantite);
    const nv = Math.round(v + (255 - v) * quantite);
    const nb = Math.round(b + (255 - b) * quantite);
    return 'rgb(' + nr + ',' + nv + ',' + nb + ')';
}

// Point d'exclamation centré en x
function exclamation(x) {
    return '<rect x="' + (x - 1.7) + '" y="7.2" width="3.4" height="11.4" rx="1.7" />'
        + '<circle cx="' + x + '" cy="23.3" r="2" />';
}

// Point d'interrogation centré en x (taille un peu réduite si "serre")
function interrogation(x, serre) {
    let e = 1;
    if (serre) {
        e = 0.8;
    }
    const chemin = 'M' + (x - 4 * e) + ' 12.2 C' + (x - 4 * e) + ' 9.4 ' + (x - 2.1 * e) + ' 7.8 ' + x + ' 7.8 '
        + 'C' + (x + 2.4 * e) + ' 7.8 ' + (x + 4.2 * e) + ' 9.5 ' + (x + 4.2 * e) + ' 11.8 '
        + 'C' + (x + 4.2 * e) + ' 13.9 ' + (x + 2.8 * e) + ' 14.8 ' + (x + 1.4 * e) + ' 15.7 '
        + 'C' + (x + 0.4 * e) + ' 16.4 ' + x + ' 17.1 ' + x + ' 18.3';
    return '<path d="' + chemin + '" fill="none" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" />'
        + '<circle cx="' + x + '" cy="23.3" r="2" />';
}

function etoile() {
    let points = '';
    for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        let rayon = 9.2;
        if (i % 2 === 1) {
            rayon = 4.1;
        }
        points = points + (16 + rayon * Math.cos(angle)).toFixed(2) + ',' + (16.6 + rayon * Math.sin(angle)).toFixed(2) + ' ';
    }
    return '<polygon points="' + points + '" stroke-width="1.6" stroke-linejoin="round" />';
}

const SYMBOLES = {
    brillant: function () {
        return exclamation(12.1) + exclamation(19.9);
    },
    genial: function () {
        return exclamation(16);
    },
    meilleur: etoile,
    excellent: function () {
        // Un pouce levé
        return '<rect x="8.6" y="14.6" width="3.6" height="9.6" rx="1.2" />'
            + '<path d="M13.6 24.2h7.3c1.1 0 2-.7 2.3-1.8l1.4-5.6c.3-1.4-.7-2.7-2.2-2.7h-4.1l.7-3.3c.2-1.1-.4-2.2-1.5-2.5l-.7-.2-3.2 5.8z" />';
    },
    bon: function () {
        return '<path d="M9.6 16.6l4.3 4.3 8.6-9.4" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />';
    },
    theorie: function () {
        // Un livre ouvert
        return '<path d="M7.6 10.2c2.8-1 5.8-.6 7.6 1.2v12c-1.9-1.5-4.9-1.9-7.6-1.1z" />'
            + '<path d="M24.4 10.2c-2.8-1-5.8-.6-7.6 1.2v12c1.9-1.5 4.9-1.9 7.6-1.1z" />';
    },
    force: function () {
        return '<path d="M8.8 16h12.4M17 11.2l4.8 4.8-4.8 4.8" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />';
    },
    imprecision: function () {
        return interrogation(12.4, true) + exclamation(21.6);
    },
    erreur: function () {
        return interrogation(16, false);
    },
    rate: function () {
        return '<path d="M11 11l10 10M21 11l-10 10" fill="none" stroke-width="3.6" stroke-linecap="round" />';
    },
    gaffe: function () {
        return interrogation(11.2, true) + interrogation(21, true);
    }
};


let compteurIcones = 0;


export function iconeCategorie(categorie, taille) {
    const info = CATEGORIES[categorie];
    if (!info) {
        return '';
    }

    const t = taille || 24;
    compteurIcones++;
    const id = 'degrade-' + categorie + '-' + compteurIcones;
    const symbole = SYMBOLES[categorie]();

    return '<svg class="icone-categorie" width="' + t + '" height="' + t + '" viewBox="0 0 32 32" aria-label="' + info.nom + '">'
        + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">'
        + '<stop offset="0" stop-color="' + eclaircir(info.couleur, 0.28) + '" />'
        + '<stop offset="1" stop-color="' + info.couleur + '" />'
        + '</linearGradient></defs>'
        + '<circle cx="16" cy="16" r="15.5" fill="' + info.couleur + '" />'
        + '<circle cx="16" cy="16" r="14" fill="url(#' + id + ')" />'
        + '<g fill="rgba(0,0,0,0.22)" stroke="rgba(0,0,0,0.22)" transform="translate(0 1.1)">' + symbole + '</g>'
        + '<g fill="#fff" stroke="#fff">' + symbole + '</g>'
        + '</svg>';
}


// Petite pastille ronde avec le symbole (HTML)
export function pastille(categorie, taille) {
    const info = CATEGORIES[categorie];
    if (!info) {
        return '';
    }

    let pixels = 24;
    if (taille === 'grand') {
        pixels = 42;
    }
    if (taille === 'petit') {
        pixels = 19;
    }

    return '<span class="pastille" title="' + info.nom + '">' + iconeCategorie(categorie, pixels) + '</span>';
}
