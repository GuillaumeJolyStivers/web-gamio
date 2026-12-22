# Génère les lignes des cartes extérieures (src/world/maps/*-rows.ts).
# Usage : python3 tools/gen-maps.py
W, H = 64, 44
g = [['.'] * W for _ in range(H)]

def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: g[y][x] = c

def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(x, y, c)

def ellipse(cx, cy, rx, ry, c, only=None):
    for y in range(H):
        for x in range(W):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                if only is None or g[y][x] in only: put(x, y, c)

# Bordure forestière
for y in range(H):
    for x in range(W):
        if x < 3 or y < 3 or x >= W - 3 or y >= H - 3: put(x, y, 'F')
# Forêt de l'est
rect(46, 3, 60, 40, 'F')
ellipse(46, 30, 5, 7, 'F')
# Pré fleuri au nord
ellipse(17, 9, 9, 4.5, 'm')
# Lac et plage
ellipse(14, 32, 10.5, 7.5, 's')
ellipse(14, 32, 9, 6, '~')
ellipse(20, 35, 3, 2, '~')
# Sous-bois clair
ellipse(38, 36, 6, 4, 'f')
# Place pavée
rect(26, 18, 35, 26, '#')
# Chemins
rect(3, 22, 25, 23, ':')       # route de l'ouest
rect(36, 22, 63, 23, ':')      # route de l'est (traverse la forêt)
rect(30, 8, 31, 17, ':')       # vers le pré
rect(22, 14, 23, 16, ':')      # porte maison A
rect(22, 16, 29, 16, ':')
rect(35, 14, 36, 16, ':')      # porte maison B
rect(22, 24, 25, 25, ':')
rect(27, 27, 28, 33, ':')      # vers le lac
rect(28, 33, 29, 34, 's')

# Maisons (ancre = coin haut-gauche de l'emprise, terrain dessous = herbe)
houses = {'A': (21, 11, 4, 3), 'B': (33, 11, 5, 3), 'C': (38, 18, 4, 3), 'D': (19, 25, 3, 3)}
for k, (x, y, w, h) in houses.items():
    rect(x, y, x + w - 1, y + h - 1, '.')
    put(x, y, k)

objs = [
    ('L', 30, 21), ('W', 27, 25), ('n', 21, 21), ('n', 42, 21),
    ('1', 28, 19), ('2', 33, 25), ('3', 26, 20), ('4', 33, 19), ('5', 20, 21), ('@', 30, 24),
    ('x', 26, 14), ('o', 27, 14), ('x', 37, 21), ('o', 42, 18), ('o', 18, 26),
    ('b', 20, 17), ('b', 37, 16), ('b', 18, 20), ('b', 40, 27), ('b', 24, 29), ('b', 9, 14), ('b', 43, 12),
    ('T', 16, 18), ('T', 12, 20), ('T', 39, 9), ('T', 42, 14), ('T', 34, 30), ('T', 22, 30), ('T', 8, 17),
    ('T', 26, 5), ('T', 36, 6), ('P', 41, 6), ('P', 10, 25), ('P', 31, 31), ('T', 40, 32),
    ('r', 6, 29), ('r', 23, 33), ('r', 9, 38), ('R', 14, 6), ('R', 36, 33), ('r', 33, 9),
]
for c, x, y in objs: put(x, y, c)
for x in range(8, 19): put(x, 15, '=')
for x in range(37, 41): put(x, 29, '=')

def dump(grid, const, path, w):
    rows = [''.join(r) for r in grid]
    assert all(len(r) == w for r in rows), [len(r) for r in rows]
    out = f"/** Généré par tools/gen-maps.py — ne pas modifier à la main. */\nexport const {const} = [\n"
    out += ''.join(f"  '{r}',\n" for r in rows) + "];\n"
    open(path, 'w').write(out)
    print(path)
    print('\n'.join(rows))

dump(g, 'VIEILLE_MECHE_ROWS', 'src/world/maps/vieillemeche-rows.ts', W)

# ------------------------------------------------------------------ Lisière des Chuchotis
W, H = 48, 30
g = [['.'] * W for _ in range(H)]
for y in range(H):
    for x in range(W):
        if x < 3 or y < 3 or x >= W - 3 or y >= H - 3: put(x, y, 'F')
ellipse(10, 6, 7, 3, 'F')
ellipse(38, 24, 8, 4, 'F')
ellipse(12, 24, 9, 3.5, 'f')
ellipse(30, 15, 8, 6, 'm')             # clairière fleurie
ellipse(36, 8, 5, 3, 's')
ellipse(36, 8, 3.8, 2, '~')            # mare
rect(0, 22, 14, 23, ':')               # arrivée de Vieille-Mèche (même hauteur que la route)
rect(13, 16, 14, 23, ':')
rect(13, 15, 30, 16, ':')
rect(29, 15, 30, 18, ':')
rect(30, 15, 47, 16, ':')              # vers l'est (barré par la brume)
rect(44, 12, 47, 19, 'F')
rect(44, 15, 47, 16, ':')
for c, x, y in [
    ('R', 27, 12), ('r', 33, 12), ('R', 32, 19), ('r', 26, 18), ('r', 34, 17),  # cercle de pierres
    ('n', 4, 21), ('n', 42, 14), ('1', 18, 14), ('x', 19, 13), ('o', 20, 13),
    ('T', 22, 9), ('T', 8, 12), ('P', 6, 17), ('b', 24, 20), ('b', 17, 18), ('T', 40, 19), ('P', 25, 5),
    ('b', 9, 26), ('r', 40, 10), ('T', 31, 6),
    # ennemis (voir foes dans lisiere.ts) et Gardien du cercle
    ('e', 24, 11), ('g', 20, 20), ('k', 13, 10), ('q', 39, 15), ('j', 8, 19), ('Z', 30, 13),
    # étape 8 : mur de brume (levé par le Gardien), coffre de la toupie
    ('M', 44, 15), ('M', 44, 16), ('$', 4, 3),
]:
    put(x, y, c)
dump(g, 'LISIERE_ROWS', 'src/world/maps/lisiere-rows.ts', W)
