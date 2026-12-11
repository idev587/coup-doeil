// =============================================================
//  categories.js
//  Les catégories de coups : nom, couleur et symbole.
//  L'ordre ici est l'ordre d'affichage dans le bilan.
// =============================================================

export const CATEGORIES = {
    brillant:    { nom: 'Brillant',       couleur: '#1fc7b6', symbole: '!!', phrase: 'est brillant' },
    genial:      { nom: 'Génial',         couleur: '#5b8def', symbole: '!',  phrase: 'est génial' },
    meilleur:    { nom: 'Meilleur',       couleur: '#5fbf4a', symbole: '★',  phrase: 'est le meilleur coup' },
    excellent:   { nom: 'Excellent',      couleur: '#8fca5b', symbole: '✦',  phrase: 'est excellent' },
    bon:         { nom: 'Bon',            couleur: '#9eb38d', symbole: '✓',  phrase: 'est un bon coup' },
    theorie:     { nom: 'Théorie',        couleur: '#c09a6b', symbole: '≡',  phrase: 'est un coup de théorie' },
    force:       { nom: 'Forcé',          couleur: '#8a93a6', symbole: '→',  phrase: 'est forcé' },
    imprecision: { nom: 'Imprécision',    couleur: '#f2c94c', symbole: '?!', phrase: 'est une imprécision' },
    erreur:      { nom: 'Erreur',         couleur: '#f5994a', symbole: '?',  phrase: 'est une erreur' },
    rate:        { nom: 'Occasion ratée', couleur: '#f06a7a', symbole: '✕',  phrase: 'rate une occasion' },
    gaffe:       { nom: 'Gaffe',          couleur: '#e5453a', symbole: '??', phrase: 'est une gaffe' }
};

export const ORDRE_CATEGORIES = [
    'brillant', 'genial', 'meilleur', 'excellent', 'bon', 'theorie',
    'imprecision', 'erreur', 'rate', 'gaffe'
];

// Les catégories qu'on considère comme des "fautes"
export const FAUTES = ['imprecision', 'erreur', 'rate', 'gaffe'];

// Les catégories à montrer comme des points sur le graphique
export const MARQUANTES = ['brillant', 'genial', 'erreur', 'rate', 'gaffe'];


// Petite pastille ronde avec le symbole (HTML)
export function pastille(categorie, taille) {
    const info = CATEGORIES[categorie];
    if (!info) {
        return '';
    }

    let classe = 'pastille';
    if (taille === 'grand') {
        classe = 'pastille pastille-grand';
    }
    if (taille === 'petit') {
        classe = 'pastille pastille-petit';
    }

    return '<span class="' + classe + '" style="background:' + info.couleur + '" title="' + info.nom + '">'
        + info.symbole + '</span>';
}
