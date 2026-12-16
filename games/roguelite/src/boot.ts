// Point d'entrée : charge la langue (src/core/i18n.ts), traduit les données sur place, puis lance le jeu.
import { initLang, localizeDom } from './core/i18n';

async function boot() {
  await initLang();
  const { localizeTargets } = await import('./i18n/targets');
  localizeTargets();
  localizeDom(document.body);
  await import('./main');
}
void boot();
