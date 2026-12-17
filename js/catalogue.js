// =============================================================
//  catalogue.js
//  Le catalogue des ouvertures conseillées : pour chacune,
//  les idées, la ligne de base et les variantes selon ce que
//  joue l'adversaire ("Si les Blancs jouent ... -> tu joues ...").
//
//  Les coups sont écrits en notation anglaise (comme chess.com),
//  séparés par des espaces, depuis le tout début de la partie.
//  Chaque ligne a été vérifiée avec chess.js et le livre lichess.
// =============================================================

export const CATALOGUE = [

    // ---------------------------------------------------------
    //  AVEC LES NOIRS, CONTRE 1.e4
    // ---------------------------------------------------------
    {
        id: 'francaise',
        nom: 'Défense française',
        familles: ['Défense française'],
        couleur: 'b',
        contre: '1.e4',
        style: 'Solide',
        resume: 'Contre 1.e4, tu joues ...e6 puis ...d5. Une défense solide : les Blancs ont plus d\'espace, toi tu attaques leur centre.',
        idees: [
            'Tes pions e6 et d5 forment un mur solide au centre.',
            'Le coup clé : ...c5, pour attaquer le pion d4 (la base de la chaîne blanche).',
            'Quand les Blancs poussent e5, ton cavalier recule en d7 et tu frappes avec ...c5 (et parfois ...f6).',
            'Ton fou c8 est souvent coincé derrière e6 : ne le laisse pas mourir, cherche à l\'échanger ou à le sortir.'
        ],
        base: 'e4 e6 d4 d5',
        variantes: [
            {
                nom: 'Variante classique',
                nomEn: 'Classical Variation',
                si: 'Si les Blancs jouent 3.Nc3 puis 4.Bg5',
                coups: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5',
                idee: 'Ton cavalier f6 attaque e4. Après e5, il recule en d7, les fous s\'échangent et tu frappes le centre avec ...c5.'
            },
            {
                nom: 'Variante Steinitz',
                nomEn: 'Steinitz Variation',
                si: 'Si les Blancs jouent 3.Nc3 Nf6 4.e5',
                coups: 'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3 cxd4 Nxd4 Bc5',
                idee: 'Les Blancs prennent de l\'espace avec e5 et f4. Toi : ...c5 et ...Nc6 contre d4, puis ton fou vient en c5.'
            },
            {
                nom: 'Variante d\'avance',
                nomEn: 'Advance Variation',
                si: 'Si les Blancs jouent 3.e5',
                coups: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2 Na5',
                idee: 'Attaque tout de suite d4 : ...c5, ...Nc6 et ...Qb6, trois pièces contre ce pion. Avec ...c4, tu bloques l\'aile dame.'
            },
            {
                nom: 'Variante Tarrasch',
                nomEn: 'Tarrasch Variation',
                si: 'Si les Blancs jouent 3.Nd2',
                coups: 'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 cxd4 cxd4 f6',
                idee: 'Même plan qu\'en classique : ...Nfd7, ...c5 et ...Nc6. Puis ...f6 pour casser la pointe e5.'
            },
            {
                nom: 'Variante d\'échange',
                nomEn: 'Exchange Variation',
                si: 'Si les Blancs jouent 3.exd5',
                coups: 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O Bg5 Bg4',
                idee: 'Position calme et symétrique. Bonne nouvelle : ton fou c8 est libre. Développe tout et roque.'
            },
            {
                nom: 'Variante du cavalier',
                nomEn: 'Knight Variation',
                si: 'Si les Blancs jouent 2.Nf3 (au lieu de 2.d4)',
                coups: 'e4 e6 Nf3 d5 Nc3 Nf6 e5 Nfd7 d4 c5 dxc5 Nc6 Bf4 Bxc5 Bd3 f6',
                idee: 'Joue quand même ...d5. Souvent, ça revient à une française normale : ...Nfd7, ...c5, ...Nc6.'
            },
            {
                nom: 'Cavalier dame (2.Nc3)',
                nomEn: 'Queen\'s Knight',
                si: 'Si les Blancs jouent 2.Nc3',
                coups: 'e4 e6 Nc3 d5 d4 Nf6 Bg5 Be7 e5 Nfd7',
                idee: 'Joue ...d5. Après d4, tu retombes dans la variante classique.'
            },
            {
                nom: 'Attaque est-indienne',
                nomEn: 'King\'s Indian Attack',
                si: 'Si les Blancs jouent 2.d3',
                coups: 'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6 Bg2 Be7 O-O O-O Re1 b5',
                idee: 'Les Blancs attaquent ton roi avec e5 et leurs pièces. Toi, fonce à l\'aile dame avec ...b5 puis ...b4.'
            }
        ]
    },

    {
        id: 'caro-kann',
        nom: 'Défense Caro-Kann',
        familles: ['Défense Caro-Kann'],
        couleur: 'b',
        contre: '1.e4',
        style: 'Très solide',
        resume: 'Contre 1.e4, tu joues ...c6 puis ...d5. Comme la française, mais ton fou c8 sort AVANT de jouer ...e6.',
        idees: [
            '...c6 prépare ...d5 : tu attaques e4 tout de suite.',
            'Ton fou c8 sort en f5 (ou g4) avant ...e6 : il n\'est jamais enfermé.',
            'Position très solide : peu de pièges, idéal pour jouer tranquille.'
        ],
        base: 'e4 c6 d4 d5',
        variantes: [
            {
                nom: 'Variante classique',
                nomEn: 'Classical Variation',
                si: 'Si les Blancs jouent 3.Nc3',
                coups: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6',
                idee: 'Tu prends en e4 et ton fou sort en f5. Contre h4-h5, réponds ...h6 et garde ton fou sur la diagonale.'
            },
            {
                nom: 'Variante d\'avance',
                nomEn: 'Advance Variation',
                si: 'Si les Blancs jouent 3.e5',
                coups: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 cxd4 Nxd4 Ne7',
                idee: 'Sors ton fou en f5 AVANT ...e6, puis attaque d4 avec ...c5.'
            },
            {
                nom: 'Variante d\'échange',
                nomEn: 'Exchange Variation',
                si: 'Si les Blancs jouent 3.exd5 puis 4.Bd3',
                coups: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7',
                idee: 'Position symétrique. Développe ...Nc6, ...Nf6 et sors ton fou en g4.'
            },
            {
                nom: 'Attaque Panov',
                nomEn: 'Panov Attack',
                si: 'Si les Blancs jouent 3.exd5 cxd5 4.c4',
                coups: 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7',
                idee: 'Les Blancs attaquent ton pion d5. Défends-le avec ...Nf6 et ...e6, puis roque.'
            },
            {
                nom: 'Variante des deux cavaliers',
                nomEn: 'Two Knights Attack',
                si: 'Si les Blancs jouent 2.Nc3 et 3.Nf3',
                coups: 'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d4 Nf6',
                idee: 'Cloue le cavalier avec ...Bg4, échange-le, puis ...e6 et ...Nf6 : très solide.'
            },
            {
                nom: 'Contre 2.d3',
                nomEn: 'Breyer Variation',
                si: 'Si les Blancs jouent 2.d3',
                coups: 'e4 c6 d3 d5 Nd2 e5 Ngf3 Bd6 g3 Nf6 Bg2 O-O O-O',
                idee: 'Les Blancs jouent lentement : prends le centre avec ...d5 et ...e5.'
            }
        ]
    },

    {
        id: 'e5-noirs',
        nom: 'Réponse 1...e5 (jeu ouvert)',
        familles: ['Partie italienne', 'Partie espagnole', 'Partie écossaise', 'Partie des quatre cavaliers', 'Ouverture du fou', 'Partie viennoise', 'Partie du pion roi'],
        couleur: 'b',
        contre: '1.e4',
        style: 'Classique',
        resume: 'Contre 1.e4, tu joues ...e5 comme les champions. Il faut connaître les réponses aux principales attaques blanches.',
        idees: [
            'Ton pion e5 prend sa part du centre tout de suite.',
            'Développe vite : ...Nc6, ...Nf6, un fou dehors, puis roque.',
            'Attention au pion f7 au début : c\'est la case la plus faible (coup du berger !).'
        ],
        base: 'e4 e5',
        variantes: [
            {
                nom: 'Contre la partie italienne',
                nomEn: 'Italian Game',
                si: 'Si les Blancs jouent 2.Nf3 et 3.Bc4',
                coups: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6',
                idee: 'Mets ton fou en c5 (vers f2), ...Nf6, ...d6 et roque. Le petit ...a6 garde une case de retraite pour ton fou.'
            },
            {
                nom: 'Contre la partie espagnole',
                nomEn: 'Ruy Lopez',
                si: 'Si les Blancs jouent 2.Nf3 et 3.Bb5',
                coups: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
                idee: 'Chasse le fou avec ...a6 puis ...b5, développe ...Nf6 et ...Be7, et roque.'
            },
            {
                nom: 'Contre la partie écossaise',
                nomEn: 'Scotch Game',
                si: 'Si les Blancs jouent 2.Nf3 et 3.d4',
                coups: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5',
                idee: 'Prends en d4, attaque e4 avec ...Nf6. Si e5, la dame en e7 met la pression sur ce pion.'
            },
            {
                nom: 'Contre les quatre cavaliers',
                nomEn: 'Four Knights Game',
                si: 'Si les Blancs jouent 2.Nf3 et 3.Nc3',
                coups: 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6',
                idee: 'Copie les coups blancs : position symétrique et sans risque.'
            },
            {
                nom: 'Contre le coup du berger',
                nomEn: 'Wayward Queen Attack',
                si: 'Si les Blancs jouent 2.Qh5 (ils visent f7)',
                coups: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6 Ne2 Bg7',
                idee: 'Défends e5 avec ...Nc6, puis ...g6 chasse la dame. Après Qf3, ...Nf6 bloque tout. Ne joue jamais ...Nf6 avant ...g6 ici !'
            },
            {
                nom: 'Contre l\'ouverture du fou',
                nomEn: 'Bishop\'s Opening',
                si: 'Si les Blancs jouent 2.Bc4',
                coups: 'e4 e5 Bc4 Nf6 d3 c6 Nf3 d5 Bb3 Bd6',
                idee: 'Attaque e4 avec ...Nf6, puis prends le centre avec ...c6 et ...d5.'
            },
            {
                nom: 'Contre la partie viennoise',
                nomEn: 'Vienna Game',
                si: 'Si les Blancs jouent 2.Nc3',
                coups: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7',
                idee: 'Contre f4, frappe au centre avec ...d5. Ton cavalier s\'installe en e4.'
            }
        ]
    },

    // ---------------------------------------------------------
    //  AVEC LES NOIRS, CONTRE 1.d4
    // ---------------------------------------------------------
    {
        id: 'gambit-dame-refuse',
        nom: 'Gambit dame refusé (contre 1.d4)',
        familles: ['Gambit dame refusé', 'Système de Londres', 'Partie du pion dame', 'Système Colle'],
        couleur: 'b',
        contre: '1.d4',
        style: 'Solide',
        resume: 'Contre 1.d4, tu joues ...d5 et ...e6 : la même structure que ta défense française. Facile à retenir !',
        idees: [
            'Mêmes pions que dans la française : e6 et d5.',
            'Plan simple : ...Nf6, ...Be7, roque, puis ...c5 ou ...b6 et ...Bb7.',
            'Contre le système de Londres, ...c5 et ...Qb6 attaquent b2 tout de suite.'
        ],
        base: 'd4 d5',
        variantes: [
            {
                nom: 'Ligne principale (2.c4)',
                nomEn: 'Queen\'s Gambit Declined',
                si: 'Si les Blancs jouent 2.c4 et 4.Bg5',
                coups: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
                idee: 'Ne prends pas en c4 : garde ton pion d5 avec ...e6. Puis ...Be7, roque, et ...b6 pour sortir ton fou en b7.'
            },
            {
                nom: 'Avec 3.Nf3 et 5.Bf4',
                nomEn: 'Queen\'s Gambit Declined: Harrwitz Attack',
                si: 'Si les Blancs jouent 2.c4 puis 3.Nf3 et Bf4',
                coups: 'd4 d5 c4 e6 Nf3 Nf6 Nc3 Be7 Bf4 O-O e3 c5',
                idee: 'Même idée : ...Nf6, ...Be7, roque, puis ...c5 pour attaquer le centre.'
            },
            {
                nom: 'Variante d\'échange',
                nomEn: 'Exchange Variation',
                si: 'Si les Blancs prennent en d5 (cxd5)',
                coups: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 O-O',
                idee: 'Reprends avec le pion e : ton fou c8 est libéré. ...c6 rend ta chaîne de pions très solide.'
            },
            {
                nom: 'Contre le système de Londres',
                nomEn: 'London System',
                si: 'Si les Blancs jouent 2.Bf4',
                coups: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qc2 Bf5 Qc1 e6',
                idee: 'Attaque tout de suite : ...c5, ...Nc6 et ...Qb6 visent b2 (le fou f4 l\'a laissé sans défense).'
            },
            {
                nom: 'Contre le système Colle',
                nomEn: 'Colle System',
                si: 'Si les Blancs jouent 2.Nf3 et 3.e3',
                coups: 'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3 Nc6 Nbd2 Bd6 O-O O-O',
                idee: 'Développe pareil que les Blancs et joue ...c5 contre d4.'
            }
        ]
    },

    // ---------------------------------------------------------
    //  AVEC LES BLANCS
    // ---------------------------------------------------------
    {
        id: 'italienne',
        nom: 'Partie italienne',
        familles: ['Partie italienne', 'Défense Philidor', 'Défense Petrov'],
        couleur: 'w',
        premier: '1.e4',
        contre: '1...e5',
        style: 'Classique',
        resume: 'Ton ouverture quand tu joues 1.e4 et que les Noirs répondent 1...e5 : 2.Nf3 et 3.Bc4, ton fou vise f7, tu te développes vite et tu roques.',
        idees: [
            'Ton fou c4 vise f7, le point faible des Noirs.',
            'Plan calme et fort : c3, d3, roque, Re1, puis d4 au bon moment.',
            'Connais aussi les réponses à 2...d6 (Philidor) et 2...Nf6 (Petrov).'
        ],
        base: 'e4 e5 Nf3 Nc6 Bc4',
        variantes: [
            {
                nom: 'Giuoco piano',
                nomEn: 'Giuoco Piano',
                si: 'Si les Noirs jouent 3...Bc5',
                coups: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3',
                idee: 'c3 et d3 : centre solide. Roque, Re1, puis h3 empêche ...Bg4. Plus tard, d4.'
            },
            {
                nom: 'Défense des deux cavaliers',
                nomEn: 'Two Knights Defense',
                si: 'Si les Noirs jouent 3...Nf6',
                coups: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3',
                idee: 'Défends e4 avec d3 (simple et solide), roque et joue c3 pour préparer d4.'
            },
            {
                nom: 'Piège : 3...Nd4',
                nomEn: 'Blackburne Shilling Gambit',
                si: 'Si les Noirs jouent 3...Nd4',
                coups: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 c3 Nf6 d3',
                idee: 'Piège ! Ne prends PAS e5 (Nxe5 ?? Qg5 et ça tourne mal). Échange en d4 puis c3.'
            },
            {
                nom: 'Défense Philidor',
                nomEn: 'Philidor Defense',
                si: 'Si les Noirs jouent 2...d6',
                coups: 'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O Re1 c6 a4',
                idee: 'Les Noirs sont passifs : prends le centre avec d4, développe tout, roque.'
            },
            {
                nom: 'Défense Petrov',
                nomEn: 'Petrov\'s Defense',
                si: 'Si les Noirs jouent 2...Nf6',
                coups: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Be7 O-O',
                idee: 'Prends e5, puis recule ton cavalier quand ...d6 l\'attaque. Ne reprends pas en e4 trop vite (piège de la dame en e7).'
            }
        ]
    },

    {
        id: 'alapin',
        nom: 'Sicilienne Alapin (2.c3)',
        familles: ['Défense sicilienne'],
        couleur: 'w',
        premier: '1.e4',
        contre: '1...c5',
        style: 'Simple',
        resume: 'Ton ouverture quand tu joues 1.e4 et que les Noirs répondent 1...c5 (la sicilienne) : tu joues 2.c3 puis d4 et tu prends le centre, sans apprendre des tonnes de théorie.',
        idees: [
            'c3 prépare d4 : tu auras deux pions au centre (d4 et e4).',
            'Beaucoup moins de théorie que la sicilienne ouverte.',
            'Si ...d5 ou ...Nf6, il faut réagir tout de suite (voir les variantes).'
        ],
        base: 'e4 c5 c3',
        variantes: [
            {
                nom: 'Contre 2...d5',
                nomEn: 'Alapin Variation',
                si: 'Si les Noirs jouent 2...d5',
                coups: 'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2 Nc6 O-O',
                idee: 'Prends en d5 : la dame noire sort tôt. Joue d4, développe et roque.'
            },
            {
                nom: 'Contre 2...Nf6',
                nomEn: 'Alapin Variation',
                si: 'Si les Noirs jouent 2...Nf6',
                coups: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4',
                idee: 'Chasse le cavalier avec e5, puis d4 : tu as un beau centre.'
            },
            {
                nom: 'Contre 2...e6',
                nomEn: 'Alapin Variation',
                si: 'Si les Noirs jouent 2...e6',
                coups: 'e4 c5 c3 e6 d4 d5 e5 Nc6 Nf3',
                idee: 'Joue d4 puis e5 : ça ressemble à la française, variante d\'avance.'
            },
            {
                nom: 'Contre 2...Nc6',
                nomEn: 'Alapin Variation',
                si: 'Si les Noirs jouent 2...Nc6',
                coups: 'e4 c5 c3 Nc6 d4 cxd4 cxd4 d5 exd5 Qxd5 Nf3 e5 Nc3 Bb4',
                idee: 'Joue d4 quand même. Après les échanges, ton Nc3 attaque la dame noire.'
            },
            {
                nom: 'Contre 2...d6',
                nomEn: 'Alapin Variation',
                si: 'Si les Noirs jouent 2...d6',
                coups: 'e4 c5 c3 d6 d4 Nf6 Bd3 Nc6 Nf3',
                idee: 'Prends le centre avec d4, défends e4 avec Bd3, développe.'
            }
        ]
    },

    {
        id: 'londres',
        nom: 'Système de Londres',
        familles: ['Système de Londres', 'Partie du pion dame', 'Défense indienne'],
        couleur: 'w',
        premier: '1.d4',
        contre: '1...d5 / 1...Nf6',
        style: 'Système',
        resume: 'Ton ouverture avec 1.d4 puis 2.Bf4 : tu joues presque toujours les mêmes coups, peu importe ce que répondent les Noirs.',
        idees: [
            'Toujours le même schéma : d4, Bf4, e3, Nf3, c3, Nbd2, Bd3.',
            'Ton fou f4 sort AVANT e3 (sinon il est enfermé).',
            'Attention à ...c5 et ...Qb6 : ton pion b2 n\'est plus défendu par le fou.'
        ],
        base: 'd4',
        variantes: [
            {
                nom: 'Contre 1...d5',
                nomEn: 'London System',
                si: 'Si les Noirs jouent 1...d5 et ...Nf6',
                coups: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3',
                idee: 'Le schéma complet du Londres. Contre ...Bd6, recule en g3 pour garder ton fou.'
            },
            {
                nom: 'Contre 2...c5 et ...Qb6',
                nomEn: 'London System',
                si: 'Si les Noirs jouent 2...c5 puis ...Qb6',
                coups: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qc2 Bf5 Qc1',
                idee: 'Défends b2 avec Qb3. Si ...c4, ta dame recule en c2 puis c1.'
            },
            {
                nom: 'Contre 2...Bf5',
                nomEn: 'London System',
                si: 'Si les Noirs copient avec 2...Bf5',
                coups: 'd4 d5 Bf4 Bf5 e3 e6 c4 Bb4+ Nc3 Nf6 Qb3',
                idee: 'Le fou f5 a quitté c8 : b7 est faible. Joue c4 et Qb3 pour l\'attaquer.'
            },
            {
                nom: 'Contre 1...Nf6 et ...g6',
                nomEn: 'London System',
                si: 'Si les Noirs jouent 1...Nf6 et ...g6 (setup est-indien)',
                coups: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 c5 c3',
                idee: 'Même schéma. h3 garde une case h2 pour ton fou si ...Nh5 l\'attaque.'
            },
            {
                nom: 'Contre 1...Nf6 et ...e6',
                nomEn: 'London System',
                si: 'Si les Noirs jouent 1...Nf6 et ...e6',
                coups: 'd4 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nd2 d5 Ngf3 Bd6 Bg3',
                idee: 'Le même plan qu\'au premier exemple : c3, Nd2, Ngf3, Bg3.'
            }
        ]
    },

    {
        id: 'gambit-dame',
        nom: 'Gambit dame',
        familles: ['Gambit dame', 'Gambit dame refusé', 'Gambit dame accepté', 'Défense slave'],
        couleur: 'w',
        premier: '1.d4',
        contre: '1...d5',
        style: 'Classique',
        resume: 'Ton ouverture avec 1.d4 quand les Noirs répondent 1...d5 : 2.c4, tu « offres » le pion c4 pour attirer le pion d5 et gagner le centre.',
        idees: [
            'Ce n\'est pas un vrai gambit : si les Noirs prennent c4, tu le reprends presque toujours.',
            'But : chasser le pion d5 pour jouer e4 et avoir le centre.',
            'Développe Nc3, Nf3, Bg5 (ou Bf4) et roque.'
        ],
        base: 'd4 d5 c4',
        variantes: [
            {
                nom: 'Gambit dame refusé',
                nomEn: 'Queen\'s Gambit Declined',
                si: 'Si les Noirs jouent 2...e6',
                coups: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
                idee: 'Développe et cloue le cavalier f6 avec Bg5. Plus tard, cxd5 ou Rc1 pour l\'aile dame.'
            },
            {
                nom: 'Gambit dame accepté',
                nomEn: 'Queen\'s Gambit Accepted',
                si: 'Si les Noirs prennent avec 2...dxc4',
                coups: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6',
                idee: 'Pas de panique : e3 puis Bxc4 reprend le pion. Tu as le centre et un bon développement.'
            },
            {
                nom: 'Défense slave',
                nomEn: 'Slav Defense',
                si: 'Si les Noirs jouent 2...c6',
                coups: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4',
                idee: 'Si ...dxc4, a4 empêche ...b5 qui garderait le pion. Puis e3 et Bxc4.'
            },
            {
                nom: 'Contre-gambit Albin',
                nomEn: 'Albin Countergambit',
                si: 'Si les Noirs jouent 2...e5',
                coups: 'd4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3',
                idee: 'Prends le pion. Développe Nf3 et g3-Bg2 : ton fou visera b7.'
            }
        ]
    }
];


