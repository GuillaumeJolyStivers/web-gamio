# Composants tiers

| Composant | Usage | Licence |
|---|---|---|
| three.js | rendu 3D | MIT |
| meSpeak / eSpeak (`mespeak`) | voix de base du doublage (`src/core/tts/espeak.worker.ts`) | GPL-3.0 ou ultérieure |
| phonemizer (eSpeak-ng en WebAssembly) | transcription phonétique de l'anglais (Kokoro) | Apache-2.0 (paquet) ; GPL-3.0 (eSpeak-ng) |
| piper_phonemize (`@diffusionstudio/piper-wasm` 1.0.0, chargé depuis jsDelivr ; colle ES reprise de `@mintplex-labs/piper-tts-web`, `src/core/tts/vendor/`) | transcription phonétique des voix HD, toutes langues | MIT (piper-phonemize, piper-tts-web) ; GPL-3.0 (eSpeak-ng) |
| kokoro-js, @huggingface/transformers | voix HD Kokoro (téléchargées à la demande) | Apache-2.0 |
| Kokoro-82M (modèle) | voix HD | Apache-2.0 |
| onnxruntime-web | inférence des voix HD (chargé depuis jsDelivr) | MIT |
| Piper (modèles rhasspy/piper-voices) | voix HD Piper (téléchargées à la demande) | MIT (moteur) ; chaque voix a sa propre licence, voir sa fiche (MODEL_CARD) |
| fr_FR-upmc-medium (voix Piper française) | données UPMC Jessica et Pierre (MaryTTS, github.com/marytts/upmc-jessica-data, upmc-pierre-data) | CC BY-SA 4.0 (données d'entraînement) |

eSpeak étant sous GPL, le code de ce jeu (dossier `games/roguelite/`) qui l'embarque est distribué sous une
licence compatible GPL-3.0 ou ultérieure.
