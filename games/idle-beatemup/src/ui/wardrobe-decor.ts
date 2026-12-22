// Décor discret derrière l'aperçu : le vestiaire de la cuisine (carrelage, casiers,
// patère, banc), dessiné en SVG léger, sombre pour que Gaspard reste au premier plan.

const locker = (x: number, open = false) =>
  `<g transform="translate(${x} 70)"><rect width="78" height="290" rx="5" fill="#3f4a4c" stroke="#171210" stroke-width="3"/>` +
  (open
    ? '<rect x="7" y="7" width="64" height="276" fill="#1d1a19"/><path d="M14 40h50" stroke="#6b7679" stroke-width="3"/>' +
      '<path d="M24 42q14 6 28 0l4 90-12-5-8 10-9-9-7 6z" fill="#8c8270" stroke="#171210" stroke-width="2"/>' +
      '<path d="M71 7l26 14v250l-26 12z" fill="#4b585a" stroke="#171210" stroke-width="3"/>'
    : '<rect x="8" y="8" width="62" height="274" rx="3" fill="none" stroke="#56646a" stroke-width="2"/>' +
      '<path d="M22 30h34M22 40h34M22 50h34" stroke="#171210" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="56" y="140" width="7" height="24" rx="3" fill="#a9b0b6" stroke="#171210" stroke-width="2"/>') +
  '</g>';

export const BACKDROP =
  '<svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
  '<defs><pattern id="wdTile" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#46342a"/>' +
  '<rect x="1.5" y="1.5" width="37" height="37" rx="2" fill="#58412f"/></pattern>' +
  '<radialGradient id="wdLight" cx="50%" cy="42%" r="65%"><stop offset="0" stop-color="#ffc478" stop-opacity=".16"/><stop offset=".55" stop-color="#2a1d17" stop-opacity=".12"/><stop offset="1" stop-color="#0a0604" stop-opacity=".72"/></radialGradient></defs>' +
  '<rect x="-640" y="-480" width="1920" height="840" fill="url(#wdTile)"/>' +
  // Casiers de part et d'autre, patère au milieu gauche.
  locker(-60) + locker(22) + locker(104, true) + locker(476) + locker(558) + locker(640) +
  '<g stroke="#171210" stroke-width="3" stroke-linejoin="round"><rect x="218" y="96" width="190" height="14" rx="4" fill="#7a5130"/>' +
  '<path d="M242 108v12M300 108v12M376 108v12" stroke="#a9b0b6" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M226 120q16-8 32 0l12 92q-28 10-56 0z" fill="#7a2a1e"/><path d="M356 120q-22-4-22 16t20 14q-6 14 22 14t22-14q20 2 20-14t-22-16q-18-14-40 0z" fill="#b9b2a2"/></g>' +
  // Sol en damier et banc.
  '<path d="M-640 360h1920v200H-640z" fill="#2a1d17"/>' +
  '<path d="M80 360l-60 40h80l40-40zM240 360l-30 40h80l10-40zM400 360l10 40h80l-30-40zM560 360l50 40h80l-70-40zM20 400l-70 50h100l50-50zM210 400l-40 50h110l10-50zM410 400l20 50h110l-40-50z" fill="#4a3326"/>' +
  '<path d="M-640 360h1920" stroke="#171210" stroke-width="5"/>' +
  '<g fill="#6e4526" stroke="#171210" stroke-width="3"><path d="M430 340h170v16H430z"/><path d="M444 356h12v34h-12zM574 356h12v34h-12z"/></g>' +
  '<rect x="-640" y="-480" width="1920" height="1440" fill="url(#wdLight)"/></svg>';
