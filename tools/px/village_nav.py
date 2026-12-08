"""Promeneurs de la carte : réseau de passages, sapins en calque et image de contrôle.
Sorties : src/data/villageNav.ts, public/px/village2/sprites/pine_{day,night}.png, tools/px/nav_check.png.
Les habitants ne marchent que sur ce réseau (place pavée + chemins de terre) : jamais sur un bâtiment.
Lancer : python3 tools/px/village_nav.py (aussi appelé par build2.py)."""
import math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from PIL import Image, ImageDraw
from canvas import Canvas
from pal2 import COLOR_DAY, COLOR_NIGHT
import village2 as V
from px import ROOT, save

W, H = V.W, V.H
FOUNTAIN = (108, 158, 19)
# Trajets = chemins de terre de la carte, sauf où le chemin dessiné passe sous un bâtiment
ROUTES = {lid: pts for lid, (pts, _) in V.PATHS.items()}
ROUTES['poste_garde'] = [(80, 160), (86, 172), (86, 189), (62, 189)]   # le chemin passe sous la caserne : on la contourne par la porte du bas
ROUTES['taverne'] = [(138, 146), (155, 138), (162, 122), (180, 101)]   # passe derrière le sapin
ROUTES['planque'] = [(139, 160), (150, 176), (150, 195), (180, 195)]   # entre l'étal et le tonneau, jusqu'au perron
ROUTES['maison'] = [(136, 170), (149, 180), (149, 196), (160, 198), (154, 214), (146, 226), (146, 270), (179, 270)]  # contourne l'étal, le tonneau, l'arbre puis la maison par la gauche


def obstacles():
    """Pixels interdits aux pieds d'un promeneur : bâtiments, troncs, lanternes, étal, bassin."""
    layers = [fn()[0] for fn in (V.mairie, V.tripot, V.taverne, V.tour, V.planque, V.cimetiere, V.maison)]
    deco = Canvas(W, H)
    for x, y in V.TREES_PINE:
        deco.rect(x - 2, y - 2, 5, 4, 'k')
    for x, y in V.TREES_ROUND:
        deco.rect(x - 2, y - 2, 5, 4, 'k')
    for lx, ly in V.LANTERNS:
        deco.rect(lx - 1, ly - 1, 3, 2, 'k')
    deco.rect(126, 186, 20, 13, 'k')                     # étal du marché
    deco.rect(84, 98, 12, 7, 'k')                        # panneau d'affichage
    blocked = set()
    for L in layers + [deco]:
        for y in range(H):
            for x in range(W):
                if L.get(x, y) != '.':
                    blocked.add((x, y))
    fx, fy, fr = FOUNTAIN
    for y in range(fy - fr, fy + fr + 1):
        for x in range(fx - fr, fx + fr + 1):
            if (x - fx) ** 2 + ((y - fy) * 1.0) ** 2 <= fr * fr:
                blocked.add((x, y))
    return blocked


def foot_free(blocked, x, y):
    x, y = round(x), round(y)
    return all((xx, yy) not in blocked for xx in range(x - 2, x + 3) for yy in range(y - 1, y + 1))


