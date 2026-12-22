# Génère les cartes de l'archipel (étape 8) : src/world/maps/world-rows.ts
# Usage : python3 tools/gen-world.py
# Chaque carte exporte ses lignes (<ID>_ROWS) et ses repères nommés (<ID>_POS, "x,y"),
# utilisés par src/world/maps/world.ts pour les coffres, leviers, Lanternes, panneaux.
import random
from collections import deque

# Lettres franchissables (terrain, PNJ, ennemis, obstacles levables)
WALK = set(".:#fmsuwail,@z") | set("123456789") | set("egjkqZ") | set("MGH")
OUT = []


class Map:
    def __init__(self, name, w, h, fill):
        self.name, self.W, self.H = name, w, h
        self.g = [[fill] * w for _ in range(h)]
        self.pos = {}
        self.need = []  # repères qui doivent être accessibles
        self.rng = random.Random(name)

    def put(self, x, y, c):
        if 0 <= x < self.W and 0 <= y < self.H:
            self.g[y][x] = c

    def at(self, x, y):
        return self.g[y][x] if 0 <= x < self.W and 0 <= y < self.H else None

    def rect(self, x0, y0, x1, y1, c, only=None):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if only is None or self.at(x, y) in only:
                    self.put(x, y, c)

    def ellipse(self, cx, cy, rx, ry, c, only=None):
        for y in range(self.H):
            for x in range(self.W):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and (only is None or self.g[y][x] in only):
                    self.put(x, y, c)

    def border(self, c, t=3):
        for y in range(self.H):
            for x in range(self.W):
                if x < t or y < t or x >= self.W - t or y >= self.H - t:
                    self.put(x, y, c)

    def mark(self, name, x, y, c, need=True):
        self.put(x, y, c)
        self.pos[name] = f"{x},{y}"
        if need:
            self.need.append((name, x, y))

    def scatter(self, c, n, x0, y0, x1, y1, on=".", gap=1):
        """Pose n objets sur des cases libres, sans toucher un chemin ni un autre objet."""
        tries = 0
        while n > 0 and tries < 4000:
            tries += 1
            x, y = self.rng.randint(x0, x1), self.rng.randint(y0, y1)
            if self.at(x, y) not in on:
                continue
            ok = all(self.at(x + dx, y + dy) in set(on) | {"F", "X", "~", None, "s", "f", "m", "w", "a", "i", "l", "."}
                     for dx in range(-gap, gap + 1) for dy in range(-gap, gap + 1))
            if ok:
                self.put(x, y, c)
                n -= 1

    def check(self, start):
        """Tous les repères (coffres, leviers, PNJ, sorties…) sont-ils accessibles depuis l'entrée ?"""
        seen = {start}
        q = deque([start])
        while q:
            x, y = q.popleft()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (x + dx, y + dy)
                if n not in seen and self.at(*n) in WALK:
                    seen.add(n)
                    q.append(n)
        for name, x, y in self.need:
            near = [(x, y), (x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            assert any(p in seen for p in near), f"{self.name} : {name} ({x},{y}) inaccessible"

    def dump(self):
        rows = ["".join(r) for r in self.g]
        assert all(len(r) == self.W for r in rows)
        const = self.name.upper()
        out = f"export const {const}_ROWS = [\n" + "".join(f"  '{r}',\n" for r in rows) + "];\n"
        out += f"export const {const}_POS = {{\n" + "".join(f"  {k}: '{v}',\n" for k, v in self.pos.items()) + "};\n"
        OUT.append(out)
        print(f"--- {self.name} ({self.W}×{self.H})")
        print("\n".join(rows))


def trees(m, n, box, kinds="TTP"):
    for _ in range(n):
        m.scatter(m.rng.choice(kinds), 1, *box)


# ------------------------------------------------------------------ Bois des Murmures
m = Map("foret", 56, 40, ".")
m.border("F")
m.ellipse(10, 30, 8, 5, "F")
m.ellipse(44, 30, 9, 6, "F")
m.ellipse(42, 8, 8, 4, "F")
m.ellipse(14, 10, 6, 4, "f")
m.ellipse(38, 24, 6, 3, "f")
m.ellipse(20, 26, 5, 3, "m")
m.ellipse(8, 8, 4, 3, "m")
m.rect(0, 19, 55, 20, ":")            # route ouest-est
m.rect(27, 0, 28, 19, ":")            # vers la grotte, au nord
m.rect(22, 3, 33, 5, "F")             # la grotte s'ouvre dans la falaise boisée
m.rect(27, 0, 28, 5, ":")
m.rect(49, 14, 55, 18, "F")           # forêt dense autour du mur de brume
m.rect(49, 21, 55, 25, "F")
m.rect(14, 20, 15, 30, ":")           # sentier vers le sud-ouest
m.rect(15, 33, 22, 34, ":")
m.rect(14, 30, 15, 34, ":")
m.rect(40, 12, 41, 18, ":")           # sentier vers la stèle
m.rect(36, 11, 41, 12, ":")
trees(m, 26, (3, 3, 52, 36))
m.scatter("b", 10, 3, 3, 52, 36)
m.scatter("r", 6, 3, 3, 52, 36)
m.mark("ouest", 0, 19, ":")
m.mark("est", 55, 19, ":")
m.mark("nord", 27, 0, ":")
m.mark("brume_a", 51, 19, "M", need=False)
m.mark("brume_b", 51, 20, "M", need=False)
m.mark("panneau", 5, 18, "n")
m.mark("stele", 36, 10, "n")
m.mark("coffre_roue", 7, 6, "$")
m.mark("coffre_or", 21, 35, "$")
m.mark("coffre_rosee", 45, 22, "$")
for c, x, y in [("e", 20, 14), ("g", 34, 24), ("k", 30, 9), ("j", 44, 15), ("q", 12, 24)]:
    m.mark("foe_" + c, x, y, c)
m.check((0, 19))
m.dump()

# ------------------------------------------------------------------ Grotte des Échos (1)
m = Map("grotte_1", 40, 30, "X")
m.rect(19, 24, 20, 29, "a")          # entrée (sud)
m.rect(12, 17, 28, 24, "a")          # salle A
m.rect(4, 20, 12, 21, "a")           # couloir ouest
m.rect(3, 8, 10, 22, "a")            # salle B
m.ellipse(7, 15, 2.5, 2, "~")
m.rect(28, 19, 32, 20, "a")          # couloir est
m.rect(31, 10, 37, 22, "a")          # salle C
m.rect(19, 8, 20, 17, "a")           # couloir nord
m.rect(14, 3, 26, 8, "a")            # salle D
m.rect(19, 0, 20, 3, "a")            # vers la grotte profonde
for x, y in [(13, 18), (27, 18), (13, 23), (27, 23), (4, 9), (32, 11), (36, 21), (15, 4), (25, 4)]:
    m.put(x, y, "y")
m.scatter("r", 6, 3, 3, 37, 26, on="a")
m.mark("grille_a", 19, 12, "G", need=False)
m.mark("grille_b", 20, 12, "G", need=False)
m.mark("levier", 4, 12, "Q")
m.mark("coffre_b", 9, 9, "$")
m.mark("coffre_c", 36, 11, "$")
m.mark("coffre_d", 15, 7, "$")
m.mark("haut", 19, 0, "a")
for c, x, y in [("e", 16, 19), ("g", 34, 16), ("k", 6, 18), ("j", 22, 5)]:
    m.mark("foe_" + c, x, y, c)
m.check((19, 29))
m.dump()

# ------------------------------------------------------------------ Grotte des Échos (2)
m = Map("grotte_2", 30, 24, "X")
m.rect(14, 18, 15, 23, "a")
m.ellipse(15, 11, 12.5, 8.5, "a")
m.rect(13, 2, 17, 6, "a")
m.ellipse(7, 14, 3, 2.2, "~")
m.ellipse(23, 7, 2.5, 1.8, "~")
for x, y in [(4, 10), (26, 12), (10, 4), (20, 4), (6, 17), (24, 16), (12, 3), (18, 3)]:
    m.put(x, y, "y")
m.mark("lanterne", 15, 3, "L")
m.mark("boss", 15, 7, "Z")
m.mark("stele", 25, 10, "n")
m.mark("coffre", 4, 13, "$")
for c, x, y in [("e", 9, 9), ("g", 21, 14)]:
    m.mark("foe_" + c, x, y, c)
m.check((14, 23))
m.dump()

# ------------------------------------------------------------------ Marais des Pilotis
m = Map("marais", 60, 44, ".")
m.border("F")
m.ellipse(40, 32, 9, 6, "s")
m.ellipse(40, 32, 7.5, 4.8, "~")
m.ellipse(10, 37, 6, 3.5, "s")
m.ellipse(10, 37, 4.8, 2.4, "~")
m.ellipse(44, 5, 8, 3, "~")           # douves de la Tour
m.ellipse(52, 36, 5, 4, "w")
m.ellipse(22, 34, 7, 4, "w")
m.ellipse(8, 26, 5, 4, "w")
m.ellipse(36, 14, 6, 3, "w")
m.ellipse(50, 22, 5, 4, "w")
m.rect(12, 14, 27, 28, ".")           # hameau des Pilotis
m.rect(0, 21, 30, 22, ":")
m.rect(18, 17, 19, 21, ":")
m.rect(26, 21, 45, 22, ":")           # vers l'est
m.rect(44, 0, 45, 21, ":")            # chaussée vers la Tour
m.rect(45, 11, 53, 12, ":")           # vers le repaire du Crapaud-roi
m.rect(30, 22, 31, 43, ":")           # vers la côte, au sud
m.rect(50, 7, 57, 14, "w")
m.rect(50, 7, 51, 9, "F")
houses = {"A": (14, 15, 4, 3), "B": (21, 15, 3, 3), "C": (21, 24, 3, 3)}
for k, (x, y, w, h) in houses.items():
    m.rect(x, y, x + w - 1, y + h - 1, ".")
    m.put(x, y, k)
for x, y in [(36, 19), (39, 24), (6, 33), (14, 33), (35, 30), (47, 33), (25, 37), (53, 26), (9, 22)]:
    m.put(x, y, "z")
m.scatter("z", 18, 3, 3, 56, 40, on="w.")
trees(m, 14, (3, 3, 56, 40), "TPb")
m.mark("ouest", 0, 21, ":")
m.mark("nord", 44, 0, ":")
m.mark("sud", 30, 43, ":")
m.rect(3, 39, 29, 40, "F")            # le passage vers la côte est le seul chemin
m.rect(32, 39, 56, 40, "F")
m.mark("brume_a", 30, 39, "M", need=False)
m.mark("brume_b", 31, 39, "M", need=False)
m.mark("panneau", 4, 19, "n")
m.mark("panneau_sud", 33, 24, "n")
m.mark("herbe_a", 55, 30, "$")
m.mark("herbe_b", 5, 7, "$")
m.mark("herbe_c", 34, 10, "$")
m.mark("coffre_or", 4, 34, "$")
m.mark("crapaud_roi", 55, 11, "Z")
m.mark("gus", 24, 20, "1")
m.mark("nella", 17, 23, "2")
for c, x, y in [("e", 36, 21), ("g", 22, 31), ("k", 50, 25), ("j", 44, 15), ("q", 8, 29)]:
    m.mark("foe_" + c, x, y, c)
m.check((0, 21))
m.dump()

# ------------------------------------------------------------------ Tour Engloutie (1)
m = Map("tour_1", 36, 32, "X")
m.rect(17, 27, 18, 31, "i")
m.rect(6, 17, 29, 27, "i")           # grand hall
m.ellipse(10, 22, 2.6, 2.2, "~")
m.ellipse(25, 22, 2.6, 2.2, "~")
m.rect(5, 14, 6, 17, "i")            # aile ouest
m.rect(2, 4, 8, 14, "i")
m.rect(29, 14, 30, 17, "i")          # aile est
m.rect(27, 4, 33, 14, "i")
m.rect(17, 0, 18, 17, "i")           # escalier nord
m.ellipse(5, 10, 1.6, 1.4, "~")
m.ellipse(31, 10, 1.6, 1.4, "~")
for x, y in [(8, 18), (14, 18), (21, 18), (27, 18), (8, 26), (14, 26), (21, 26), (27, 26)]:
    m.put(x, y, "I")
m.mark("grille_a1", 17, 14, "G", need=False)
m.mark("grille_a2", 18, 14, "G", need=False)
m.mark("grille_b1", 17, 9, "H", need=False)
m.mark("grille_b2", 18, 9, "H", need=False)
m.mark("levier_a", 2, 5, "Q")
m.mark("levier_b", 33, 5, "Q")
m.mark("coffre_huile", 7, 5, "$")
m.mark("coffre_est", 28, 5, "$")
m.mark("coffre_hall", 28, 20, "$")
m.mark("stele", 12, 18, "n")
m.mark("haut", 17, 0, "i")
for c, x, y in [("e", 13, 24), ("g", 23, 19), ("k", 5, 8), ("j", 30, 8)]:
    m.mark("foe_" + c, x, y, c)
m.check((17, 31))
m.dump()

# ------------------------------------------------------------------ Tour Engloutie (2)
m = Map("tour_2", 28, 22, "X")
m.rect(13, 17, 14, 21, "i")
m.rect(4, 2, 23, 17, "i")
m.ellipse(7, 10, 2, 3, "~")
m.ellipse(20, 10, 2, 3, "~")
for x, y in [(6, 4), (21, 4), (6, 15), (21, 15), (10, 12), (17, 12)]:
    m.put(x, y, "I")
m.mark("lanterne", 13, 3, "L")
m.mark("boss", 13, 8, "Z")
m.mark("coffre_a", 5, 7, "$")
m.mark("coffre_b", 22, 7, "$")
for c, x, y in [("e", 8, 14), ("g", 19, 14)]:
    m.mark("foe_" + c, x, y, c)
m.check((13, 21))
m.dump()

# ------------------------------------------------------------------ Côte des Brisants
m = Map("cote", 60, 40, ".")
m.border("F")
m.rect(0, 28, 59, 39, "~")
m.rect(0, 0, 2, 39, "~")
for x in range(3, 57):
    top = 26 + int(1.5 * (1 + __import__("math").sin(x * 0.4)))
    m.rect(x, top, x, 28, "s")
m.ellipse(4, 14, 3, 9, "s", only=".F")
m.rect(30, 0, 31, 26, ":")            # route du nord
m.rect(18, 12, 42, 25, ".")           # Port-Sel
m.rect(20, 19, 42, 20, "#")           # rue pavée
m.rect(30, 19, 31, 27, "#")
m.rect(30, 27, 31, 33, ",")           # ponton
m.rect(45, 20, 52, 21, ":")           # vers le vieux phare
m.rect(42, 19, 45, 20, "#")
houses = {"A": (21, 14, 4, 3), "B": (34, 14, 5, 3), "C": (36, 22, 3, 3), "D": (22, 22, 3, 3)}
for k, (x, y, w, h) in houses.items():
    m.rect(x, y, x + w - 1, y + h - 1, ".")
    m.put(x, y, k)
m.put(27, 31, "O")
m.put(33, 32, "O")
for x, y in [(51, 15), (53, 15), (51, 17), (53, 17)]:
    m.put(x, y, "r")
m.put(52, 16, "%")                    # le feu du vieux phare (éteint faute d'huile)
trees(m, 16, (3, 3, 56, 24), "TPb")
m.scatter("r", 6, 3, 3, 56, 26)
m.mark("nord", 30, 0, ":")
m.mark("panneau", 32, 10, "n")
m.mark("coffre_ouest", 5, 5, "$")
m.mark("coffre_est", 55, 4, "$")
m.mark("coffre_plage", 56, 25, "$")
m.mark("ancien", 27, 18, "1")
m.mark("maelle", 50, 21, "2")
m.mark("passeur", 31, 33, "3")
m.mark("mousse", 38, 21, "4")
for c, x, y in [("e", 12, 9), ("g", 48, 8), ("k", 9, 21), ("j", 50, 25)]:
    m.mark("foe_" + c, x, y, c)
m.check((30, 0))
m.dump()

# ------------------------------------------------------------------ Île du Silence (Sanctuaire, extérieur)
m = Map("sanct_1", 44, 36, "~")
m.ellipse(22, 17, 20, 15, "s")
m.ellipse(22, 16, 18, 13, ".")
m.rect(12, 14, 32, 26, "l")          # parvis de marbre
m.rect(21, 0, 22, 14, "l")           # allée vers le sanctuaire
m.rect(21, 26, 22, 30, "l")
m.rect(21, 30, 22, 33, ",")          # ponton
m.rect(15, 1, 28, 3, "l")
m.rect(4, 17, 12, 18, "l")           # vers le jardin ouest (levier)
m.rect(32, 12, 42, 20, "~")          # l'alcôve du colosse, entourée d'eau
m.rect(32, 16, 37, 16, "l")
m.rect(37, 14, 41, 18, "l")
m.rect(18, 6, 25, 9, "l")
for x, y in [(14, 15), (18, 15), (26, 15), (30, 15), (14, 25), (18, 25), (26, 25), (30, 25)]:
    m.put(x, y, "I")
m.put(13, 20, "%")
m.put(31, 20, "%")
m.put(19, 33, "O")
trees(m, 10, (3, 3, 40, 30), "Pb")
m.rect(3, 11, 40, 11, "r", only=".sPb")  # muret de pierres sèches : on passe par la grille
m.mark("grille_a", 21, 11, "G", need=False)
m.mark("grille_b", 22, 11, "G", need=False)
m.mark("levier", 5, 16, "Q")
m.mark("colosse", 36, 16, "Z")
m.mark("coffre_colosse", 40, 15, "$")
m.mark("coffre_ouest", 9, 23, "$")
m.mark("coffre_nord", 25, 7, "$")
m.mark("passeur", 23, 31, "1")
m.mark("haut", 21, 0, "l")
for c, x, y in [("e", 16, 21), ("g", 28, 22), ("k", 8, 13), ("j", 21, 7)]:
    m.mark("foe_" + c, x, y, c)
m.check((21, 30))
m.dump()

# ------------------------------------------------------------------ Sanctuaire Muet
m = Map("sanct_2", 30, 28, "X")
m.rect(14, 23, 15, 27, "l")
m.rect(5, 2, 24, 23, "l")
m.rect(13, 3, 16, 22, "u")           # tapis de l'allée centrale
for y in (6, 10, 14, 18):
    m.put(8, y, "I")
    m.put(21, y, "I")
m.put(6, 21, "%")
m.put(23, 21, "%")
m.put(9, 3, "%")
m.put(20, 3, "%")
m.mark("lanterne", 14, 3, "L")
m.mark("boss", 14, 8, "Z")
m.mark("coffre_a", 6, 4, "$")
m.mark("coffre_b", 23, 4, "$")
for c, x, y in [("e", 10, 18), ("g", 19, 16), ("k", 11, 12)]:
    m.mark("foe_" + c, x, y, c)
m.check((14, 27))
m.dump()

head = "/** Généré par tools/gen-world.py — ne pas modifier à la main. */\n"
open("src/world/maps/world-rows.ts", "w").write(head + "\n".join(OUT))
print("src/world/maps/world-rows.ts")
