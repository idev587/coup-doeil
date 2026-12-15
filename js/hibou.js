// =============================================================
//  hibou.js
//  Le coach du site : un petit hibou (pour « Coup d'Œil » 🦉).
//  Il change de tête selon le coup :
//    'bravo'   -> coup brillant / excellent
//    'content' -> bon coup
//    'neutre'  -> imprécision, attente
//    'inquiet' -> erreur, gaffe
// =============================================================

export function humeurDuCoup(categorie) {
    if (categorie === 'brillant' || categorie === 'genial') {
        return 'bravo';
    }
    if (categorie === 'erreur' || categorie === 'gaffe' || categorie === 'rate') {
        return 'inquiet';
    }
    if (categorie === 'imprecision') {
        return 'neutre';
    }
    return 'content';
}


let compteur = 0;


export function hibou(humeur) {
    // Chaque dessin a ses propres noms de dégradés (sinon le navigateur
    // peut prendre ceux d'un hibou caché et le corps devient invisible)
    compteur++;
    const n = String(compteur);

    // Les sourcils changent selon l'humeur
    let sourcils = '';
    if (humeur === 'inquiet') {
        sourcils = '<path d="M24 27 L42 31" /><path d="M76 27 L58 31" />';
    } else if (humeur === 'neutre') {
        sourcils = '<path d="M25 29 L43 29" /><path d="M57 29 L75 29" />';
    } else {
        sourcils = '<path d="M24 30 Q33 22 43 28" /><path d="M57 28 Q67 22 76 30" />';
    }

    // Les yeux : ronds, ou fermés de joie pour "bravo"
    let yeux = '';
    if (humeur === 'bravo') {
        yeux = '<circle cx="34" cy="44" r="14" fill="#fff" /><circle cx="66" cy="44" r="14" fill="#fff" />'
            + '<path d="M25 46 Q34 36 43 46" fill="none" stroke="#1b1f2e" stroke-width="4" stroke-linecap="round" />'
            + '<path d="M57 46 Q66 36 75 46" fill="none" stroke="#1b1f2e" stroke-width="4" stroke-linecap="round" />';
    } else {
        yeux = '<g class="hibou-yeux">'
            + '<circle cx="34" cy="44" r="14" fill="#fff" /><circle cx="66" cy="44" r="14" fill="#fff" />'
            + '<circle cx="35" cy="45" r="8.5" fill="url(#hibou-iris' + n + ')" /><circle cx="65" cy="45" r="8.5" fill="url(#hibou-iris' + n + ')" />'
            + '<circle cx="35" cy="45" r="4.2" fill="#0b0e15" /><circle cx="65" cy="45" r="4.2" fill="#0b0e15" />'
            + '<circle cx="37.5" cy="42" r="1.8" fill="#fff" /><circle cx="67.5" cy="42" r="1.8" fill="#fff" />'
            + '</g>';
    }

    // Des petites étoiles quand c'est "bravo"
    let etoiles = '';
    if (humeur === 'bravo') {
        etoiles = '<g class="hibou-etoiles" fill="#ffd166">'
            + '<path d="M8 14 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" />'
            + '<path d="M90 8 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" />'
            + '</g>';
    }

    // La bouche (le bec) un peu ouvert si inquiet
    let bec = '<path d="M45 56 L55 56 L50 64 Z" fill="#ffb547" />';
    if (humeur === 'inquiet') {
        bec = '<path d="M45 57 L55 57 L50 62 Z" fill="#ffb547" /><path d="M46 64 Q50 61 54 64" fill="none" stroke="#ffb547" stroke-width="2" stroke-linecap="round" />';
    }

    return '<svg class="hibou-svg hibou-' + humeur + '" viewBox="0 0 100 100" aria-hidden="true">'
        + '<defs>'
        + '<linearGradient id="hibou-corps' + n + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b7bff" /><stop offset="1" stop-color="#4b3fd1" /></linearGradient>'
        + '<linearGradient id="hibou-ventre' + n + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8d2ff" /><stop offset="1" stop-color="#a9a0ff" /></linearGradient>'
        + '<radialGradient id="hibou-iris' + n + '"><stop offset="0.3" stop-color="#22d3ee" /><stop offset="1" stop-color="#5b8def" /></radialGradient>'
        + '</defs>'
        + etoiles
        // les aigrettes (oreilles)
        + '<path d="M20 26 L16 6 L34 18 Z" fill="url(#hibou-corps' + n + ')" />'
        + '<path d="M80 26 L84 6 L66 18 Z" fill="url(#hibou-corps' + n + ')" />'
        // le corps
        + '<ellipse cx="50" cy="54" rx="38" ry="40" fill="url(#hibou-corps' + n + ')" />'
        + '<ellipse cx="50" cy="72" rx="22" ry="20" fill="url(#hibou-ventre' + n + ')" />'
        + '<path d="M42 70 q4 4 8 0 q4 4 8 0 M44 78 q3 3 6 0 q3 3 6 0" fill="none" stroke="#8b7bff" stroke-width="1.6" stroke-linecap="round" />'
        // les ailes
        + '<ellipse cx="14" cy="62" rx="7" ry="16" fill="#4b3fd1" transform="rotate(12 14 62)" />'
        + '<ellipse cx="86" cy="62" rx="7" ry="16" fill="#4b3fd1" transform="rotate(-12 86 62)" />'
        // les pattes
        + '<path d="M38 92 l-3 5 M41 92 v6 M44 92 l3 5 M56 92 l-3 5 M59 92 v6 M62 92 l3 5" stroke="#ffb547" stroke-width="2.4" stroke-linecap="round" />'
        + yeux
        + '<g fill="none" stroke="#1b1f2e" stroke-width="3.5" stroke-linecap="round">' + sourcils + '</g>'
        + bec
        + '</svg>';
}
