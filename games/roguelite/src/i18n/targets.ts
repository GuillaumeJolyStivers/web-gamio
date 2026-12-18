// Modules dont les objets exportés sont traduits sur place au démarrage (voir core/i18n.ts).
import { localizeDeep } from '../core/i18n';

const MODULES = import.meta.glob(['../data/*.ts', '../game/**/*.ts', '../world/*.ts', '../ui/*.ts', '../core/tts/cast.ts'], { eager: true });

export function localizeTargets() {
  for (const ns of Object.values(MODULES)) {
    for (const v of Object.values(ns as Record<string, unknown>)) {
      if (v && typeof v === 'object' && !isEnum(v)) localizeDeep(v);
    }
  }
}

/** Énumération TypeScript (table inverse nombre → nom) : jamais du texte affiché. */
function isEnum(o: object) {
  const r = o as Record<string, unknown>;
  const ks = Object.keys(r);
  return ks.length > 0 && ks.every(k => (typeof r[k] === 'number' && r[r[k] as number] === k) || (typeof r[k] === 'string' && r[r[k] as string] === Number(k)));
}
