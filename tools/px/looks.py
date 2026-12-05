"""Calques d'avatar personnalisé : tenues (couleur du haut) et accessoires de tête.
Ils se superposent aux sprites d'avatars (même taille : visage 16x16, bonhomme 16x24 en 2 images).
Indices alignés sur src/data/avatars.ts (TUNICS, ACCESSORIES) et sur clean_look() en SQL (t 0-7, a 0-23 ; 7 et plus débloqués par un trophée).
Génération : python3 tools/px/build_looks.py
"""
from px import INK, GOLD, PINK, overlay, shade
import avatars as av

# Tenues : 0 = naturelle (pas de calque)
TUNICS = [None, '#b03a3a', '#3a6fb0', '#3f8f4f', '#7a4aa8', '#d9a93a', '#33333d', '#e8e2d4']

# Accessoires, en coordonnées du visage (lignes 0 à 12) ; 0 = aucun
ACCESSORIES = [
    None,
    {  # 1 chapeau de feutre
        0: '.....kkkkkk.....',
        1: '....khhhhhhk....',
        2: '....krrrrrrk....',
        3: '..khhhhhhhhhhk..',
    },
    {  # 2 chapeau pointu
        0: '.......kk.......',
        1: '......kvvk......',
        2: '.....kvyvvk.....',
        3: '..kvvvvvvvvvvk..',
    },
    {  # 3 couronne
        0: '....k..kk..k....',
        1: '....kykyykyk....',
        2: '....kyyyyyyk....',
        3: '....kkkkkkkk....',
    },
    {  # 4 bandeau
        4: '..krrrrrrrrrrk..',
        5: '..............rr',
    },
    {  # 5 lunettes
        6: '....kggkkggk....',
        7: '....kggk.ggk....',
    },
    {  # 6 fleur
        1: '...........kpk..',
        2: '..........kpypk.',
        3: '...........kpk..',
    },
    # --- Accessoires débloqués par les trophées (src/data/avatars.ts : ACCESSORY_UNLOCK) ---
    {  # 7 médaille (Vétéran)
        12: '......kuuk......',
        13: '......kuuk......',
        14: '.....kyyyyk.....',
        15: '......kkkk......',
    },
    {  # 8 couronne de laurier (Pilier du village)
        1: '.....k.kk.k.....',
        2: '..kyy.kyyk.yyk..',
        3: '..kyYyyyyyyYyk..',
        4: '.kyk........kyk.',
        5: '.ky..........yk.',
    },
    {  # 9 casquette de détective (Fin limier)
        0: '.....kkkkkk.....',
        1: '....knNnNnNk....',
        2: '...knNnNnNnNk...',
        3: '..kkkkkkkkkkkk..',
        4: '..knk......knk..',
        5: '..knk......knk..',
    },
    {  # 10 oreilles de loup (Loup solitaire)
        0: '..k..........k..',
        1: '..kck......kck..',
        2: '..kcCk....kCck..',
        3: '..kccck..kccck..',
    },
    {  # 11 capuche noire (Massacre)
        0: '.....kkkkkk.....',
        1: '...kkbbbbbbkk...',
        2: '..kbbbbbbbbbbk..',
        3: '.kbbkkkkkkkkbbk.',
        4: '.kbk........kbk.',
        5: '.kbk........kbk.',
        6: '.kbk........kbk.',
        7: '.kbk........kbk.',
        8: '.kbk........kbk.',
        9: '.kbk........kbk.',
        10: '.kbk........kbk.',
        11: '.kbbk......kbbk.',
        12: '..kbbkkkkkkbbk..',
    },
    {  # 12 visière de croupier (Jackpot)
        3: '..kttttttttttk..',
        4: '.kTTTTTTTTTTTTk.',
        5: '..kkkkkkkkkkkk..',
    },
    {  # 13 pansement (Ruiné)
        3: '....kek.........',
        4: '.....kek........',
        8: '.........kek....',
        9: '........keeek...',
        10: '.........kek....',
    },
    {  # 14 haut-de-forme (Maire véreux)
        0: '.....kkkkkk.....',
        1: '.....kbbbbk.....',
        2: '.....krrrrk.....',
        3: '...kkkkkkkkkk...',
    },
    {  # 15 bonnet de Noël (Père Noël)
        0: '.....kkkkk..kk..',
        1: '....kRRRRRkkwwk.',
        2: '...kRRRRRRRRkk..',
        3: '..kwwwwwwwwwwk..',
        4: '..kkkkkkkkkkkk..',
    },
    {  # 16 masque de voleur (Serrurier)
        5: '.kkkkkkkkkkkkkk.',
        6: 'kkbbb.bbbb.bbbkk',
        7: '.kbbb.bbbb.bbbk.',
        8: '..kkkkkkkkkkkk..',
    },
    {  # 17 turban (Médium)
        0: '.....kkkkkk.....',
        1: '...kkmmmmmmkk...',
        2: '..kmMmmkkmmMmk..',
        3: '..kmmMkyykMmmk..',
        4: '..kkkkkkkkkkkk..',
    },
    {  # 18 halo spectral (Fantôme rancunier)
        0: '....SSSSSSSS....',
        1: '...S........S...',
    },
    {  # 19 petites cornes (Bouc émissaire)
        0: '..k..........k..',
        1: '..kek......kek..',
        2: '...kek....kek...',
        3: '....k......k....',
    },
    {  # 20 casque (Increvable)
        0: '.....kkkkkk.....',
        1: '...kkCCcccckk...',
        2: '..kCCcccccccck..',
        3: '..kcccccccccck..',
        4: '.kkkkkkkkkkkkkk.',
    },
    {  # 21 chapeau de bouffon (Roi des fous)
        0: '.y............y.',
        1: '.kRk........kLk.',
        2: '..kRRk....kLLk..',
        3: '..kRRRRkkLLLLk..',
        4: '..kkkkkkkkkkkk..',
    },
    {  # 22 monocle d'or (Fortune faite)
        5: '.........kyyk...',
        6: '........ky..yk..',
        7: '........ky..yk..',
        8: '.........kyyk...',
        9: '............y...',
        10: '............y...',
        11: '...........y....',
    },
    {  # 23 plume (Girouette)
        0: '............krk.',
        1: '...........krrk.',
        2: '..........kssk..',
        3: '.........kssk...',
        4: '.........kk.....',
    },
]

