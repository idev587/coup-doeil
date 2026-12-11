// =============================================================
//  pgn.js
//  Lit le texte PGN d'une partie chess.com.
//  Donne : les en-têtes (joueurs, cadence...) et la liste des coups
//  avec le temps qui restait sur l'horloge après chaque coup.
// =============================================================


// Transforme "0:02:58.4" ou "2:58" en secondes (178.4)
function enSecondes(texte) {
    const morceaux = texte.split(':');
    let total = 0;

    for (let i = 0; i < morceaux.length; i++) {
        total = total * 60 + parseFloat(morceaux[i]);
    }

    return total;
}


// Saute une variante entre parenthèses ( ... ), même s'il y en a d'autres dedans
function finDeVariante(corps, debut) {
    let profondeur = 0;

    for (let i = debut; i < corps.length; i++) {
        if (corps[i] === '(') {
            profondeur++;
        }
        if (corps[i] === ')') {
            profondeur--;
            if (profondeur === 0) {
                return i;
            }
        }
    }

    return corps.length - 1;
}


export function lirePgn(texte) {
    const entetes = {};
    const coups = [];

    // 1) Séparer les en-têtes [Cle "Valeur"] du reste (les coups)
    const lignes = texte.split('\n');
    let corps = '';

    for (let i = 0; i < lignes.length; i++) {
        const ligne = lignes[i].trim();
        const trouve = ligne.match(/^\[(\w+)\s+"(.*)"\]$/);

        if (trouve) {
            entetes[trouve[1]] = trouve[2];
        } else {
            corps = corps + ligne + ' ';
        }
    }

    // 2) Lire les coups un par un
    let i = 0;

    while (i < corps.length) {
        const c = corps[i];

        // Commentaire { ... } : on y cherche l'horloge [%clk 0:02:58]
        if (c === '{') {
            let fin = corps.indexOf('}', i);
            if (fin === -1) {
                fin = corps.length;
            }

            const commentaire = corps.slice(i + 1, fin);
            const horloge = commentaire.match(/\[%clk\s+([\d:.]+)\]/);

            if (horloge && coups.length > 0) {
                coups[coups.length - 1].horloge = enSecondes(horloge[1]);
            }

            i = fin + 1;
            continue;
        }

        // Variante ( ... ) : on l'ignore
        if (c === '(') {
            i = finDeVariante(corps, i) + 1;
            continue;
        }

        // Espace : on avance
        if (c === ' ' || c === '\t' || c === '\r') {
            i++;
            continue;
        }

        // Un "mot" : numéro de coup, coup, ou résultat
        let fin = i;
        while (fin < corps.length && corps[fin] !== ' ' && corps[fin] !== '{' && corps[fin] !== '(') {
            fin++;
        }

        let mot = corps.slice(i, fin);
        i = fin;

        // Enlever le numéro collé au coup : "1.e4" ou "1...e5"
        mot = mot.replace(/^\d+\.+/, '');

        if (mot === '') {
            continue;
        }

        // Résultat de la partie ou annotation $1 : on ignore
        if (mot === '1-0' || mot === '0-1' || mot === '1/2-1/2' || mot === '*' || mot[0] === '$') {
            continue;
        }

        // Enlever les ! et ? que certains PGN ajoutent
        mot = mot.replace(/[!?]+$/, '');

        coups.push({ san: mot, horloge: null });
    }

    return { entetes: entetes, coups: coups };
}


// Lit la cadence "600+5" -> { base: 600, increment: 5 }
// Pour le "Journalier" (ex. "1/86400"), il n'y a pas d'horloge utile.
export function lireCadence(texte) {
    if (!texte || texte.indexOf('/') !== -1) {
        return null;
    }

    const morceaux = texte.split('+');
    const base = parseFloat(morceaux[0]);
    let increment = 0;

    if (morceaux.length > 1) {
        increment = parseFloat(morceaux[1]);
    }

    if (isNaN(base)) {
        return null;
    }

    return { base: base, increment: increment };
}
