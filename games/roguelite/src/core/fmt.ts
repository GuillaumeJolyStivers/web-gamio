import { currentLang } from './i18n';

/** Pourcentage « 12 % » (espace en français, espagnol, allemand ; collé en anglais, italien, portugais). */
export function pctText(n: number | string): string {
  const l = currentLang();
  return l === 'en' || l === 'it' || l === 'pt' ? `${n}%` : `${n} %`;
}

/** Sépare les décimales selon la langue (virgule en es, de, it, pt ; le français et l'anglais gardent le point existant). */
export function decimal(s: string | number): string {
  const l = currentLang();
  const t = String(s);
  return l === 'es' || l === 'de' || l === 'it' || l === 'pt' ? t.replace('.', ',') : t;
}
