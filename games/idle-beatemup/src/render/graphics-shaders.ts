// Sources GLSL de la chaîne de rendu (graphics-chaine.ts).

export const SOMMET = `precision highp float;
attribute vec2 position;
varying vec2 vUV;
void main() {
  vUV = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

export const COPIE = `precision mediump float;
uniform sampler2D image;
varying vec2 vUV;
void main() {
  // L'alpha est gardé : au Vestiaire, le fond de la page se voit à travers le canevas.
  gl_FragColor = texture2D(image, vUV);
}`;

/** FXAA (méthode de T. Lottes) : suit le bord sur quelques pixels pour l'adoucir. */
export const FXAA = `precision highp float;
uniform sampler2D image;
uniform vec2 texel;
varying vec2 vUV;
float lum(vec2 uv) { return dot(texture2D(image, uv).rgb, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec4 centre = texture2D(image, vUV);
  float m = dot(centre.rgb, vec3(0.299, 0.587, 0.114));
  float n = lum(vUV + vec2(0.0, texel.y)), s = lum(vUV - vec2(0.0, texel.y));
  float e = lum(vUV + vec2(texel.x, 0.0)), o = lum(vUV - vec2(texel.x, 0.0));
  float mini = min(m, min(min(n, s), min(e, o)));
  float maxi = max(m, max(max(n, s), max(e, o)));
  float ecart = maxi - mini;
  if (ecart < max(0.0312, maxi * 0.125)) { gl_FragColor = centre; return; }
  float ne = lum(vUV + texel), so = lum(vUV - texel);
  float no = lum(vUV + vec2(-texel.x, texel.y)), se = lum(vUV + vec2(texel.x, -texel.y));
  float horiz = abs(no + so - 2.0 * o) + 2.0 * abs(n + s - 2.0 * m) + abs(ne + se - 2.0 * e);
  float vert = abs(no + ne - 2.0 * n) + 2.0 * abs(o + e - 2.0 * m) + abs(so + se - 2.0 * s);
  bool plat = horiz >= vert;
  float l1 = plat ? s : o, l2 = plat ? n : e;
  bool premier = abs(l1 - m) >= abs(l2 - m);
  float seuil = 0.25 * max(abs(l1 - m), abs(l2 - m));
  float pas = plat ? texel.y : texel.x;
  if (premier) pas = -pas;
  float moyenne = 0.5 * ((premier ? l1 : l2) + m);
  vec2 bord = vUV;
  if (plat) bord.y += pas * 0.5; else bord.x += pas * 0.5;
  vec2 dir = plat ? vec2(texel.x, 0.0) : vec2(0.0, texel.y);
  vec2 a = bord - dir, b = bord + dir;
  float ea = lum(a) - moyenne, eb = lum(b) - moyenne;
  for (int i = 0; i < 10; i++) {
    float k = i < 4 ? 1.0 : (i < 8 ? 2.0 : 4.0);
    if (abs(ea) < seuil) { a -= dir * k; ea = lum(a) - moyenne; }
    if (abs(eb) < seuil) { b += dir * k; eb = lum(b) - moyenne; }
  }
  float da = plat ? vUV.x - a.x : vUV.y - a.y;
  float db = plat ? b.x - vUV.x : b.y - vUV.y;
  bool bon = ((da < db ? ea : eb) < 0.0) != (m < moyenne);
  float glisse = bon ? 0.5 - min(da, db) / (da + db) : 0.0;
  // Détails plus fins qu'un pixel.
  float tour = (2.0 * (n + s + e + o) + ne + no + se + so) / 12.0;
  float fin = smoothstep(0.0, 1.0, clamp(abs(tour - m) / ecart, 0.0, 1.0));
  glisse = max(glisse, fin * fin * 0.6);
  vec2 uv = vUV;
  if (plat) uv.y += pas * glisse; else uv.x += pas * glisse;
  gl_FragColor = texture2D(image, uv);
}`;

/** Halo : seules les couleurs vives et claires (flammes, lampes, éclats) rayonnent. */
export const HALO_EXTRAIT = `precision mediump float;
uniform sampler2D image;
uniform vec2 texel;
varying vec2 vUV;
void main() {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 d = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0);
    vec3 c = texture2D(image, vUV + d * texel).rgb;
    float maxi = max(c.r, max(c.g, c.b));
    float teinte = (maxi - min(c.r, min(c.g, c.b))) / max(maxi, 0.001);
    // Seuil haut : la veste blanche, le carrelage et le bois clair restent nets.
    s += c * smoothstep(0.82, 0.99, maxi) * smoothstep(0.2, 0.6, teinte);
  }
  gl_FragColor = vec4(s * 0.25, 1.0);
}`;

export const HALO_FLOU = `precision mediump float;
uniform sampler2D image;
uniform vec2 texel;
varying vec2 vUV;
void main() {
#ifdef HORIZONTAL
  vec2 d = vec2(texel.x, 0.0);
#else
  vec2 d = vec2(0.0, texel.y);
#endif
  vec3 s = texture2D(image, vUV).rgb * 0.227;
  s += (texture2D(image, vUV + d * 1.385).rgb + texture2D(image, vUV - d * 1.385).rgb) * 0.316;
  s += (texture2D(image, vUV + d * 3.231).rgb + texture2D(image, vUV - d * 3.231).rgb) * 0.07;
  gl_FragColor = vec4(s, 1.0);
}`;

export const FINITION = `precision mediump float;
uniform sampler2D image;
uniform sampler2D lueur;
uniform vec2 texel;
varying vec2 vUV;
void main() {
  vec4 source = texture2D(image, vUV);
  vec3 c = source.rgb;
#ifdef NETTETE
  vec3 n = texture2D(image, vUV + vec2(0.0, texel.y)).rgb, s = texture2D(image, vUV - vec2(0.0, texel.y)).rgb;
  vec3 e = texture2D(image, vUV + vec2(texel.x, 0.0)).rgb, o = texture2D(image, vUV - vec2(texel.x, 0.0)).rgb;
  // Bornée par le voisinage : pas de liseré autour des silhouettes.
  vec3 mini = min(c, min(min(n, s), min(e, o))), maxi = max(c, max(max(n, s), max(e, o)));
  c = clamp(c + (c * 4.0 - n - s - e - o) * 0.22, mini, maxi);
#endif
#ifdef HALO
  c += texture2D(lueur, vUV).rgb * 1.1 * (1.0 - c * 0.6);
#endif
#ifdef ETALONNAGE
  c = (c - 0.42) * 1.06 + 0.42;
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.1);
#endif
  gl_FragColor = vec4(c, source.a);
}`;
