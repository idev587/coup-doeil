// =============================================================
//  icones.js
//  Petites icônes en SVG (dessinées à la main)
// =============================================================

function svg(contenu, taille) {
    const t = taille || 18;
    return '<svg class="icone" width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + contenu + '</svg>';
}

export const ICONES = {
    bullet: svg('<path d="M5 19l4-4"/><path d="M9 15l6-10 4 4-10 6z"/><path d="M14 6l4 4"/>'),
    blitz: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    rapid: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>'),
    daily: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    debut: svg('<path d="M18 6l-8 6 8 6"/><path d="M6 6v12"/>'),
    precedent: svg('<path d="M15 6l-6 6 6 6"/>'),
    suivant: svg('<path d="M9 6l6 6-6 6"/>'),
    fin: svg('<path d="M6 6l8 6-8 6"/><path d="M18 6v12"/>'),
    tourner: svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'),
    lien: svg('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    retour: svg('<path d="M15 6l-6 6 6 6"/>'),
    eclair: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 14),
    cible: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
    sablier: svg('<path d="M6 2h12M6 22h12"/><path d="M7 2c0 5 10 6 10 10s-10 5-10 10"/><path d="M17 2c0 5-10 6-10 10s10 5 10 10"/>'),
    main: svg('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5"/><path d="M14 10.5V5.5a1.5 1.5 0 0 1 3 0v5"/><path d="M17 10.5V8a1.5 1.5 0 0 1 3 0v6c0 4-2.5 7-6.5 7h-1c-2.4 0-3.8-.9-5.2-2.6L4.6 15a1.6 1.6 0 0 1 2.4-2l1 1"/>', 16),
    son: svg('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>', 20),
    sonCoupe: svg('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>', 20),
    etoile: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', 16),
    reessayer: svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>', 16),
    ampoule: svg('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', 17),
    oeil: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 17),
    loupe: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 18),
    livre: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7M8 11h5"/>', 17),
    coche: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20),
    eclairGros: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 20),
    trophee: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8 21h8M9 17h6"/>')
};


export function iconeCadence(cadence) {
    if (ICONES[cadence]) {
        return ICONES[cadence];
    }
    return ICONES.rapid;
}
