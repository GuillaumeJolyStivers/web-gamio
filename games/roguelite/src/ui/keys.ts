// Nom lisible d'une touche, selon la disposition du clavier quand le navigateur la fournit
const layout = new Map<string, string>();
const nav = navigator as Navigator & { keyboard?: { getLayoutMap(): Promise<Map<string, string>> } };
nav.keyboard?.getLayoutMap().then(m => m.forEach((v, k) => layout.set(k, v.toUpperCase()))).catch(() => undefined);

export function keyName(code: string) {
  const special: Record<string, string> = {
    Space: 'Espace', ShiftLeft: 'Maj G', ShiftRight: 'Maj D', ControlLeft: 'Ctrl G', ControlRight: 'Ctrl D',
    AltLeft: 'Alt', Tab: 'Tab', Enter: 'Entrée', Backspace: 'Retour', CapsLock: 'Verr. Maj',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  };
  if (special[code]) return special[code];
  if (layout.has(code)) return layout.get(code)!;
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Pavé ');
}