PAL = {'k': INK, 'h': '#6b4520', 'r': '#a84a44', 'v': '#6a3d9a', 'y': GOLD, 'g': '#22303f', 'p': PINK,
       'Y': '#b8892a', 'u': '#3a6fb0', 'n': '#8a6a42', 'N': '#5e4428', 'c': '#8a8f99', 'C': '#c4c8d0',
       'b': '#2a2630', 't': '#3f9f6f', 'T': '#2f7a55', 'e': '#ead9b5', 'R': '#c8383a', 'w': '#f4f0e6',
       'm': '#6a3d9a', 'M': '#8f5fc4', 'S': '#bfe9ff', 's': '#3a6fb0', 'L': '#3f8f4f'}

for layer in ACCESSORIES[1:]:
    for row in layer.values():
        assert len(row) == 16, row

EMPTY_FACE = ['.' * 16] * 16
EMPTY_BODY = ['.' * 16] * 24


def tunic_grid():
    """Haut du corps (lignes 13 à 18) : base -> o, lumière -> q ; le reste transparent."""
    rows = {}
    for y, row in av.BODY.items():
        if 13 <= y <= 18:
            rows[y] = ''.join({'b': 'o', 'l': 'q'}.get(c, '.') for c in row)
    return overlay(EMPTY_BODY, [rows])


def tunic_palette(color):
    return {'o': color, 'q': shade(color, 1.3)}


def acc_face(i):
    return overlay(EMPTY_FACE, [ACCESSORIES[i]])


def acc_body(i, frame=0):
    """Même décalage que la tête du bonhomme : frame 1 = tête descendue d'1 px."""
    return overlay(EMPTY_BODY, [{y + frame: row for y, row in ACCESSORIES[i].items()}])