def build():
    blocked = obstacles()
    nodes, edges = [], []

    def node(x, y):
        nodes.append((round(x), round(y)))
        return len(nodes) - 1

    # 1. Anneau autour de la fontaine
    cx, cy, rx, ry, n = 108, 157, 31, 25, 14
    ring = [node(cx + rx * math.cos(2 * math.pi * k / n), cy + ry * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for k in range(n):
        edges.append((ring[k], ring[(k + 1) % n]))

    # 2. Chemins : de l'anneau jusqu'au seuil du bâtiment (dernier point libre avant le premier pixel bloqué)
    doors = {}
    for lid, pts in ROUTES.items():
        seq, seen_free, last_free = [], False, None
        for j, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            steps = max(abs(x1 - x0), abs(y1 - y0))
            hit = False
            for s_ in range(steps + 1):
                x = x0 + (x1 - x0) * s_ / steps; y = y0 + (y1 - y0) * s_ / steps
                if foot_free(blocked, x, y):
                    if not seen_free:
                        seq.append(node(x, y)); seen_free = True
                    last_free = (x, y)
                elif seen_free:
                    hit = True; break
            if hit:
                break
            if j < len(pts) - 2 and seen_free:
                seq.append(node(x1, y1))
        door = node(*last_free)
        doors[lid] = door
        seq.append(door)
        near = min(ring, key=lambda i: (nodes[i][0] - nodes[seq[0]][0]) ** 2 + (nodes[i][1] - nodes[seq[0]][1]) ** 2)
        seq.insert(0, near)
        edges.extend(zip(seq, seq[1:]))
    # nettoyage : arêtes en double, boucles
    clean = []
    for u, v in edges:
        if u != v and (u, v) not in clean and (v, u) not in clean:
            clean.append((u, v))
    edges = clean

    # 3. Vérification : chaque arête doit rester sur des pixels libres (le seuil compris)
    bad = []
    for u, v in edges:
        (x0, y0), (x1, y1) = nodes[u], nodes[v]
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for s in range(steps + 1):
            if not foot_free(blocked, x0 + (x1 - x0) * s / steps, y0 + (y1 - y0) * s / steps):
                bad.append((u, v)); break
    if bad:
        print('arêtes qui touchent un obstacle :', [(nodes[u], nodes[v]) for u, v in bad])

    # 4. Image de contrôle (x3)
    base = Image.open(ROOT / 'public/px/village2/base_day.png').convert('RGBA').resize((W * 3, H * 3), Image.NEAREST)
    ov = Image.new('RGBA', base.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for (x, y) in blocked:
        d.rectangle([x * 3, y * 3, x * 3 + 2, y * 3 + 2], fill=(255, 0, 0, 60))
    for u, v in edges:
        d.line([nodes[u][0] * 3 + 1, nodes[u][1] * 3 + 1, nodes[v][0] * 3 + 1, nodes[v][1] * 3 + 1],
               fill=(255, 40, 40, 255) if (u, v) in bad else (40, 255, 255, 255), width=2)
    for i, (x, y) in enumerate(nodes):
        col = (255, 220, 0, 255) if i in doors.values() else (0, 120, 255, 255)
        d.rectangle([x * 3 - 3, y * 3 - 3, x * 3 + 3, y * 3 + 3], fill=col)
    Image.alpha_composite(base, ov).save(Path(__file__).parent / 'nav_check.png')

    # 5. Sapin en calque (dessiné au-dessus des promeneurs qui passent derrière)
    c = Canvas(24, 24)
    V.pine(c, 12, 21)
    c.outline(V.INK)
    for mode, pal in (('day', COLOR_DAY), ('night', COLOR_NIGHT)):
        save(c.render(pal), f'village2/sprites/pine_{mode}.png')

    # 6. Données TypeScript (coordonnées de l'image 216 x 306, x1)
    ts = ['// Fichier généré par tools/px/village_nav.py : ne pas modifier à la main.',
          '// Réseau de passages des promeneurs (repère de l’image 216 x 306, à multiplier par 4 dans la carte).',
          '// nodes = points, edges = liaisons, doors = seuil de chaque lieu, plaza = anneau autour de la fontaine,',
          '// pines = sapins (calque pine_<mode>.png, pied du tronc), trees = arbres ronds (pied du tronc, feuillage « canopy »).',
          'export const VILLAGE_NAV = {',
          f'  nodes: {[list(p) for p in nodes]} as [number, number][],'.replace(' ', '').replace('nodes:', '  nodes: ').replace('as[', ' as ['),
          f'  edges: {[list(e) for e in edges]} as [number, number][],'.replace(' ', '').replace('edges:', '  edges: ').replace('as[', ' as ['),
          '  doors: {' + ', '.join(f"{k}: {v}" for k, v in doors.items()) + '} as Record<string, number>,',
          f'  plaza: {ring},'.replace(' ', '').replace('plaza:', '  plaza: '),
          f'  pines: {[list(p) for p in V.TREES_PINE]} as [number, number][],'.replace(' ', '').replace('pines:', '  pines: ').replace('as[', ' as ['),
          f'  trees: {[list(p) for p in V.TREES_ROUND]} as [number, number][],'.replace(' ', '').replace('trees:', '  trees: ').replace('as[', ' as ['),
          '}']
    (ROOT / 'src' / 'data' / 'villageNav.ts').write_text('\n'.join(ts) + '\n', encoding='utf8')
    print(len(nodes), 'points,', len(edges), 'liaisons,', len(bad), 'en défaut')


if __name__ == '__main__':
    build()
