# Génère src/world/maps/vieillemeche.ts (carte de test de l'étape 2).
# Usage : python3 tools/gen-testmap.py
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
    ('1', 28, 19), ('2', 33, 25), ('3', 26, 20), ('@', 30, 24),
    ('x', 26, 14), ('o', 27, 14), ('x', 39, 21), ('o', 42, 18), ('o', 18, 26),
    ('b', 20, 17), ('b', 37, 16), ('b', 18, 20), ('b', 40, 27), ('b', 24, 29), ('b', 9, 14), ('b', 43, 12),
    ('T', 16, 18), ('T', 12, 20), ('T', 39, 9), ('T', 42, 14), ('T', 34, 30), ('T', 22, 30), ('T', 8, 17),
    ('T', 26, 5), ('T', 36, 6), ('P', 41, 6), ('P', 10, 25), ('P', 31, 31), ('T', 40, 32),
    ('r', 6, 29), ('r', 23, 33), ('r', 9, 38), ('R', 14, 6), ('R', 36, 33), ('r', 33, 9),
]
for c, x, y in objs: put(x, y, c)
for x in range(8, 19): put(x, 15, '=')
for x in range(37, 41): put(x, 29, '=')

rows = [''.join(r) for r in g]
assert all(len(r) == W for r in rows)
out = "/** Carte de test de l'étape 2 (générée par tools/gen-testmap.py). */\nexport const VIEILLE_MECHE_ROWS = [\n"
out += ''.join(f"  '{r}',\n" for r in rows) + "];\n"
open('src/world/maps/vieillemeche-rows.ts', 'w').write(out)
print('\n'.join(rows))
