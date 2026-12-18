import { tr } from '../core/i18n';

// Nom lisible d'une touche, selon la disposition du clavier quand le navigateur la fournit
const layout = new Map<string, string>();
const nav = navigator as Navigator & { keyboard?: { getLayoutMap(): Promise<Map<string, string>> } };
nav.keyboard?.getLayoutMap().then(m => m.forEach((v, k) => layout.set(k, v.toUpperCase()))).catch(() => undefined);

export function keyName(code: string) {
  const special: Record<string, string> = {
    Space: tr('Espace'), ShiftLeft: tr('Maj G'), ShiftRight: tr('Maj D'), ControlLeft: tr('Ctrl G'), ControlRight: tr('Ctrl D'),
    AltLeft: 'Alt', Tab: 'Tab', Enter: tr('Entrée'), Backspace: tr('Retour'), CapsLock: tr('Verr. Maj'),
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  };
  if (special[code]) return special[code];
  if (layout.has(code)) return layout.get(code)!;
  const num = /^Numpad(.+)$/.exec(code);
  if (num) return tr('Pavé {n}', { n: num[1] });
  return code.replace(/^Key/, '').replace(/^Digit/, '');
}

