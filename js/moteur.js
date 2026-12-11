// =============================================================
//  moteur.js
//  Parle avec Stockfish (le moteur d'échecs), qui tourne dans
//  un "Web Worker" : un petit programme à part dans le navigateur,
//  pour que la page ne gèle pas pendant l'analyse.
//
//  On lui envoie des commandes texte (le protocole UCI) :
//     "position fen ..."   -> la position à analyser
//     "go depth 18"        -> cherche jusqu'à la profondeur 18
//  Il répond avec des lignes "info ..." puis "bestmove e2e4".
// =============================================================


const FICHIER_MOTEUR = 'engine/stockfish-19-lite-single.js';


export class Moteur {

    constructor() {
        this.worker = null;
        this.attente = null;        // la fonction à appeler quand une réponse arrive
        this.lignes = {};           // meilleures lignes trouvées (1 = meilleure, 2 = deuxième)
        this.pret = false;
    }


    // Démarre Stockfish et attend qu'il soit prêt
    async demarrer() {
        if (this.pret) {
            return;
        }

        this.worker = new Worker(FICHIER_MOTEUR);

        const moi = this;
        this.worker.onmessage = function (evenement) {
            moi.recevoir(evenement.data);
        };

        await this.envoyerEtAttendre('uci', 'uciok');
        this.envoyer('setoption name Hash value 32');
        this.envoyer('setoption name MultiPV value 2');
        await this.envoyerEtAttendre('isready', 'readyok');

        this.pret = true;
    }


    envoyer(commande) {
        this.worker.postMessage(commande);
    }


    // Envoie une commande et attend une ligne qui commence par "motAttendu"
    envoyerEtAttendre(commande, motAttendu) {
        const moi = this;

        return new Promise(function (resoudre) {
            moi.attente = { mot: motAttendu, resoudre: resoudre };
            moi.envoyer(commande);
        });
    }


    // Appelé pour chaque ligne envoyée par Stockfish
    recevoir(ligne) {
        if (typeof ligne !== 'string') {
            return;
        }

        if (ligne.indexOf('info') === 0 && ligne.indexOf(' pv ') !== -1) {
            this.lireInfo(ligne);
        }

        if (this.attente && ligne.indexOf(this.attente.mot) === 0) {
            const resoudre = this.attente.resoudre;
            this.attente = null;
            resoudre(ligne);
        }
    }


    // Lit une ligne comme :
    // info depth 18 seldepth 25 multipv 1 score cp 34 nodes ... pv e2e4 e7e5 g1f3
    lireInfo(ligne) {
        // Les lignes "lowerbound/upperbound" ne sont pas finales : on les ignore
        if (ligne.indexOf('lowerbound') !== -1 || ligne.indexOf('upperbound') !== -1) {
            return;
        }

        const mots = ligne.split(' ');
        let numero = 1;
        let profondeur = 0;
        let type = null;
        let valeur = 0;
        let pv = [];

        for (let i = 0; i < mots.length; i++) {
            if (mots[i] === 'multipv') {
                numero = parseInt(mots[i + 1]);
            }
            if (mots[i] === 'depth') {
                profondeur = parseInt(mots[i + 1]);
            }
            if (mots[i] === 'score') {
                type = mots[i + 1];                 // "cp" ou "mate"
                valeur = parseInt(mots[i + 2]);
            }
            if (mots[i] === 'pv') {
                pv = mots.slice(i + 1);
                break;
            }
        }

        if (type === null) {
            return;
        }

        this.lignes[numero] = {
            profondeur: profondeur,
            type: type,
            valeur: valeur,
            pv: pv
        };
    }


    // Analyse une position (FEN) et renvoie les 2 meilleures lignes.
    // Les scores sont du point de vue du joueur qui doit jouer.
    async analyser(fen, profondeur) {
        await this.demarrer();

        this.lignes = {};
        this.envoyer('position fen ' + fen);
        const fin = await this.envoyerEtAttendre('go depth ' + profondeur, 'bestmove');

        const resultat = [];
        if (this.lignes[1]) {
            resultat.push(this.lignes[1]);
        }
        if (this.lignes[2]) {
            resultat.push(this.lignes[2]);
        }

        let meilleurCoup = fin.split(' ')[1];
        if (resultat.length > 0 && resultat[0].pv.length > 0) {
            meilleurCoup = resultat[0].pv[0];
        }

        return { lignes: resultat, meilleur: meilleurCoup };
    }


    // Nouvelle partie : on vide la mémoire du moteur
    async nouvellePartie() {
        await this.demarrer();
        this.envoyer('ucinewgame');
        await this.envoyerEtAttendre('isready', 'readyok');
    }


    arreter() {
        if (this.worker) {
            this.worker.terminate();
        }
        this.worker = null;
        this.pret = false;
        this.attente = null;
    }
}
