# Balayage des locuteurs Piper (fr_FR-mls-medium, de_DE-mls-medium)

Produit par la session « voix HD » (décembre 2026) pour choisir la distribution de `src/core/tts/cast.ts`.

> **Décision finale :** l'allemand utilise les choix de_DE-mls ci-dessous. Le français est passé sur
> **fr_FR-upmc-medium** (Jessica = 0, Pierre = 1), bien plus net (transcription quasi parfaite sur la phrase
> difficile, contre WER 0,3–0,5 pour les meilleurs locuteurs MLS) ; le balayage fr_FR-mls reste ici pour mémoire
> (les « Choix » fr ne sont plus utilisés).

**Méthode.** Le jeu compilé (`vite build`) tourne dans Chromium (Playwright) ; chaque locuteur dit la même phrase
via `window.__tts.synth` (débit 1, expressivité 1, sans effet). Sur le WAV obtenu (22 050 Hz) :

- **F0** : fréquence fondamentale médiane (YIN simplifié, trames de 40 ms, voisées seulement) et percentiles
  10–90 (étendue de l'intonation). Genre estimé : H si F0 < 150 Hz, F si F0 > 175 Hz, « H/F ? » entre les deux.
- **Durée**, **RMS** (niveau), **fond** = RMS du 10ᵉ percentile des trames de 50 ms (bruit de fond, ronflement :
  médiane 0,0004 ; signalé au-delà de 0,004), part d'énergie au-dessus de 6 kHz (souffle).
- **Intelligibilité** : transcription par whisper-small (transformers.js, ONNX q8, langue imposée) et WER
  (taux d'erreur de mots, accents et ponctuation ignorés). Repères : ≤ 0,07 très bonne, ≤ 0,2 bonne, ≤ 0,4 moyenne.

**Constats.**

- de_DE-mls : 223 locuteurs sur 236 bien intelligibles ; voix nettes.
- fr_FR-mls (livres audio LibriVox) : nettement moins net que les voix fr mono-locuteur (siwis, upmc, et Kokoro
  ff_siwis, transcrits sans faute). Sur la phrase test, 61 locuteurs sur 125 ont un WER ≤ 0,2 ; sur une phrase
  plus difficile (« Le couloir nord est scellé. Prenez l'échelle de service… ») même les meilleurs ont un WER
  de 0,3–0,5. Une expressivité de 0,6 (bruit d'échantillonnage réduit) améliore un peu la netteté : c'est le
  réglage par défaut des voix fr. Le « R » initial (« Restez ») est souvent mangé.
- Synthétiser phrase par phrase et recoller dégrade fortement les voix MLS (débit ralenti, WER ×3) : le moteur
  synthétise toute la réplique d'un tenant.

## Français — fr_FR-mls-medium (125 locuteurs)

Phrase : « Bonjour, je suis le gardien de la station. Restez près de moi, le couloir est dangereux. »

Synthèse : 1.20 s médiane par réplique (durée médiane 6.2 s) ; 61 locuteurs sur 125 avec WER ≤ 0,2 ; 49 H, 53 F estimés.

**Choix :** Pell → **98** · Varn → **39** · Sand, Cortex → **6** · Mara → **94** · le Chantre → **105** · inconnu (homme) → **21** · inconnue (femme) → **95**

| Locuteur | F0 (Hz) | P10–P90 | Genre | Durée (s) | RMS | Fond | Note | Rôle | Transcription (whisper) |
|---:|---:|---|---|---:|---:|---:|---|---|---|
| 0 | 104 | 94–112 | H | 5.31 | 0.051 | 0.0005 | bonne (WER 0.12), monocorde |  | Enjou, je suis le gardien de la station. Ostez près de moi, le couloir est dangereux. |
| 1 | 168 | 152–196 | H/F ? | 7.72 | 0.034 | 0.0002 | bonne (WER 0.19), lente |  | Bon, jour, je suis le gardien de la station. Vostez près de moi, le couloir est dangereux. |
| 2 | 165 | 155–182 | H/F ? | 6.33 | 0.035 | 0.0005 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 3 | 202 | 190–216 | F | 6.04 | 0.051 | 0.0005 | moyenne (WER 0.31) |  | — Bonne jour, je suis le gardien de la station. — C'était près de moi. Le coumoir est dangereux. |
| 4 | 193 | 175–207 | F | 5.45 | 0.035 | 0.0000 | moyenne (WER 0.25) |  | — Hein, jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 5 | 93 | 85–106 | H | 6.71 | 0.037 | 0.0001 | mauvaise (WER 0.75), monocorde |  | « Je vous dis, devant jour, je suis le gardien de la station. A ce temps-là, le couloir avait d'enjeu. |
| 6 | 87 | 81–101 | H | 5.61 | 0.039 | 0.0013 | bonne (WER 0.12), monocorde | Sand, Cortex | Bonjour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 7 | 153 | 134–168 | H/F ? | 5.18 | 0.042 | 0.0006 | bonne (WER 0.12) |  | « Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. » |
| 8 | 160 | 144–182 | H/F ? | 6.46 | 0.095 | 0.0000 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 9 | 176 | 161–195 | F | 5.68 | 0.032 | 0.0006 | bonne (WER 0.12) |  | Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 10 | 115 | 94–127 | H | 7.76 | 0.028 | 0.0002 | très bonne (WER 0.06), lente |  | Bonjour, je suis le gardien de la station. Stay près de moi. Le couloir est dangereux. |
| 11 | 191 | 176–214 | F | 5.6 | 0.023 | 0.0004 | bonne (WER 0.19) |  | Je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 12 | 165 | 152–187 | H/F ? | 4.9 | 0.033 | 0.0005 | très bonne (WER 0.06) |  | Bonjour, je suis le gardien de la station. Instait près de moi. Le couloir est dangereux. |
| 13 | 105 | 98–115 | H | 6.28 | 0.048 | 0.0002 | moyenne (WER 0.25), monocorde |  | Un jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 14 | 210 | 198–235 | F | 5.12 | 0.034 | 0.0003 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. Vingt-stées près de moi. Le couloir est dangereux. |
| 15 | 167 | 158–179 | H/F ? | 6.57 | 0.033 | 0.0005 | mauvaise (WER 0.69), monocorde |  | En ce jour, je suis le gardien de la station. |
| 16 | 101 | 94–111 | H | 5.99 | 0.030 | 0.0005 | moyenne (WER 0.38), monocorde |  | "En jour, je suis le gardien de la station. C'était près de moi, le cou noir est dangereux." |
| 17 | 168 | 145–208 | H/F ? | 5.11 | 0.034 | 0.0002 | bonne (WER 0.12) |  | Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 18 | 199 | 187–220 | F | 5.49 | 0.033 | 0.0002 | bonne (WER 0.12) |  | — Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 19 | 181 | 168–195 | F | 6.18 | 0.034 | 0.0001 | moyenne (WER 0.31) |  | — Bonjour, je suis le gardien de la station. — Est-ce que tu es près de moi? Le couloir est dangereux. |
| 20 | 130 | 122–149 | H | 5.18 | 0.026 | 0.0002 | bonne (WER 0.19) |  | Vromb, jour je suis le gardien de la station. Hostez près de moi, le couloir est dangereux. |
| 21 | 126 | 112–146 | H | 5.71 | 0.034 | 0.0001 | très bonne (WER 0.06) | inconnu (homme) | Bonjour, je suis le gardien de la station. Restez près de moi. Le coumoir est dangereux. |
| 22 | 216 | 197–240 | F | 7.01 | 0.038 | 0.0002 | moyenne (WER 0.25) |  | En jour, je suis le quartien de la station. Avustez près de moi. Le couloir est dangereux. |
| 23 | 188 | 166–213 | F | 8.38 | 0.046 | 0.0086 | moyenne (WER 0.38), **bruit de fond**, lente |  | — Bonjour. Je suis le gardien de la station. Est-ce que tu es prête de moi? Le couloir est dangereux. |
| 24 | 197 | 176–216 | F | 7.16 | 0.035 | 0.0002 | moyenne (WER 0.31) |  | — Bon, jour, je suis le gardien de la station. — Stez près de moi. Le couloir est dangereux. — Ah, ah. |
| 25 | 223 | 208–248 | F | 6.78 | 0.051 | 0.0011 | bonne (WER 0.19) |  | — Bon, Jo, je suis le gardien de la station. Vincitez près de moi. Le couloir est dangereux. |
| 26 | 176 | 166–195 | F | 4.23 | 0.030 | 0.0003 | moyenne (WER 0.25), rapide |  | « Non, jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. » |
| 27 | 90 | 76–118 | H | 6.66 | 0.055 | 0.0004 | moyenne (WER 0.25) |  | Un jour, je suis le gardien de la station. L'astée près de moi, le couloir est dangereux. |
| 28 | 122 | 111–133 | H | 5.39 | 0.034 | 0.0000 | bonne (WER 0.12), monocorde |  | Bonjour, je suis le gardien de la station. Vous êtes près de moi. Le couloir est dangereux. |
| 29 | 206 | 192–225 | F | 4.91 | 0.035 | 0.0014 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 30 | 168 | 153–194 | H/F ? | 4.11 | 0.022 | 0.0000 | mauvaise (WER 0.44), rapide |  | aujourd'hui, je suis le gardien de la station. A rester près de moi, le cou a rédengé. |
| 31 | 197 | 177–227 | F | 4.85 | 0.034 | 0.0017 | bonne (WER 0.12) |  | Bonjour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 32 | 124 | 117–136 | H | 6.19 | 0.053 | 0.0325 | très bonne (WER 0.06), **bruit de fond**, monocorde |  | Bonjour. Je suis le gardien de la station. Stez près de moi. Le couloir est dangereux. |
| 33 | 115 | 96–128 | H | 4.54 | 0.034 | 0.0022 | bonne (WER 0.12), rapide |  | Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 34 | 216 | 208–237 | F | 5.5 | 0.035 | 0.0001 | bonne (WER 0.19) |  | « Jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. » |
| 35 | 110 | 95–122 | H | 5.6 | 0.030 | 0.0004 | bonne (WER 0.19) |  | «En jour, je suis le gardien de la station. Astez près de moi. Le couloir est dangereux. » |
| 36 | 103 | 97–127 | H | 4.14 | 0.034 | 0.0006 | moyenne (WER 0.25), rapide |  | "Van jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux." |
| 37 | 182 | 166–206 | F | 5.8 | 0.037 | 0.0000 | bonne (WER 0.12) |  | Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 38 | 105 | 98–118 | H | 6.2 | 0.028 | 0.0002 | bonne (WER 0.12), monocorde |  | Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 39 | 204 | 192–216 | F | 4.26 | 0.039 | 0.0004 | bonne (WER 0.12), rapide, monocorde | Varn | « Bonjour, je suis le gardien de la station, c'était près de moi. Le couloir est dangereux. » |
| 40 | 111 | 99–129 | H | 5.96 | 0.033 | 0.0016 | bonne (WER 0.19) |  | Bonjour, je suis le gardien de la station. Enfin, c'était près de moi. Le couloir est dangereux. |
| 41 | 187 | 172–209 | F | 5.24 | 0.036 | 0.0005 | très bonne (WER 0.06) |  | "Bonjour, je suis le gardien de la station. Vostée près de moi, le couloir est dangereux." |
| 42 | 121 | 105–213 | H | 5.24 | 0.025 | 0.0003 | bonne (WER 0.12) |  | Bonjour, je suis le gardien de la station, c'était près de moi, le couloir est dangereux. |
| 43 | 206 | 191–235 | F | 5.51 | 0.030 | 0.0006 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 44 | 204 | 185–232 | F | 6.93 | 0.062 | 0.0007 | bonne (WER 0.12) |  | « Bonjour, je suis le gardien de la station, d'investir près de moi. Le couloir est dangereux. » |
| 45 | 96 | 89–106 | H | 6.1 | 0.034 | 0.0013 | bonne (WER 0.19), monocorde |  | — Bonne jour, je suis le gardien de la station. Hostez près de moi, le couloir est dangereux. |
| 46 | 102 | 93–118 | H | 5.13 | 0.041 | 0.0011 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 47 | 204 | 195–228 | F | 6.92 | 0.040 | 0.0053 | bonne (WER 0.19), **bruit de fond** |  | « Bonjour, je suis le gardien de la station. Passe-t-es près de moi. Le couloir est dangereux. » |
| 48 | 206 | 187–223 | F | 6.94 | 0.040 | 0.0021 | bonne (WER 0.19) |  | A jour, je suis le gardien de la station. Pasté près de moi, le couloir est dangereux. |
| 49 | 167 | 149–193 | H/F ? | 5.36 | 0.034 | 0.0000 | bonne (WER 0.12) |  | Véran, jour, je suis le gardien de la station. Restez près de moi, le couloir est dangereux. |
| 50 | 175 | 165–193 | H/F ? | 4.63 | 0.093 | 0.0041 | moyenne (WER 0.25), **bruit de fond**, rapide |  | Bonjour, je suis le gardien de la station. C'était près de moi, le cou noir est dangereux. |
| 51 | 182 | 168–197 | F | 6.52 | 0.029 | 0.0005 | moyenne (WER 0.38) |  | En jour, je suis le gardien de la station, L'astée près de moi, le cou noir est dangereux. |
| 52 | 95 | 87–108 | H | 5.15 | 0.059 | 0.0045 | très bonne (WER 0.06), **bruit de fond**, monocorde |  | — Bonjour, je suis le gardien de la station. Stez près de moi, le couloir est dangereux. |
| 53 | 242 | 218–262 | F | 6.77 | 0.023 | 0.0001 | moyenne (WER 0.38) |  | Je suis le gardien de la station. C'était près de moi. Le couloir est dans, je re- |
| 54 | 190 | 175–210 | F | 5.55 | 0.040 | 0.0003 | bonne (WER 0.19) |  | « Jours, je suis le gardien de la station. Avorc'etait près de moi, le couloir est dangereux. » |
| 55 | 204 | 190–220 | F | 6.22 | 0.030 | 0.0000 | très bonne (WER 0.06) |  | Bonjour, je suis le gardien de la station, instée près de moi. Le couloir est dangereux. |
| 56 | 165 | 153–178 | H/F ? | 5.61 | 0.031 | 0.0000 | bonne (WER 0.12) |  | pour jour, je suis le gardien de la station. Restez près de moi, le couloir est dangereux. |
| 57 | 197 | 181–218 | F | 7.5 | 0.024 | 0.0003 | moyenne (WER 0.31) |  | — Eh! — Bon, jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 58 | 141 | 127–161 | H | 6.65 | 0.035 | 0.0198 | bonne (WER 0.19), **bruit de fond** |  | Bonjour, je suis le Berdien de la station. C'était près de moi. Le couloir est dangereux. |
| 59 | 179 | 160–200 | F | 5.27 | 0.021 | 0.0021 | bonne (WER 0.19), faible |  | Je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 60 | 181 | 171–197 | F | 4.77 | 0.039 | 0.0009 | moyenne (WER 0.25) |  | Un jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 61 | 160 | 148–176 | H/F ? | 7.5 | 0.052 | 0.0001 | moyenne (WER 0.31) |  | « Oh! jour, je suis le gardien de la station! — S't'es près de moi, le couloir est dangereux! |
| 62 | 214 | 200–237 | F | 7.23 | 0.031 | 0.0001 | moyenne (WER 0.31) |  | Bonjour. Je suis le gardien de la station. Est-ce que tu es près de moi? Le couloir est dangereux. |
| 63 | 96 | 89–108 | H | 5.84 | 0.031 | 0.0002 | moyenne (WER 0.25), monocorde |  | - Bon, jour. Je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 64 | 117 | 110–132 | H | 4.92 | 0.013 | 0.0004 | moyenne (WER 0.25), faible, monocorde |  | en jour, je suis le gardien de la station, c'était près de moi, le couloir est dangereux. |
| 65 | 95 | 82–111 | H | 8.16 | 0.062 | 0.0003 | moyenne (WER 0.31), lente |  | « Vain, jour, je suis le gardien de la station. Fasse-t-es près de moi. Le couloir est dangereux. |
| 66 | 153 | 142–171 | H/F ? | 9.23 | 0.053 | 0.0003 | bonne (WER 0.19), lente |  | Je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 67 | 109 | 94–120 | H | 4.11 | 0.022 | 0.0014 | bonne (WER 0.12), rapide |  | "Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux." |
| 68 | 225 | 210–242 | F | 6.48 | 0.026 | 0.0003 | bonne (WER 0.19) |  | Bonjour, je suis le gardien de la station. T'es restée près de moi, le couloir est dangereux. |
| 69 | 190 | 174–207 | F | 5.0 | 0.031 | 0.0012 | bonne (WER 0.19) |  | - Un jour, je suis le gardien de la station. Stay près de moi. Le couloir est dangereux. |
| 70 | 169 | 153–184 | H/F ? | 3.81 | 0.038 | 0.0015 | moyenne (WER 0.25), rapide |  | « En jour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. » |
| 71 | 130 | 115–141 | H | 8.81 | 0.046 | 0.0001 | bonne (WER 0.19), lente |  | Vain, jour, je suis le gardien de la station. Arrestez près de moi. Le couloir est dangereux. |
| 72 | 193 | 176–207 | F | 4.77 | 0.035 | 0.0006 | moyenne (WER 0.25) |  | « Un jour, je suis le gardien de la station, c'était près de moi, le couloir est dangereux. |
| 73 | 197 | 179–223 | F | 6.34 | 0.047 | 0.0007 | moyenne (WER 0.25) |  | « Enfin, jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. » |
| 74 | 106 | 91–126 | H | 5.64 | 0.044 | 0.0060 | bonne (WER 0.19), **bruit de fond** |  | «En jour, je suis le gardien de la station. Vitez près de moi, le couloir est dangereux. » |
| 75 | 206 | 193–218 | F | 5.31 | 0.048 | 0.0040 | mauvaise (WER 0.44) |  | Un jour, je suis le gardien de la station. A c'était près de moi, le convoi avait dangereux. |
| 76 | 212 | 193–237 | F | 8.74 | 0.032 | 0.0001 | moyenne (WER 0.25), lente |  | — Bonjour, je suis le gardien de la station. Est-ce-t-il près de moi? Le couloir est dangereux. |
| 77 | 114 | 97–138 | H | 9.5 | 0.022 | 0.0001 | mauvaise (WER 0.50), lente, faible |  | « Bonjour, je suis le gardien de la station. |
| 78 | 110 | 104–124 | H | 5.0 | 0.031 | 0.0011 | bonne (WER 0.19), monocorde |  | Bonjour, je suis le gardien de la station. Pense-t-es près de moi. Le couloir est dangereux. |
| 79 | 133 | 120–141 | H | 6.14 | 0.042 | 0.0006 | moyenne (WER 0.31), monocorde |  | « En jour, je suis le gardien de la station. L'instée est près de moi. Le couloir est dangereux. » |
| 80 | 108 | 90–127 | H | 6.85 | 0.050 | 0.0000 | bonne (WER 0.19) |  | En jour, je suis le gardien de la station. Stez près de moi, le couloir est dangereux. |
| 81 | 109 | 104–129 | H | 5.38 | 0.019 | 0.0009 | moyenne (WER 0.25), faible |  | Un jour, je suis le gardien de la station, à rester près de moi. Le couloir est dangereux. |
| 82 | 122 | 112–130 | H | 5.31 | 0.070 | 0.0013 | bonne (WER 0.12), monocorde |  | « Bonjour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. » |
| 83 | 205 | 188–242 | F | 6.63 | 0.037 | 0.0003 | très bonne (WER 0.06) |  | — Je suis le gardien de la station. — Restez près de moi. Le couloir est dangereux. |
| 84 | 89 | 83–99 | H | 6.87 | 0.035 | 0.0001 | bonne (WER 0.19), monocorde |  | — Bonjour, je suis le gardien de la station. — Est-ce-tu près de moi? Le couloir est dangereux. |
| 85 | 198 | 184–218 | F | 3.94 | 0.037 | 0.0029 | moyenne (WER 0.31), rapide |  | Bonjour, je suis le gardien de la station. Stay près de moi. Eqoua, arrête d'enjure. |
| 86 | 193 | 175–220 | F | 5.27 | 0.038 | 0.0011 | moyenne (WER 0.38) |  | — Bonjour, je suis le gardien de la station. — Est-ce-t-t-t-t près de moi? Le couloir est dangereux. |
| 87 | 113 | 97–125 | H | 7.7 | 0.044 | 0.0004 | très bonne (WER 0.06), lente |  | — Bonjour, je suis le gardien de la station. — Assez près de moi, le couloir est dangereux. |
| 88 | 210 | 185–245 | F | 5.89 | 0.028 | 0.0002 | moyenne (WER 0.25) |  | « En jour, je suis le gardien de la station. C'est près de moi. Le couloir est dangereux. » |
| 89 | 147 | 136–170 | H | 7.62 | 0.041 | 0.0024 | bonne (WER 0.12), lente |  | En jour, je suis le gardien de la station. Restez près de moi, le couloir est dangereux. |
| 90 | 139 | 127–161 | H | 5.53 | 0.063 | 0.0002 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 91 | 104 | 90–115 | H | 4.16 | 0.054 | 0.0020 | bonne (WER 0.19), rapide |  | Je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 92 | 194 | 171–220 | F | 5.54 | 0.027 | 0.0001 | bonne (WER 0.19) |  | Un jour, je suis le gardien de la station. — Stez près de moi, le couloir est dangereux. |
| 93 | 109 | 102–133 | H | 7.16 | 0.044 | 0.0002 | moyenne (WER 0.31) |  | En jour, je suis le gardien de la station. A c'était près de moi, le couloir est dangereux. |
| 94 | 199 | 179–219 | F | 6.71 | 0.041 | 0.0002 | très bonne (WER 0.00) | Mara | « Bonjour, je suis le gardien de la station. Restez près de moi. Le couloir est dangereux. » |
| 95 | 195 | 181–216 | F | 4.98 | 0.056 | 0.0012 | bonne (WER 0.12) | inconnue (femme) | Bonjour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 96 | 190 | 175–215 | F | 6.86 | 0.040 | 0.0003 | moyenne (WER 0.31) |  | En jour, je suis le berdien de la station. L'avstée près de moi, le couloir est dangereux. |
| 97 | 145 | 133–166 | H | 7.37 | 0.043 | 0.0002 | moyenne (WER 0.38) |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir aidant Jorot. |
| 98 | 103 | 87–120 | H | 8.46 | 0.042 | 0.0002 | très bonne (WER 0.06), lente | Pell | Bonjour, je suis le gardien de la station. Astez près de moi. Le couloir est dangereux. |
| 99 | 197 | 178–218 | F | 7.69 | 0.021 | 0.0013 | moyenne (WER 0.25), lente, faible |  | Rends jour, je suis le gardien de la station. S'impester près de moi, le couloir est dangereux. |
| 100 | 142 | 124–166 | H | 7.7 | 0.046 | 0.0002 | bonne (WER 0.19), lente |  | Un jour, je suis le gardien de la station. Finstez près de moi. Le couloir est dangereux. |
| 101 | 156 | 140–172 | H/F ? | 6.18 | 0.039 | 0.0003 | mauvaise (WER 0.50) |  | — Un jour, je suis le gardien de la station. Est-ce que c'était près de moi? Le couloir avait dangereux. |
| 102 | 170 | 156–199 | H/F ? | 6.83 | 0.043 | 0.0005 | moyenne (WER 0.31) |  | « En jour, je suis le gardien de la station. Avez-tu été près de moi? Le couloir est dangereux. » |
| 103 | 104 | 99–116 | H | 6.82 | 0.034 | 0.0001 | moyenne (WER 0.25), monocorde |  | — Un jour, je suis le gardien de la station. — C'était près de moi, le couloir est dangereux. |
| 104 | 152 | 139–167 | H/F ? | 6.07 | 0.037 | 0.0002 | bonne (WER 0.19) |  | En jour, je suis le gardien de la station. Enstez près de moi. Le couloir est dangereux. |
| 105 | 100 | 92–111 | H | 6.97 | 0.060 | 0.0003 | bonne (WER 0.19), monocorde | le Chantre | En jour, je suis le gardien de la station. Astez près de moi, le couloir est dangereux. |
| 106 | 185 | 172–212 | F | 7.47 | 0.046 | 0.0007 | moyenne (WER 0.38) |  | — Bonjour. Je suis vegardien de la station. — Est-ce-t-il près de moi? Le couloir est dangereux. |
| 107 | 193 | 170–220 | F | 7.71 | 0.045 | 0.0006 | bonne (WER 0.19), lente |  | « Bonjour, je suis le gardien de la station. Passe-t-es près de moi. Le couloir est dangereux. |
| 108 | 104 | 93–134 | H | 7.81 | 0.036 | 0.0001 | moyenne (WER 0.25), lente |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 109 | 179 | 160–200 | F | 6.86 | 0.047 | 0.0004 | mauvaise (WER 0.62) |  | En jour, je suis le gardien de la station. |
| 110 | 163 | 146–194 | H/F ? | 8.32 | 0.050 | 0.0002 | très bonne (WER 0.06), lente |  | Bonjour, je suis le gardien de la station. Enstez près de moi. Le couloir est dangereux. |
| 111 | 181 | 167–208 | F | 6.9 | 0.041 | 0.0004 | mauvaise (WER 0.56) |  | Je suis le gardien de la station. |
| 112 | 175 | 157–211 | H/F ? | 7.05 | 0.057 | 0.0008 | moyenne (WER 0.31) |  | En jour, je suis le gardien de la station. Dans les stées près de moi, le couloir est dangereux. |
| 113 | 179 | 167–212 | F | 6.77 | 0.055 | 0.0218 | moyenne (WER 0.25), **bruit de fond** |  | « Je suis le gardien de la station. Vous allez rester près de moi. Le couloir est dangereux. » |
| 114 | 170 | 152–200 | H/F ? | 6.98 | 0.035 | 0.0004 | moyenne (WER 0.38) |  | « Je suis le gardien de la station. C'était près de moi, le couloir et d'Angereux. » |
| 115 | 179 | 166–200 | F | 6.52 | 0.049 | 0.0006 | moyenne (WER 0.31) |  | En jour, je suis le gardien de la station. L'hosté près de moi, le couloir est dangereux pas. |
| 116 | 109 | 92–125 | H | 6.5 | 0.052 | 0.0003 | bonne (WER 0.12) |  | Bonjour, je suis le gardien de la station. C'était près de moi, le couloir est dangereux. |
| 117 | 149 | 137–166 | H | 7.43 | 0.038 | 0.0001 | mauvaise (WER 0.44) |  | — Franç, un jour je suis le gardien de la station. — Vest-et près de moi, le cou noir est dangereux. |
| 118 | 147 | 135–166 | H | 7.48 | 0.052 | 0.0004 | moyenne (WER 0.31) |  | « Je suis le gardien de la station. — S'il t'ait près de moi, le couloir est dangereux. |
| 119 | 184 | 167–204 | F | 5.41 | 0.037 | 0.0006 | moyenne (WER 0.25) |  | En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. |
| 120 | 163 | 150–190 | H/F ? | 7.36 | 0.038 | 0.0002 | bonne (WER 0.19) |  | Je suis le gardien de la station. Ça restait près de moi. Le couloir est dangereux. |
| 121 | 178 | 159–195 | F | 7.16 | 0.030 | 0.0000 | moyenne (WER 0.25) |  | le vend-jour, je suis le gardien de la station. Envité près de moi, le couloir est dangereux |
| 122 | 166 | 146–188 | H/F ? | 5.55 | 0.045 | 0.0003 | moyenne (WER 0.31) |  | En jour, je suis le gardien de la station. A c'était près de moi. Le couloir est dangereux. |
| 123 | 109 | 93–118 | H | 5.76 | 0.043 | 0.0004 | moyenne (WER 0.25) |  | « En jour, je suis le gardien de la station. C'était près de moi. Le couloir est dangereux. » |
| 124 | 172 | 160–190 | H/F ? | 6.4 | 0.034 | 0.0001 | moyenne (WER 0.25) |  | Un jour, je suis le gardien de la station. L'hosté près de moi, le couloir est dangereux. |

## Allemand — de_DE-mls-medium (236 locuteurs)

Phrase : « Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. »

Synthèse : 1.14 s médiane par réplique (durée médiane 5.3 s) ; 223 locuteurs sur 236 avec WER ≤ 0,2 ; 109 H, 104 F estimés.

**Choix :** Pell → **16** · Varn → **114** · Sand, Cortex → **194** · Mara → **66** · inconnu (homme) → **128** · inconnue (femme) → **113** · Intendance → **100** · Conseil → **51**

| Locuteur | F0 (Hz) | P10–P90 | Genre | Durée (s) | RMS | Fond | Note | Rôle | Transcription (whisper) |
|---:|---:|---|---|---:|---:|---:|---|---|---|
| 0 | 165 | 145–194 | H/F ? | 8.94 | 0.040 | 0.0021 | très bonne (WER 0.06), lente |  | Guten Tag, ich bin der Wester der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 1 | 112 | 98–131 | H | 6.04 | 0.041 | 0.0089 | bonne (WER 0.12), **bruit de fond** |  | Guten Tags. Ich bin der Mächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 2 | 181 | 164–200 | F | 5.27 | 0.041 | 0.0027 | bonne (WER 0.12) |  | Guten Tats. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 3 | 140 | 119–153 | H | 6.32 | 0.033 | 0.0001 | bonne (WER 0.19) |  | Guten Tags. Ich bin der Lechter der Station. Bleiben Sie bei mir, der Gann ist gefährlich. |
| 4 | 181 | 163–214 | F | 5.99 | 0.028 | 0.0003 | bonne (WER 0.19) |  | Guten Tats. Ich bin der Wächter der Station, leiden Sie bei mir. Der Gamm ist gefährlich. |
| 5 | 188 | 165–212 | F | 4.47 | 0.038 | 0.0030 | très bonne (WER 0.06), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 6 | 102 | 91–120 | H | 5.62 | 0.042 | 0.0001 | bonne (WER 0.12) |  | Guten Tats. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 7 | 91 | 83–106 | H | 5.12 | 0.049 | 0.0017 | très bonne (WER 0.06), monocorde |  | Guten Tat, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 8 | 116 | 86–127 | H | 6.11 | 0.033 | 0.0006 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 9 | 101 | 86–113 | H | 4.89 | 0.028 | 0.0004 | bonne (WER 0.19) |  | "Guten Tags. Ich bin der Wächtet der Station. Bleiben Sie bei mir, der Wärm ist gefährlich." |
| 10 | 225 | 188–281 | F | 6.94 | 0.033 | 0.0002 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Leiben Sie bei mir. Der Gern ist gefährlich. |
| 11 | 115 | 91–141 | H | 5.49 | 0.028 | 0.0007 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 12 | 237 | 194–262 | F | 5.85 | 0.033 | 0.0000 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Dächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 13 | 120 | 108–133 | H | 5.97 | 0.048 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 14 | 200 | 175–225 | F | 5.34 | 0.029 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der dann ist gefährlich. |
| 15 | 245 | 210–278 | F | 4.14 | 0.043 | 0.0006 | moyenne (WER 0.25), rapide |  | Guten Tat. Ich bin der Lechter der Station. Weinen Sie bei mir, der Garn ist gefährlich. |
| 16 | 89 | 81–109 | H | 6.33 | 0.036 | 0.0002 | très bonne (WER 0.00) | Pell | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 17 | 178 | 161–223 | F | 5.58 | 0.030 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 18 | 134 | 117–157 | H | 5.26 | 0.032 | 0.0006 | moyenne (WER 0.31) |  | Gut und tat, ich bin der Wächter der Station, leiden Sie bei mir, der Gan ist gefährlich. |
| 19 | 208 | 188–218 | F | 5.14 | 0.033 | 0.0008 | bonne (WER 0.12) |  | Guten Tag, ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
| 20 | 119 | 93–135 | H | 5.76 | 0.045 | 0.0014 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Rechter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 21 | 132 | 110–153 | H | 5.22 | 0.036 | 0.0004 | bonne (WER 0.12) |  | Guten Tag, ich bin der Rechter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 22 | 125 | 107–143 | H | 5.9 | 0.038 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 23 | 161 | 148–187 | H/F ? | 5.51 | 0.043 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 24 | 125 | 96–135 | H | 5.1 | 0.026 | 0.0007 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 25 | 117 | 106–129 | H | 6.03 | 0.041 | 0.0004 | très bonne (WER 0.06), monocorde |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 26 | 225 | 197–242 | F | 5.56 | 0.036 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 27 | 134 | 117–145 | H | 5.2 | 0.032 | 0.0006 | moyenne (WER 0.25) |  | "Ruten Tats. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich." |
| 28 | 172 | 152–213 | H/F ? | 5.1 | 0.037 | 0.0012 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 29 | 128 | 104–156 | H | 5.57 | 0.038 | 0.0002 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir, der Garn ist gefährlich. |
| 30 | 218 | 196–253 | F | 5.14 | 0.041 | 0.0005 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Lechter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 31 | 187 | 172–210 | F | 4.84 | 0.041 | 0.0018 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 32 | 131 | 111–151 | H | 5.11 | 0.059 | 0.0020 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gann ist gefährlich. |
| 33 | 190 | 176–215 | F | 5.39 | 0.037 | 0.0012 | moyenne (WER 0.25) |  | "Huten Taz, ich bin der Wächter der Station, leiden Sie bei mir, der Gann ist gefährlich." |
| 34 | 140 | 114–155 | H | 4.13 | 0.037 | 0.0039 | bonne (WER 0.12), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der kann es gefährlich. |
| 35 | 163 | 147–192 | H/F ? | 5.58 | 0.035 | 0.0002 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 36 | 202 | 185–231 | F | 5.87 | 0.035 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gan ist gefährlich. |
| 37 | 172 | 159–206 | H/F ? | 5.35 | 0.028 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Darm ist gefährlich. |
| 38 | 200 | 182–218 | F | 5.77 | 0.055 | 0.0007 | bonne (WER 0.12) |  | Guten Tat. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 39 | 91 | 83–116 | H | 4.54 | 0.046 | 0.0001 | très bonne (WER 0.06), rapide |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 40 | 202 | 181–266 | F | 5.64 | 0.029 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 41 | 117 | 104–130 | H | 4.73 | 0.018 | 0.0017 | bonne (WER 0.12), faible, souffle |  | Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 42 | 110 | 102–117 | H | 5.48 | 0.026 | 0.0009 | très bonne (WER 0.06), monocorde |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 43 | 141 | 120–151 | H | 4.93 | 0.046 | 0.0006 | moyenne (WER 0.25) |  | Udentags. Ich bin der Wächter der Station. Bleinen Sie bei mir. Der Garn ist gefährlich. |
| 44 | 110 | 101–131 | H | 5.11 | 0.030 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 45 | 112 | 98–120 | H | 5.53 | 0.036 | 0.0006 | très bonne (WER 0.00), monocorde |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 46 | 178 | 162–203 | F | 5.47 | 0.036 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kamm ist gefährlich. |
| 47 | 98 | 86–115 | H | 5.74 | 0.034 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 48 | 178 | 156–222 | F | 5.85 | 0.046 | 0.0005 | bonne (WER 0.12) |  | Guten Tat. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 49 | 111 | 104–122 | H | 4.79 | 0.039 | 0.0022 | bonne (WER 0.12), monocorde |  | Guten Tag, ich bin der Rechter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 50 | 227 | 208–259 | F | 5.05 | 0.018 | 0.0006 | bonne (WER 0.12), faible, souffle |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
| 51 | 193 | 175–212 | F | 4.91 | 0.039 | 0.0000 | très bonne (WER 0.06) | Conseil | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 52 | 197 | 176–227 | F | 6.18 | 0.034 | 0.0013 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 53 | 127 | 106–146 | H | 6.07 | 0.046 | 0.0010 | bonne (WER 0.19) |  | Guten Tags, ich bin der Wäschter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 54 | 212 | 187–232 | F | 5.61 | 0.027 | 0.0007 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächtere Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 55 | 108 | 90–133 | H | 7.43 | 0.043 | 0.0049 | très bonne (WER 0.06), **bruit de fond** |  | Guten Tags, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 56 | 115 | 102–154 | H | 4.85 | 0.029 | 0.0002 | bonne (WER 0.19) |  | Guten Tat. Ich bin der Wächter der Station. Meinen Sie bei mir. Der Gan ist gefährlich. |
| 57 | 190 | 174–208 | F | 5.42 | 0.022 | 0.0001 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 58 | 124 | 101–145 | H | 5.04 | 0.036 | 0.0004 | bonne (WER 0.12) |  | Guten Tats. Ich bin der Wächter der Station, leiden Sie bei mir, der Gang ist gefährlich. |
| 59 | 94 | 81–112 | H | 6.05 | 0.036 | 0.0001 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 60 | 129 | 114–170 | H | 5.46 | 0.028 | 0.0000 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 61 | 105 | 94–114 | H | 5.68 | 0.039 | 0.0024 | très bonne (WER 0.00), monocorde |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 62 | 194 | 171–208 | F | 4.88 | 0.021 | 0.0000 | bonne (WER 0.12), faible |  | Guten Tag. Ich bin der Wächter der Station. Weiden Sie bei mir. Der Gan ist gefährlich. |
| 63 | 201 | 182–240 | F | 4.46 | 0.027 | 0.0005 | moyenne (WER 0.25), rapide |  | Guten Tag. Ich bin der Rechter der Station. Bleiben Sie weinig, oder der Gan ist gefährlich. |
| 64 | 181 | 163–220 | F | 4.48 | 0.031 | 0.0018 | très bonne (WER 0.06), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 65 | 142 | 132–170 | H | 5.78 | 0.037 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 66 | 200 | 178–223 | F | 7.52 | 0.049 | 0.0005 | très bonne (WER 0.00), lente | Mara | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 67 | 124 | 117–147 | H | 4.25 | 0.023 | 0.0041 | mauvaise (WER 0.44), **bruit de fond**, rapide |  | "Und tat's, ich bin der Wächte der Station. Leiden Sie bei mir. Der ganz gefährlich." |
| 68 | 204 | 190–240 | F | 4.18 | 0.018 | 0.0000 | bonne (WER 0.12), rapide, faible |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der ganz gefährlich. |
| 69 | 217 | 200–242 | F | 6.47 | 0.036 | 0.0005 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gern ist gefährlich. |
| 70 | 178 | 161–202 | F | 6.21 | 0.028 | 0.0002 | très bonne (WER 0.00) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 71 | 245 | 216–269 | F | 5.05 | 0.040 | 0.0011 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 72 | 181 | 159–204 | F | 5.07 | 0.021 | 0.0000 | très bonne (WER 0.06), faible |  | Guten Tag, ich bin der Wächter der Station, beiden Sie bei mir, der Gang ist gefährlich. |
| 73 | 191 | 176–209 | F | 4.92 | 0.029 | 0.0000 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Rechter der Station. Bleiben Sie bei mir, der Gamm ist gefährlich. |
| 74 | 200 | 178–231 | F | 5.61 | 0.046 | 0.0054 | très bonne (WER 0.06), **bruit de fond** |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 75 | 185 | 165–207 | F | 4.9 | 0.031 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 76 | 190 | 171–208 | F | 4.5 | 0.038 | 0.0013 | très bonne (WER 0.06), rapide |  | Guten Tag, ich bin der Wächter der Station, bleiben Sie bei mir, der Garn ist gefährlich. |
| 77 | 192 | 167–214 | F | 4.37 | 0.018 | 0.0012 | très bonne (WER 0.06), rapide, faible |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 78 | 223 | 210–268 | F | 5.53 | 0.016 | 0.0029 | très bonne (WER 0.06), faible |  | Guten Tag, ich bin der Wächt der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 79 | 125 | 112–145 | H | 6.47 | 0.039 | 0.0003 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 80 | 119 | 107–131 | H | 4.03 | 0.036 | 0.0053 | bonne (WER 0.12), **bruit de fond**, rapide, monocorde |  | Guten Tag. Ich bin der Lechter der Station. Bleiben Sie bei mir, der gern ist gefährlich. |
| 81 | 137 | 111–152 | H | 4.37 | 0.033 | 0.0012 | bonne (WER 0.12), rapide |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
| 82 | 174 | 162–199 | H/F ? | 4.78 | 0.039 | 0.0010 | moyenne (WER 0.25) |  | Guten Tats. Ich finde, der Wächter der Station leiden Sie bei mir, der Garn ist gefährlich. |
| 83 | 138 | 120–149 | H | 4.33 | 0.024 | 0.0000 | très bonne (WER 0.06), rapide |  | Guten Tag. Ich bin der Wächter der Station. Beiden Sie bei mir. Der Gang ist gefährlich. |
| 84 | 190 | 166–214 | F | 6.71 | 0.026 | 0.0001 | bonne (WER 0.12) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 85 | 128 | 113–142 | H | 4.78 | 0.028 | 0.0000 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Rechter der Station. Bleiben Sie bei mir, der Gann ist gefährlich. |
| 86 | 159 | 146–192 | H/F ? | 5.65 | 0.020 | 0.0007 | moyenne (WER 0.25), faible |  | guten Tat. Ich bin der Lechter der Station. Bleiben Sie bei mir, denn dann ist gefährlich. |
| 87 | 208 | 192–240 | F | 5.8 | 0.042 | 0.0013 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
| 88 | 136 | 119–153 | H | 5.47 | 0.037 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 89 | 171 | 143–193 | H/F ? | 5.5 | 0.041 | 0.0002 | bonne (WER 0.19) |  | Guten Tags. Ich bin der Wächter der Station. Leiden Sie bei mir. Der dann ist gefährlich. |
| 90 | 192 | 161–216 | F | 6.63 | 0.030 | 0.0000 | très bonne (WER 0.00) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 91 | 172 | 153–195 | H/F ? | 5.48 | 0.031 | 0.0001 | bonne (WER 0.19) |  | guten Tat. Ich bin der Wächter der Station, bleiben Sie bei mir, der kann es gefährlich |
| 92 | 141 | 124–161 | H | 5.07 | 0.013 | 0.0003 | très bonne (WER 0.06), faible |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 93 | 193 | 166–223 | F | 5.19 | 0.030 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 94 | 200 | 183–221 | F | 5.35 | 0.039 | 0.0010 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Dann ist gefährlich. |
| 95 | 115 | 111–131 | H | 4.24 | 0.026 | 0.0005 | bonne (WER 0.12), rapide, monocorde |  | Guten Tag. Ich bin der Wächter der Station. Beiden Sie bei mir, der Garn ist gefährlich. |
| 96 | 115 | 96–134 | H | 4.3 | 0.046 | 0.0300 | bonne (WER 0.12), **bruit de fond**, rapide |  | Guten Tag, ich bin der Dächter der Station. Leiden Sie bei mir, der Gang ist gefährlich. |
| 97 | 110 | 101–115 | H | 4.74 | 0.019 | 0.0004 | très bonne (WER 0.06), faible, monocorde |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 98 | 187 | 167–220 | F | 6.23 | 0.028 | 0.0080 | bonne (WER 0.12), **bruit de fond** |  | Guten Tag. Ich bin der Bächter der Station. Bleiben Sie bei mir, der dann ist gefährlich. |
| 99 | 112 | 100–125 | H | 5.98 | 0.040 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 100 | 137 | 130–157 | H | 5.62 | 0.038 | 0.0017 | très bonne (WER 0.06) | Intendance | Guten Tag, ich bin der Wächter der Station, bleiben Sie bei mir. Der Garn ist gefährlich. |
| 101 | 89 | 81–98 | H | 4.35 | 0.056 | 0.0004 | bonne (WER 0.19), rapide, monocorde |  | Guten Tag. Ich bin der Dächter der Station. Leinen Sie bei mir, der dann ist gefährlich. |
| 102 | 237 | 216–259 | F | 5.24 | 0.029 | 0.0001 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Dächter der Station. Bleiben Sie bei mir. Der Dan ist gefährlich. |
| 103 | 177 | 156–206 | F | 4.56 | 0.036 | 0.0002 | très bonne (WER 0.00), rapide |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 104 | 217 | 200–235 | F | 5.14 | 0.033 | 0.0009 | bonne (WER 0.12) |  | Guten Tag, ich bin der Wächter der Station, bleiben Sie bei mir, der Garnwist gefährlich. |
| 105 | 153 | 140–168 | H/F ? | 4.98 | 0.035 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächte der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 106 | 225 | 204–253 | F | 5.72 | 0.026 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 107 | 218 | 199–257 | F | 5.43 | 0.034 | 0.0007 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 108 | 212 | 188–249 | F | 6.03 | 0.044 | 0.0012 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 109 | 124 | 98–138 | H | 4.79 | 0.028 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Lechter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 110 | 218 | 200–243 | F | 4.18 | 0.026 | 0.0027 | très bonne (WER 0.06), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 111 | 114 | 95–122 | H | 5.04 | 0.042 | 0.0037 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 112 | 125 | 111–141 | H | 4.18 | 0.035 | 0.0050 | bonne (WER 0.12), **bruit de fond**, rapide |  | Guten Tats, ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 113 | 193 | 176–202 | F | 5.38 | 0.040 | 0.0003 | très bonne (WER 0.06) | inconnue (femme) | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 114 | 192 | 179–208 | F | 4.59 | 0.031 | 0.0008 | très bonne (WER 0.00), rapide | Varn | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 115 | 113 | 101–129 | H | 4.57 | 0.033 | 0.0003 | très bonne (WER 0.00), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 116 | 103 | 87–122 | H | 6.21 | 0.032 | 0.0002 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 117 | 223 | 197–248 | F | 4.53 | 0.046 | 0.0011 | très bonne (WER 0.00), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 118 | 220 | 199–254 | F | 5.87 | 0.042 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 119 | 117 | 110–141 | H | 5.28 | 0.025 | 0.0024 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 120 | 208 | 194–230 | F | 5.21 | 0.023 | 0.0000 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Reiden Sie bei mir. Der Garn ist gefährlich. |
| 121 | 130 | 113–156 | H | 6.37 | 0.034 | 0.0001 | très bonne (WER 0.06) |  | Guten Tags, ich bin der Wächter der Station, bleiben Sie bei mir. Der Gang ist gefährlich. |
| 122 | 116 | 102–143 | H | 6.01 | 0.048 | 0.0004 | très bonne (WER 0.00) |  | Guten Tag, ich bin der Wächter, der Station, bleiben Sie bei mir, der Gang ist gefährlich. |
| 123 | 206 | 196–227 | F | 4.4 | 0.029 | 0.0006 | bonne (WER 0.12), rapide |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
| 124 | — | 0–0 | ? | 5.05 | 0.020 | 0.0002 | très bonne (WER 0.06), faible |  | Guten Tag. Ich bin der Rechter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 125 | 204 | 188–237 | F | 4.9 | 0.032 | 0.0009 | bonne (WER 0.12) |  | Guten Tag, ich bin der Wächter der Station. Leiden Sie bei mir, der Garn ist gefährlich. |
| 126 | 126 | 110–139 | H | 5.43 | 0.034 | 0.0002 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 127 | 193 | 175–206 | F | 4.67 | 0.024 | 0.0003 | bonne (WER 0.12), rapide |  | Guten Tats. Ich bin der Wächter der Station, bleiben Sie bei mir. Der Dan ist gefährlich. |
| 128 | 115 | 105–132 | H | 5.49 | 0.041 | 0.0004 | très bonne (WER 0.00) | inconnu (homme) | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 129 | 155 | 142–178 | H/F ? | 6.62 | 0.022 | 0.0002 | bonne (WER 0.19) |  | Guten Tats. Ich bin der Wächter, der Station. Leiden Sie bei mir. Der Gann ist gefährlich. |
| 130 | 240 | 206–269 | F | 5.12 | 0.043 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Darm ist gefährlich. |
| 131 | 195 | 174–216 | F | 4.68 | 0.026 | 0.0002 | très bonne (WER 0.06), rapide |  | Guten Tag. Ich bin der Lechter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 132 | 148 | 124–184 | H | 5.65 | 0.029 | 0.0008 | bonne (WER 0.19) |  | Guten Tats. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gann ist gefährlich. |
| 133 | 168 | 152–197 | H/F ? | 5.84 | 0.026 | 0.0007 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 134 | 123 | 114–136 | H | 3.85 | 0.018 | 0.0001 | mauvaise (WER 0.44), rapide, faible, souffle, monocorde |  | Guten Tag. Ich bin der Wächter der Station. Einen Siebenjahr begannst gefährlich. |
| 135 | 108 | 99–116 | H | 4.86 | 0.043 | 0.0003 | très bonne (WER 0.06), monocorde |  | guten Tat. Ich bin der Wächter der Station, bleiben Sie bei mir, der Gang ist gefährlich. |
| 136 | 197 | 182–237 | F | 4.52 | 0.009 | 0.0011 | bonne (WER 0.12), rapide, faible, souffle |  | Guten Tag, ich bin der Wächter der Station, beiden Sie bei mir, der Garn ist gefährlich. |
| 137 | 135 | 114–146 | H | 4.9 | 0.063 | 0.0291 | très bonne (WER 0.00), **bruit de fond** |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 138 | 176 | 160–193 | F | 6.33 | 0.045 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gärm ist gefährlich. |
| 139 | 153 | 131–194 | H/F ? | 6.69 | 0.026 | 0.0003 | très bonne (WER 0.06) |  | Guten Tags! Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 140 | 172 | 151–190 | H/F ? | 5.94 | 0.045 | 0.0017 | bonne (WER 0.12) |  | Guten Tat. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gern ist gefährlich. |
| 141 | 118 | 106–134 | H | 5.09 | 0.038 | 0.0002 | très bonne (WER 0.06) |  | Guten Tats. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 142 | 120 | 105–136 | H | 6.29 | 0.050 | 0.0116 | bonne (WER 0.19), **bruit de fond** |  | Guten Tags. Ich bin der rechtere Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 143 | 182 | 167–209 | F | 5.56 | 0.025 | 0.0000 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 144 | 212 | 190–245 | F | 5.97 | 0.030 | 0.0024 | très bonne (WER 0.06) |  | Guten Tags, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 145 | 170 | 159–210 | H/F ? | 5.18 | 0.036 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 146 | 120 | 107–140 | H | 5.09 | 0.032 | 0.0006 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Lechter der Station. Bleiben Sie bei mir, der Gan ist gefährlich. |
| 147 | 94 | 85–111 | H | 4.96 | 0.035 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir, der Gang ist gefährlich. |
| 148 | 114 | 101–132 | H | 5.46 | 0.036 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 149 | 125 | 102–153 | H | 5.27 | 0.027 | 0.0014 | bonne (WER 0.12) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 150 | 85 | 78–91 | H | 4.7 | 0.037 | 0.0005 | bonne (WER 0.19), monocorde |  | Uden Taz. Ich bin der Wächter der Station. Leinen Sie bei mir. Der Gang ist gefährlich. |
| 151 | 232 | 206–266 | F | 6.28 | 0.030 | 0.0002 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 152 | 101 | 87–113 | H | 4.67 | 0.036 | 0.0000 | très bonne (WER 0.06), rapide |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gan ist gefährlich. |
| 153 | 204 | 192–223 | F | 4.95 | 0.038 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kern ist gefährlich. |
| 154 | 181 | 161–220 | F | 6.0 | 0.032 | 0.0002 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 155 | 182 | 168–199 | F | 4.74 | 0.024 | 0.0006 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Rechter der Station. Bleinen Sie bei mir. Der Gang ist gefährlich. |
| 156 | 89 | 82–106 | H | 5.71 | 0.043 | 0.0001 | bonne (WER 0.12), monocorde |  | guten Tat. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Garn ist gefährlich. |
| 157 | 135 | 116–149 | H | 5.56 | 0.038 | 0.0005 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 158 | 129 | 111–142 | H | 4.9 | 0.043 | 0.0388 | bonne (WER 0.12), **bruit de fond** |  | Guten Tag. Ich bin der Bechter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 159 | 129 | 114–150 | H | 4.82 | 0.031 | 0.0002 | bonne (WER 0.12) |  | Guten Tats. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 160 | 212 | 189–247 | F | 4.61 | 0.030 | 0.0015 | bonne (WER 0.19), rapide |  | "Huten Tat, ich bin der Wächter der Station. Bleiben Sie bei mir, der gern ist gefährlich." |
| 161 | 181 | 157–202 | F | 5.2 | 0.048 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 162 | 184 | 163–210 | F | 6.23 | 0.036 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kant ist gefährlich. |
| 163 | 225 | 199–248 | F | 5.47 | 0.037 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kand ist gefährlich. |
| 164 | 232 | 216–274 | F | 5.22 | 0.034 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station, weiden Sie bei mir. Der Gang ist gefährlich. |
| 165 | 137 | 126–146 | H | 5.06 | 0.040 | 0.0036 | très bonne (WER 0.06), monocorde |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 166 | 202 | 180–251 | F | 6.41 | 0.048 | 0.0003 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter, der Station. Leiben Sie bei mir. Der Garn ist gefährlich. |
| 167 | 117 | 105–135 | H | 5.76 | 0.050 | 0.0008 | bonne (WER 0.12) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 168 | 104 | 90–127 | H | 6.12 | 0.036 | 0.0002 | bonne (WER 0.12) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 169 | 118 | 104–140 | H | 4.38 | 0.034 | 0.0014 | bonne (WER 0.19), rapide |  | Hudent hat. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 170 | 107 | 97–124 | H | 5.04 | 0.037 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir, der Gang ist gefährlich. |
| 171 | 119 | 105–144 | H | 5.32 | 0.043 | 0.0001 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 172 | 140 | 126–156 | H | 5.93 | 0.044 | 0.0003 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter, der Station, bleiben Sie bei mir. Der Gang ist gefährlich. |
| 173 | 185 | 163–208 | F | 5.62 | 0.030 | 0.0004 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gann ist gefährlich. |
| 174 | 218 | 198–246 | F | 5.0 | 0.027 | 0.0006 | bonne (WER 0.12) |  | Guten Tags, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 175 | 113 | 104–142 | H | 4.37 | 0.028 | 0.0001 | bonne (WER 0.12), rapide |  | Guten Tag. Ich bin der Lechter der Station. Bleiben Sie bei mir, der Gan ist gefährlich. |
| 176 | 120 | 103–132 | H | 4.62 | 0.024 | 0.0001 | très bonne (WER 0.06), rapide |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 177 | 193 | 161–223 | F | 6.21 | 0.029 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gamm ist gefährlich. |
| 178 | 135 | 119–154 | H | 6.27 | 0.036 | 0.0006 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 179 | 206 | 180–248 | F | 6.15 | 0.026 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter. Der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 180 | 168 | 150–200 | H/F ? | 6.59 | 0.037 | 0.0009 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kahnwist gefährlich. |
| 181 | 200 | 185–227 | F | 5.56 | 0.023 | 0.0023 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 182 | 127 | 114–154 | H | 5.28 | 0.039 | 0.0001 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 183 | 206 | 181–227 | F | 5.41 | 0.048 | 0.0031 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gern ist gefährlich. |
| 184 | 182 | 170–197 | F | 5.39 | 0.092 | 0.0753 | très bonne (WER 0.06), **bruit de fond** |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich. |
| 185 | 184 | 165–214 | F | 5.2 | 0.032 | 0.0002 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station, leiden Sie bei mir. Der dann ist gefährlich. |
| 186 | 112 | 101–130 | H | 4.99 | 0.027 | 0.0002 | bonne (WER 0.19) |  | Guten Tats. Ich bin der Bächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 187 | 188 | 168–220 | F | 4.96 | 0.032 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 188 | 199 | 176–235 | F | 5.62 | 0.029 | 0.0006 | bonne (WER 0.12) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 189 | 108 | 89–136 | H | 5.74 | 0.028 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Weiden Sie bei mir. Der Gang ist gefährlich. |
| 190 | 116 | 104–157 | H | 5.99 | 0.034 | 0.0001 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 191 | 92 | 83–113 | H | 4.82 | 0.037 | 0.0003 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Dächter der Station. Leiden Sie bei mir, der Gang ist gefährlich. |
| 192 | 213 | 182–256 | F | 5.7 | 0.028 | 0.0001 | bonne (WER 0.12) |  | Guten Tats. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der dann ist gefährlich. |
| 193 | 179 | 157–203 | F | 5.42 | 0.034 | 0.0007 | moyenne (WER 0.25) |  | Guten Tags. Ich bin der wächterte Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 194 | 90 | 81–113 | H | 5.26 | 0.038 | 0.0000 | très bonne (WER 0.00) | Sand, Cortex | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 195 | 137 | 113–154 | H | 5.18 | 0.022 | 0.0002 | bonne (WER 0.19) |  | Guten Tats. Ich bin der Rechter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 196 | 190 | 172–221 | F | 4.9 | 0.035 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station, bleiben Sie bei mir. Der dann ist gefährlich. |
| 197 | 193 | 175–210 | F | 4.74 | 0.030 | 0.0008 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Weinen Sie bei mir. Der Gang ist gefährlich. |
| 198 | 214 | 187–240 | F | 5.04 | 0.033 | 0.0002 | moyenne (WER 0.25) |  | Guten Tag. Ich bin der Wächter des Stationen. Reiten Sie bei mir. Der Garn ist gefährlich. |
| 199 | 119 | 107–144 | H | 5.11 | 0.034 | 0.0002 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 200 | 195 | 166–214 | F | 5.79 | 0.027 | 0.0003 | bonne (WER 0.12) |  | Guten Tat. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 201 | 195 | 179–212 | F | 5.27 | 0.033 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station, bleiben Sie bei mir. Der Garn ist gefährlich. |
| 202 | 170 | 151–199 | H/F ? | 5.77 | 0.029 | 0.0017 | bonne (WER 0.12) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Ganist gefährlich. |
| 203 | 111 | 94–131 | H | 5.34 | 0.029 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gamp ist gefährlich. |
| 204 | 181 | 170–210 | F | 4.95 | 0.026 | 0.0001 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der dann ist gefährlich. |
| 205 | 187 | 170–214 | F | 5.48 | 0.031 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 206 | 112 | 98–122 | H | 4.83 | 0.036 | 0.0001 | bonne (WER 0.12), monocorde |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir, der dann ist gefährlich. |
| 207 | 128 | 116–145 | H | 4.34 | 0.035 | 0.0020 | bonne (WER 0.12), rapide |  | Guten Tag, ich bin der Wächter der Station, leiden Sie bei mir, der Garn ist gefährlich. |
| 208 | 142 | 126–161 | H | 4.74 | 0.030 | 0.0002 | bonne (WER 0.12) |  | Guten Tag, ich bin der Wächter der Station, leiden Sie bei mir, der Garn ist gefährlich. |
| 209 | 115 | 103–127 | H | 4.48 | 0.042 | 0.0004 | très bonne (WER 0.00), rapide, monocorde |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 210 | 190 | 174–208 | F | 4.98 | 0.023 | 0.0006 | très bonne (WER 0.06) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 211 | 193 | 178–221 | F | 5.43 | 0.021 | 0.0001 | bonne (WER 0.12), faible |  | Guten Tag. Ich bin der Wächter der Station, leihen Sie bei mir. Der Garn ist gefährlich. |
| 212 | 118 | 100–151 | H | 5.9 | 0.036 | 0.0002 | très bonne (WER 0.06) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 213 | 109 | 95–121 | H | 5.06 | 0.040 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 214 | 184 | 164–212 | F | 5.39 | 0.027 | 0.0004 | bonne (WER 0.19) |  | Guten Tags. Ich bin der Bächter der Station. Bleiben Sie bei mir. Der Garn ist gefährlich. |
| 215 | 117 | 108–154 | H | 5.02 | 0.037 | 0.0004 | bonne (WER 0.19) |  | Guten Tags, ich bin der Rechter der Station, bleiben Sie bei mir. Der Gan ist gefährlich. |
| 216 | 163 | 145–190 | H/F ? | 4.7 | 0.027 | 0.0004 | bonne (WER 0.12) |  | Guten Tag, ich bin der Wächter der Station, leiden Sie bei mir. Der dann ist gefährlich. |
| 217 | 178 | 157–202 | F | 5.53 | 0.027 | 0.0000 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kahn ist gefährlich. |
| 218 | 190 | 162–225 | F | 5.54 | 0.028 | 0.0002 | bonne (WER 0.12) |  | Guten Tats. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 219 | 184 | 166–216 | F | 6.16 | 0.026 | 0.0001 | bonne (WER 0.12) |  | Guten Tags. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 220 | 147 | 128–160 | H | 4.31 | 0.032 | 0.0002 | bonne (WER 0.12), rapide |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gan ist gefährlich. |
| 221 | 113 | 100–144 | H | 5.36 | 0.031 | 0.0003 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 222 | 121 | 104–147 | H | 5.68 | 0.037 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 223 | 181 | 163–213 | F | 6.1 | 0.029 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gann ist gefährlich. |
| 224 | 165 | 146–200 | H/F ? | 5.72 | 0.029 | 0.0001 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 225 | 193 | 166–212 | F | 4.83 | 0.025 | 0.0003 | moyenne (WER 0.25) |  | "Uten tat´s, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gan ist gefährlich." |
| 226 | 108 | 94–134 | H | 5.42 | 0.034 | 0.0001 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 227 | 125 | 114–144 | H | 4.49 | 0.038 | 0.0032 | très bonne (WER 0.00), rapide |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 228 | 179 | 154–197 | F | 4.68 | 0.029 | 0.0001 | très bonne (WER 0.00), rapide |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir, der Gang ist gefährlich. |
| 229 | 124 | 111–142 | H | 4.89 | 0.035 | 0.0002 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Rechter der Station. Leiden Sie bei mir. Der Gang ist gefährlich. |
| 230 | 194 | 161–214 | F | 5.7 | 0.029 | 0.0002 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Kahn ist gefährlich. |
| 231 | 133 | 104–156 | H | 4.92 | 0.032 | 0.0001 | très bonne (WER 0.00) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 232 | 136 | 116–155 | H | 4.75 | 0.032 | 0.0003 | très bonne (WER 0.00) |  | Guten Tag, ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gang ist gefährlich. |
| 233 | 152 | 118–180 | H/F ? | 5.89 | 0.028 | 0.0001 | très bonne (WER 0.06) |  | Guten Tag. Ich bin der Wächter der Station. Bleiben Sie bei mir. Der Gamm ist gefährlich. |
| 234 | 152 | 138–184 | H/F ? | 5.14 | 0.033 | 0.0003 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
| 235 | 159 | 133–176 | H/F ? | 4.75 | 0.033 | 0.0006 | bonne (WER 0.12) |  | Guten Tag. Ich bin der Wächter der Station. Leiden Sie bei mir. Der Garn ist gefährlich. |