// Trouve une ouverture du catalogue par son id
export function trouverDansCatalogue(id) {
    for (let i = 0; i < CATALOGUE.length; i++) {
        if (CATALOGUE[i].id === id) {
            return CATALOGUE[i];
        }
    }
    return null;
}


// Trouve l'ouverture du catalogue qui correspond à une famille (ex. "Défense française")
// et à ta couleur ('w' ou 'b'). Renvoie null si aucune.
export function catalogueDeLaFamille(famille, couleur) {
    for (let i = 0; i < CATALOGUE.length; i++) {
        const o = CATALOGUE[i];
        if (o.couleur === couleur && o.familles.indexOf(famille) !== -1) {
            return o;
        }
    }
    return null;
}



// -------------------------------------------------------------
//  AVEC LES NOIRS : quoi jouer contre chaque ouverture des Blancs
//  (ouverture des Blancs -> la meilleure réponse pour toi)
// -------------------------------------------------------------
export const GUIDE_NOIRS = [
    {
        blancs: 'Pion roi', coups: '1.e4',
        toi: 'Défense française', tesCoups: '1...e6 puis 2...d5',
        pourquoi: 'Ta défense préférée : solide, et tu attaques le centre avec ...c5.',
        autre: 'Caro-Kann (1...c6) ou 1...e5',
        fiche: 'francaise'
    },
    {
        blancs: 'Pion dame', coups: '1.d4',
        toi: 'Gambit dame refusé', tesCoups: '1...d5 puis ...e6',
        pourquoi: 'Les mêmes pions e6 et d5 que dans ta française : rien de nouveau à apprendre côté plans.',
        autre: 'Défense slave (...d5 et ...c6)',
        fiche: 'gambit-dame-refuse'
    },
    {
        blancs: 'Système de Londres', coups: '1.d4 et 2.Bf4',
        toi: '...c5 et ...Qb6', tesCoups: '1...d5 2.Bf4 c5 3.e3 Nc6 4.c3 Qb6',
        pourquoi: 'Le fou f4 a quitté c1 : le pion b2 n\'est plus défendu, ta dame l\'attaque tout de suite.',
        autre: 'Le schéma calme ...Nf6, ...e6, ...Bd6',
        fiche: 'gambit-dame-refuse'
    },
    {
        blancs: 'Système Colle', coups: '1.d4, Nf3, e3 et Bd3',
        toi: 'Gambit dame refusé (schéma ...c5)', tesCoups: '...d5, ...Nf6, ...e6, ...c5, ...Nc6',
        pourquoi: 'Les Blancs jouent lentement : développe pareil et attaque d4 avec ...c5.',
        autre: 'Fianchetto ...g6 et ...Bg7',
        fiche: 'gambit-dame-refuse'
    },
    {
        blancs: 'Partie anglaise', coups: '1.c4',
        toi: '1...e6 puis ...d5', tesCoups: '1...e6 2.Nc3 d5',
        pourquoi: 'Ça retombe souvent dans un gambit dame refusé (tes pions e6 et d5).',
        autre: '1...e5 (une sicilienne à l\'envers)',
        fiche: 'gambit-dame-refuse'
    },
    {
        blancs: 'Ouverture Réti', coups: '1.Nf3',
        toi: '1...d5 puis ...Nf6 et ...e6', tesCoups: '1...d5 2.g3 Nf6 3.Bg2 e6',
        pourquoi: 'Le même schéma solide : pions e6-d5, développement et roque.',
        autre: '1...Nf6',
        fiche: 'gambit-dame-refuse'
    },
    {
        blancs: 'Ouverture Bird', coups: '1.f4',
        toi: '1...d5 puis ...Nf6', tesCoups: '1...d5 2.Nf3 Nf6 3.e3 g6',
        pourquoi: 'Prends le centre avec d5 : la case e4 est la clé, ne laisse pas les Blancs s\'y installer.',
        autre: 'Gambit From (1...e5), plus risqué',
        fiche: null
    },
    {
        blancs: 'Ouverture Larsen', coups: '1.b3',
        toi: '1...e5 puis ...Nc6', tesCoups: '1...e5 2.Bb2 Nc6',
        pourquoi: 'Le fou b2 vise e5 : prends le centre et défends e5 avec ...Nc6 (puis ...d6 ou ...Bd6).',
        autre: '1...d5',
        fiche: null
    },
    {
        blancs: 'Ouverture hongroise', coups: '1.g3',
        toi: '1...d5 puis ...Nf6', tesCoups: '1...d5 2.Bg2 Nf6',
        pourquoi: 'Prends le centre et développe normalement.',
        autre: '1...e5',
        fiche: null
    }
];


// -------------------------------------------------------------
//  « COMPRENDRE » : la théorie pratique de chaque ouverture
//  base   : ce qu'il faut retenir (et la position que tu vises)
//  autres : quoi faire si l'adversaire commence autrement
//  plan   : comment continuer au milieu de partie
//  style  : ton style (roquer d'un côté, pousser les pions de l'autre)
//  punir  : les erreurs de l'adversaire et comment en profiter
//  eviter : les pièges où tu ne dois pas tomber (+ la bonne ligne)
//  depart : combien de coups montrer au début sur l'échiquier
//  Chaque ligne a été vérifiée avec chess.js et Stockfish.
// -------------------------------------------------------------
export const COMPRENDRE = {

    'caro-kann': {
        base: {
            points: [
                'Tes 2 coups de base : ...c6 puis ...d5. Le pion c6 soutient d5, et tu attaques e4 tout de suite.',
                'LA règle de la Caro-Kann : ton fou c8 sort AVANT ...e6 (en f5 le plus souvent, sinon en g4). Dans la française, il reste enfermé ; ici, non.',
                'Ensuite, ta « maison » : ...e6, ...Nd7, ...Ngf6, le fou f8 en d6 ou e7, puis roque.',
                'Tes pions c6 et e6 (avec d5 dans la variante d\'avance) forment un toit très solide : peu de faiblesses, et souvent une finale meilleure pour toi.'
            ],
            ligne: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7 Bd3 Bxd3 Qxd3 e6 O-O Ngf6',
            titreLigne: 'La position que tu vises'
        },
        autres: [
            { si: '1.d4', faire: 'Ce n\'est plus une Caro-Kann : joue sa « cousine », la défense slave (1...d5 et ...c6). Même idée : c6 soutient d5 et ton fou sort en f5.', ligne: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5' },
            { si: '1.d4 et 2.Bf4 (Londres)', faire: '...d5, ...Nf6 et ton fou en f5 comme dans la Caro, puis ...e6 et ...c6.', ligne: 'd4 d5 Bf4 Nf6 e3 Bf5 Nf3 e6 c4 c6' },
            { si: '1.c4 (anglaise)', faire: '...c6 puis ...d5 : tu retrouves tes pions c6-d5.', ligne: 'c4 c6 Nf3 d5 e3 Nf6 Nc3 e6' },
            { si: '1.Nf3, 1.e3, 1.d3, 1.g3', faire: 'Pas de théorie : ...d5, ...Nf6, ...c6, ton fou dehors (f5 ou g4), ...e6, roque.', ligne: 'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4' },
            { si: 'L\'italienne, le coup du berger…', faire: 'Impossibles contre toi : ils n\'existent qu\'après 1...e5. Avec 1...c6, c\'est toi qui choisis le terrain.', ligne: '' }
        ],
        plan: [
            'Ton fou f5 (ou g6) surveille les cases blanches. S\'il s\'échange, pas grave : tes pions c6-e6 tiennent tout.',
            'Quand ton roi est en sécurité : la cassure ...c5. Elle attaque d4 et ouvre la colonne c pour ta tour.',
            'Contre l\'avance (3.e5) : vise la base de la chaîne blanche, le pion d4, avec ...c5, ...Nc6 et ...Qb6.',
            'N\'aie pas peur des échanges : ta structure est saine, les finales sont souvent bonnes pour toi.'
        ],
        style: [
            'Ton style marche très bien ici : roque côté roi, garde tes pions f7-g7-h7, et pousse ceux de l\'aile dame (...b5, ...c5, ...a5) pour ouvrir des colonnes.',
            'Dans la variante classique, les Blancs roquent souvent côté dame : parfait, tes pions de l\'aile dame foncent directement vers leur roi.',
            'Dans l\'avance, les Blancs ont de l\'espace à l\'aile roi (pion e5). Ne pousse pas ...g5 ou ...h5 près de ton roi : ton attaque, c\'est l\'aile dame.'
        ],
        punir: [
            { titre: 'Le fou sort trop tôt (2.Bc4)', texte: '...d5 attaque le fou tout de suite : tu gagnes du temps et le centre.', ligne: 'e4 c6 Bc4 d5 exd5 cxd5 Bb3 Nf6 d4 Nc6', depart: 2 },
            { titre: 'La dame sort trop tôt (2.Qf3 ou 2.Qh5)', texte: 'Joue ...d5 et développe en attaquant la dame (...Nf6) : chaque coup de dame est un coup de développement perdu pour lui.', ligne: 'e4 c6 Qh5 d5 exd5 Nf6 Qe2 cxd5', depart: 2 },
            { titre: 'Dans l\'avance, il échange ton bon fou (4.Bd3)', texte: 'Prends : ...Bxd3. Sans ce fou, les cases blanches des Blancs sont faibles, et toi tu n\'as plus de « mauvais fou ».', ligne: 'e4 c6 d4 d5 e5 Bf5 Bd3 Bxd3 Qxd3 e6', depart: 6 },
            { titre: 'Il chasse ton fou avec les pions (4.g4)', texte: 'Pas de panique : ...Be4, puis ...Bg6 et ...h5. Ses pions avancés deviennent des faiblesses devant son propre roi.', ligne: 'e4 c6 d4 d5 e5 Bf5 g4 Be4 f3 Bg6 h4 h5', depart: 6 }
        ],
        eviter: [
            { titre: 'Le mat étouffé : 5.Qe2 Ngf6?? 6.Nd6#', texte: 'Avec la dame blanche en e2, ton pion e7 est cloué : il ne peut pas prendre en d6. Après 5.Qe2, joue 5...Ndf6 (l\'autre cavalier).', ligne: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6 Nd6#', depart: 8, bonneLigne: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ndf6' },
            { titre: 'Jouer ...e6 avant de sortir ton fou', texte: 'Si tu joues ...e6 trop tôt, ton fou c8 est enfermé comme dans la française. Sors-le d\'abord en f5 ou g4.', ligne: 'e4 c6 d4 d5 e5 e6', depart: 5, bonneLigne: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 cxd4 Nxd4 Ne7' }
        ]
    },

    'francaise': {
        base: {
            points: [
                'Tes 2 coups de base : ...e6 puis ...d5. Tu attaques e4, et ton pion e6 protège d5.',
                'Le coup clé : ...c5. Il attaque d4, la base de la chaîne de pions blanche (d4-e5).',
                'Quand les Blancs poussent e5 : ...Nfd7 (ou ...Nc6), ...c5, ...Qb6 = la pression sur d4. Parfois ...f6 pour casser la pointe e5.',
                'Ton souci : le fou c8 enfermé derrière e6. Solutions : ...b6 et ...Ba6, ou ...Bd7 puis ...Bb5, ou l\'échanger.'
            ],
            ligne: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6',
            titreLigne: 'La position que tu vises (contre l\'avance)'
        },
        autres: [
            { si: '1.d4', faire: '1...e6 puis ...d5 : ça devient un gambit dame refusé (les mêmes pions). Et si les Blancs jouent 2.e4, c\'est une française !', ligne: 'd4 e6 e4 d5' },
            { si: '1.c4 (anglaise)', faire: '...e6 puis ...d5 : tu retrouves tes pions e6-d5.', ligne: 'c4 e6 Nc3 d5 d4 Nf6' },
            { si: '1.Nf3, 1.g3, 1.d3', faire: '...d5, ...Nf6, ...e6, ...Be7, roque, puis ...c5.', ligne: 'Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7' },
            { si: '1.e4 puis 2.d3 (attaque est-indienne)', faire: 'Joue quand même ...d5, puis fonce à l\'aile dame (voir la variante dans Apprendre).', ligne: 'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5' }
        ],
        plan: [
            'Les deux chaînes de pions « pointent » vers une aile : la chaîne blanche (d4-e5) vers ton roi côté roi, la tienne (e6-d5) vers l\'aile dame. Les Blancs attaquent à l\'aile roi, toi à l\'aile dame.',
            'Ouvre la colonne c (...cxd4) pour tes tours : ...Rc8, pression sur c3 et c2.',
            'La pointe e5 gêne ton cavalier f6 : vise-la avec ...f6 quand tes pièces sont prêtes.',
            'Le roque : souvent côté roi, mais si l\'attaque blanche arrive très vite là-bas, garde ton roi au centre ou roque côté dame.'
        ],
        style: [
            'La française est faite pour ton style : roque côté roi et pousse les pions de l\'aile dame (...c5, ...b5, ...a5). C\'est exactement le plan de l\'ouverture.',
            'Si les Blancs roquent côté dame, fonce avec ...b5-b4 et ...a5-a4 vers leur roi.',
            'Ne pousse pas tes pions g et h si ton roi est côté roi : c\'est déjà là que les Blancs attaquent.'
        ],
        punir: [
            { titre: 'Il prend en c5 (4.dxc5) dans l\'avance', texte: '...Nc6 puis ...Bxc5 : tu reprends le pion avec un beau développement, et la pointe e5 devient faible.', ligne: 'e4 e6 d4 d5 e5 c5 dxc5 Nc6 Nf3 Bxc5', depart: 6 },
            { titre: 'Il ne défend pas d4 (4.Nf3 sans c3)', texte: '...cxd4 : son centre disparaît. Après les échanges, tes pions c6-d5-e6 contrôlent le centre.', ligne: 'e4 e6 d4 d5 e5 c5 Nf3 cxd4 Nxd4 Nc6 Nxc6 bxc6', depart: 6 },
            { titre: 'Le fou sort trop tôt (2.Bc4)', texte: '...d5 attaque le fou et prend le centre avec gain de temps.', ligne: 'e4 e6 Bc4 d5 exd5 exd5 Bb3 Nf6', depart: 2 }
        ],
        eviter: [
            { titre: 'Le piège de l\'avance : 7...Nxd4?? puis 9.Bb5+', texte: 'Prendre d4 avec le cavalier puis la dame perd ta dame : Bb5+ découvre la dame d1 sur ta dame d4. Joue 7...Bd7 à la place.', ligne: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4 Nxd4 Nxd4 Qxd4 Bb5+', depart: 13, bonneLigne: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4 Bd7' },
            { titre: 'Le sacrifice du fou en h7 (Bxh7+)', texte: 'Quand ton cavalier f6 a été chassé en d7 et que tu as roqué côté roi, méfie-toi de Bd3 + Ng5 + Qh5 : le fou se sacrifie en h7 et la dame arrive. Garde un cavalier en f6 (ou un pion h6) au bon moment.', ligne: '', depart: 0 }
        ]
    },

    'e5-noirs': {
        base: {
            points: [
                '1...e5 : tu prends ta part du centre tout de suite, comme les Blancs.',
                'Défends e5 avec ...Nc6, développe ...Nf6 et un fou (en c5 ou e7), puis roque.',
                'Au début, ton point faible est f7 (défendu seulement par ton roi) : surveille les attaques Bc4 + Qh5 ou Ng5.'
            ],
            ligne: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
            titreLigne: 'La position que tu vises (contre l\'italienne)'
        },
        autres: [
            { si: '1.d4', faire: 'Joue 1...d5 (gambit dame refusé ou slave) : 1...e5 n\'existe que contre 1.e4.', ligne: 'd4 d5 c4 e6' },
            { si: '1.c4 (anglaise)', faire: '1...e5 marche aussi : c\'est une sicilienne « à l\'envers ».', ligne: 'c4 e5 Nc3 Nf6 Nf3 Nc6' },
            { si: '1.Nf3', faire: '1...d5 puis développement normal.', ligne: 'Nf3 d5 g3 Nf6 Bg2 e6' }
        ],
        plan: [
            'Garde ton pion e5. Quand c\'est possible, la cassure ...d5 libère tout ton jeu.',
            'Contre l\'italienne lente (c3, d3), joue ...a6 et ...Ba7 pour garder ton fou, puis ...h6 ou ...Ne7-g6.',
            'Contre l\'espagnole, chasse le fou avec ...a6 et ...b5 : tu gagnes de l\'espace à l\'aile dame.'
        ],
        style: [
            'Roque côté roi, puis attaque à l\'aile dame : ...a6, ...b5, ...c5 (surtout contre l\'espagnole).',
            'Si les Blancs roquent côté dame (c\'est rare ici), pousse ...a5-a4 et ...b5 vers leur roi.'
        ],
        punir: [
            { titre: 'Le coup du berger (2.Qh5)', texte: 'Défends e5 avec ...Nc6, bloque avec ...g6 AVANT de jouer ...Nf6, puis développe en chassant la dame.', ligne: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6', depart: 2 },
            { titre: 'L\'attaque Ng5 contre f7', texte: 'Réponds ...d5, et après exd5 joue ...Na5 (pas ...Nxd5) : le fou c4 est chassé et tu rattrapes ton retard.', ligne: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5', depart: 6 }
        ],
        eviter: [
            { titre: 'Le mat du berger', texte: 'Si tu joues ...Nf6 alors que la dame h5 et le fou c4 visent f7 : Qxf7 est mat. Joue d\'abord ...g6 (ou ...Qe7).', ligne: 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#', depart: 4, bonneLigne: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6' },
            { titre: 'Le « foie frit » (Fried Liver)', texte: 'Après 4.Ng5 d5 5.exd5, reprendre avec le cavalier (5...Nxd5?) permet 6.Nxf7 ! et ton roi se fait attaquer. Joue 5...Na5.', ligne: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3', depart: 9, bonneLigne: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5' }
        ]
    },

    'gambit-dame-refuse': {
        base: {
            points: [
                '1...d5 puis ...e6 : les mêmes pions que dans ta française. Les plans se ressemblent.',
                'Ne prends pas le pion c4 (sinon les Blancs prennent tout le centre avec e4).',
                'Développe : ...Nf6, ...Be7, roque, puis ...b6 et ...Bb7, ou la cassure ...c5.'
            ],
            ligne: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
            titreLigne: 'La position que tu vises'
        },
        autres: [
            { si: '1.e4', faire: 'Ta défense française (1...e6).', ligne: 'e4 e6 d4 d5' },
            { si: '1.c4 (anglaise)', faire: '1...e6 puis ...d5 : souvent le même gambit dame refusé.', ligne: 'c4 e6 Nc3 d5 d4 Nf6' },
            { si: '1.Nf3', faire: '1...d5, ...Nf6, ...e6 : le même schéma.', ligne: 'Nf3 d5 c4 e6 d4 Nf6' },
            { si: '2.Bf4 (Londres)', faire: '...c5, ...Nc6, ...Qb6 : le fou f4 a quitté c1, le pion b2 n\'est plus défendu.', ligne: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6' }
        ],
        plan: [
            'Le fou c8 est ta pièce difficile : libère-le avec ...b6 et ...Bb7, ou avec les cassures ...c5 ou ...e5.',
            'Après l\'échange (cxd5 exd5), les Blancs poussent souvent b4-b5 à l\'aile dame (« attaque minoritaire ») ; toi, joue à l\'aile roi : ...Ne4, ...f5 ou ...Nf8-g6.',
            'Un bon moment pour ...dxc4 suivi de ...c5 : ça libère tout ton jeu.'
        ],
        style: [
            'Roque côté roi. Si les Blancs roquent côté dame (rare), pousse ...b5, ...c5 et ...a5 vers leur roi.',
            'Après l\'échange, la colonne e est ouverte : tour en e8, cavalier vers e4, et attaque à l\'aile roi.'
        ],
        punir: [
            { titre: 'Le piège de l\'éléphant (6.Nxd5??)', texte: 'Les Blancs croient gagner un pion en d5, mais ...Nxd5 ! Si 7.Bxd8, alors ...Bb4+ et tu gagnes une pièce.', ligne: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8', depart: 10 }
        ],
        eviter: [
            { titre: 'Garder le pion c4 à tout prix', texte: 'Si tu prends c4 et que tu le défends avec ...b5 et ...c6, la grande diagonale s\'ouvre : Qf3 attaque ta tour a8. Rends le pion et développe-toi.', ligne: 'd4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5 Qf3', depart: 4, bonneLigne: 'd4 d5 c4 dxc4 e3 Nf6 Bxc4 e6' }
        ]
    },

    'italienne': {
        base: {
            points: [
                '1.e4 e5 2.Nf3 Nc6 3.Bc4 : ton fou vise f7, le point faible des Noirs.',
                'Plan calme et fort : c3 et d3, roque, Re1, puis d4 quand tout est prêt.',
                'h3 empêche ...Bg4 (le clouage de ton cavalier f3).'
            ],
            ligne: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3',
            titreLigne: 'La position que tu vises'
        },
        autres: [
            { si: '1...c5 (sicilienne)', faire: 'Ta sicilienne Alapin : 2.c3 puis d4 (voir sa fiche).', ligne: 'e4 c5 c3 d5 exd5 Qxd5 d4' },
            { si: '1...e6 (française)', faire: 'La variante d\'avance : 2.d4 d5 3.e5, puis c3 et Nf3.', ligne: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3' },
            { si: '1...c6 (Caro-Kann)', faire: 'L\'avance aussi : 2.d4 d5 3.e5, puis Nf3 et Be2.', ligne: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2' },
            { si: '1...d5 (scandinave)', faire: '2.exd5 Qxd5 3.Nc3 : tu développes en attaquant la dame.', ligne: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3' },
            { si: '1...d6 ou 1...g6', faire: 'Prends le centre : d4, Nc3, Nf3, Be2, roque.', ligne: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O' }
        ],
        plan: [
            'Le coup d4 (soutenu par c3) ouvre le centre au bon moment : prépare-le avec Re1 et Nbd2.',
            'Ton cavalier b1 voyage : Nbd2, Nf1, puis Ng3 ou Ne3 vers l\'aile roi.',
            'Si les Noirs jouent mal, Ng5 et Qf3 ou Qh5 contre f7 ; sinon, la manœuvre Nf1-g3-f5.'
        ],
        style: [
            'Roque côté roi, puis pousse les pions de l\'aile dame (a4, b4) pour gagner de l\'espace : c\'est ton style.',
            'Si les Noirs roquent côté dame, fonce avec a4-a5 et b4-b5 vers leur roi.'
        ],
        punir: [
            { titre: 'Le mat de Légal', texte: 'Si les Noirs clouent ton cavalier (...Bg4) puis jouent mal, Nxe5 ! sacrifie la dame : si ...Bxd1, alors Bxf7+ et Nd5 mat.', ligne: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', depart: 8 },
            { titre: 'Le « foie frit » (si tu veux attaquer)', texte: 'Avec 4.Ng5 contre 3...Nf6 : si les Noirs reprennent mal en d5 (...Nxd5?), Nxf7 ! et Qf3+ : leur roi est en danger.', ligne: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3', depart: 9 },
            { titre: 'Le cavalier noir en d4 (3...Nd4)', texte: 'Échange-le (Nxd4 exd4) puis roque ou c3 : tu es mieux. Surtout, ne prends pas e5 (voir les pièges).', ligne: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O', depart: 6 }
        ],
        eviter: [
            { titre: 'Le piège Blackburne (4.Nxe5??)', texte: 'Après 3...Nd4, prendre e5 avec le cavalier perd : ...Qg5 ! attaque ton cavalier et ton pion g2, et ça finit en mat.', ligne: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#', depart: 6, bonneLigne: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O' }
        ]
    },

    'alapin': {
        base: {
            points: [
                '2.c3 prépare d4 : tu veux deux pions au centre (d4 et e4).',
                'Contre ...d5 ou ...Nf6, réagis tout de suite (exd5 ou e5), sinon e4 tombe.',
                'Développement simple : Nf3, Be2 ou Bd3, roque.'
            ],
            ligne: 'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2 Nc6 O-O',
            titreLigne: 'La position que tu vises'
        },
        autres: [
            { si: '1...e5', faire: 'La partie italienne (voir sa fiche).', ligne: 'e4 e5 Nf3 Nc6 Bc4' },
            { si: '1...e6 ou 1...c6', faire: 'La variante d\'avance : d4, e5, c3, Nf3.', ligne: 'e4 e6 d4 d5 e5 c5 c3' }
        ],
        plan: [
            'Si les Noirs échangent en d4 (cxd4 cxd4), tu gardes un beau centre d4-e4 (ou un pion d4 isolé) : joue vite avec tes pièces (Nc3, Bd3, roque).',
            'Contre ...Nf6 e5 Nd5, ton pion e5 te donne de l\'espace à l\'aile roi : c\'est là que tu attaques.'
        ],
        style: [
            'Roque côté roi et attaque avec tes pièces (pas avec les pions g et h devant ton roi).',
            'Ou roque côté dame et pousse les pions de l\'aile roi vers son roi : roquer d\'un côté, pousser de l\'autre, ton style.'
        ],
        punir: [
            { titre: 'La dame noire sort trop tôt', texte: 'Après ...Qxd5, développe en l\'attaquant : Nc3 gagne du temps.', ligne: 'e4 c5 c3 d5 exd5 Qxd5 d4 Nc6 Nf3 Bg4 Be2 cxd4 cxd4 e6 Nc3', depart: 12 }
        ],
        eviter: [
            { titre: 'Oublier de défendre e4 contre 2...Nf6', texte: 'Le cavalier attaque e4 : joue tout de suite 3.e5 (pas 3.d3 ni un coup lent).', ligne: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3', depart: 4, bonneLigne: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4' }
        ]
    },

    'londres': {
        base: {
            points: [
                'Toujours le même schéma : d4, Bf4 (AVANT e3), e3, Nf3, c3, Nbd2, Bd3, roque.',
                'Ton fou f4 doit sortir avant e3, sinon il est enfermé.',
                'Ton point sensible : b2 (le fou c1 est parti). Contre ...c5 et ...Qb6, défends-le.'
            ],
            ligne: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3',
            titreLigne: 'La position que tu vises'
        },
        autres: [
            { si: '1...f5 (hollandaise)', faire: 'Le même schéma : Bf4, e3, Nf3, Be2 ou Bd3.', ligne: 'd4 f5 Bf4 Nf6 e3 e6 Nf3 Be7' },
            { si: '1...Nf6 et ...g6', faire: 'Même schéma, avec h3 pour garder une case h2 à ton fou.', ligne: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3' }
        ],
        plan: [
            'Ton cavalier en e5 (Ne5), soutenu par d4 et parfois f4 : il devient un monstre.',
            'Le fou d3 vise h7 : avec Ne5 et Qf3 ou Qh5, attaque le roque noir.',
            'Si les Noirs jouent ...c5, garde c3-d4 solides ; ne prends pas en c5 trop vite.'
        ],
        style: [
            'Le Londres aime ton style : si les Noirs roquent côté roi, tu peux roquer côté dame et pousser g4 et h4 vers leur roi.',
            'Sinon, roque côté roi et attaque avec tes pièces (Ne5, Qf3, fou d3 sur h7).'
        ],
        punir: [
            { titre: 'La dame noire va en b6 trop tôt', texte: '4.Nc3 ! Si la dame prend b2 (...Qxb2), Nb5 menace Nc7+ : la dame noire est en danger.', ligne: 'd4 d5 Bf4 c5 e3 Qb6 Nc3 Qxb2 Nb5', depart: 6 }
        ],
        eviter: [
            { titre: 'Laisser ton fou se faire prendre par ...Nh5', texte: 'Quand un cavalier arrive en h5, recule ton fou en g3 (ou joue h3 avant) : ne le laisse pas s\'échanger contre un cavalier.', ligne: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 Nh5 Bg3', depart: 9, bonneLigne: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 Nh5 Bg3' }
        ]
    },

    'gambit-dame': {
        base: {
            points: [
                '1.d4 d5 2.c4 : tu « offres » le pion c4 pour attirer le pion d5 et prendre le centre.',
                'Ce n\'est pas un vrai gambit : si les Noirs prennent, tu reprends presque toujours le pion.',
                'Développe : Nc3, Nf3, Bg5 (ou Bf4), e3, roque.'
            ],
            ligne: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3',
            titreLigne: 'La position que tu vises'
        },
        autres: [
            { si: '1...Nf6', faire: '2.c4 puis Nc3 (ou passe au système de Londres avec 2.Bf4).', ligne: 'd4 Nf6 c4 e6 Nc3' },
            { si: '1...f5 ou 1...g6', faire: 'c4, Nc3, Nf3, et e4 dès que tu peux.', ligne: 'd4 g6 c4 Bg7 Nc3 d6 e4' }
        ],
        plan: [
            'Après l\'échange (cxd5 exd5) : l\'attaque minoritaire. Pousse b4-b5 contre les pions noirs c6-d5 pour créer un pion faible : c\'est le plan classique.',
            'La colonne c est à toi : Rc1 et pression sur c6 ou c7.',
            'Si les Noirs te laissent faire, e4 : le grand centre.'
        ],
        style: [
            'Roque côté roi, puis pousse a4, b4, b5 à l\'aile dame (l\'attaque minoritaire) : c\'est déjà ton style.',
            'Si les Noirs roquent côté dame, ces mêmes pions foncent sur leur roi.'
        ],
        punir: [
            { titre: 'Les Noirs gardent le pion c4 avec ...b5', texte: 'a4 attaque la chaîne ; après axb5 cxb5, Qf3 attaque la tour a8 sur la grande diagonale.', ligne: 'd4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5 Qf3', depart: 4 }
        ],
        eviter: [
            { titre: 'Le piège de l\'éléphant (6.Nxd5??)', texte: 'Le pion d5 a l\'air gratuit, mais ...Nxd5 ! et si Bxd8, ...Bb4+ : tu perds une pièce. Joue simplement e3.', ligne: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8', depart: 10, bonneLigne: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 e3' },
            { titre: 'Le piège de Lasker (contre-gambit Albin)', texte: 'Contre 2...e5, ne joue pas 4.e3? : ...Bb4+ et ...dxe3, et si tu prends le fou, ...exf2+ et ...fxg1=N+ (promotion en cavalier !). Joue 4.Nf3.', ligne: 'd4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3 Bxb4 exf2+ Ke2 fxg1=N+', depart: 6, bonneLigne: 'd4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3' }
        ]
    }
};
