'use strict';
/* Icons from Lucide 0.462.0, https://lucide.dev
   ISC License
   
   Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
   
   Permission to use, copy, modify, and/or distribute this software for any
   purpose with or without fee is hereby granted, provided that the above
   copyright notice and this permission notice appear in all copies.
   
   THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
   WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
   MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
   ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
   WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
   ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
   OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE. */
const ICONS = {
  'play': '<polygon points="6 3 20 12 6 21 6 3"/>',
  'square': '<rect width="18" height="18" x="3" y="3" rx="2"/>',
  'pause': '<rect x="14" y="4" width="4" height="16" rx="1"/> <rect x="6" y="4" width="4" height="16" rx="1"/>',
  'skip-back': '<polygon points="19 20 9 12 19 4 19 20"/> <line x1="5" x2="5" y1="19" y2="5"/>',
  'skip-forward': '<polygon points="5 4 15 12 5 20 5 4"/> <line x1="19" x2="19" y1="5" y2="19"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'plus': '<path d="M5 12h14"/> <path d="M12 5v14"/>',
  'copy': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/> <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  'trash-2': '<path d="M3 6h18"/> <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/> <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/> <line x1="10" x2="10" y1="11" y2="17"/> <line x1="14" x2="14" y1="11" y2="17"/>',
  'repeat': '<path d="m17 2 4 4-4 4"/> <path d="M3 11v-1a4 4 0 0 1 4-4h14"/> <path d="m7 22-4-4 4-4"/> <path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  'layers': '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/> <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/> <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  'undo-2': '<path d="M9 14 4 9l5-5"/> <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  'redo-2': '<path d="m15 14 5-5-5-5"/> <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>',
  'mouse-pointer-2': '<path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z"/>',
  'waypoints': '<circle cx="12" cy="4.5" r="2.5"/> <path d="m10.2 6.3-3.9 3.9"/> <circle cx="4.5" cy="12" r="2.5"/> <path d="M7 12h10"/> <circle cx="19.5" cy="12" r="2.5"/> <path d="m13.8 17.7 3.9-3.9"/> <circle cx="12" cy="19.5" r="2.5"/>',
  'video': '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/> <rect x="2" y="6" width="14" height="12" rx="2"/>',
  'hand': '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/> <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/> <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/> <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  'flip-horizontal-2': '<path d="m3 7 5 5-5 5V7"/> <path d="m21 7-5 5 5 5V7"/> <path d="M12 20v2"/> <path d="M12 14v2"/> <path d="M12 8v2"/> <path d="M12 2v2"/>',
  'volume-2': '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/> <path d="M16 9a5 5 0 0 1 0 6"/> <path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  'music': '<path d="M9 18V5l12-2v13"/> <circle cx="6" cy="18" r="3"/> <circle cx="18" cy="16" r="3"/>',
  'x': '<path d="M18 6 6 18"/> <path d="m6 6 12 12"/>',
  'menu': '<line x1="4" x2="20" y1="12" y2="12"/> <line x1="4" x2="20" y1="6" y2="6"/> <line x1="4" x2="20" y1="18" y2="18"/>',
  'library': '<path d="m16 6 4 14"/> <path d="M12 6v14"/> <path d="M8 8v12"/> <path d="M4 4v16"/>',
  'settings-2': '<path d="M20 7h-9"/> <path d="M14 17H5"/> <circle cx="17" cy="17" r="3"/> <circle cx="7" cy="7" r="3"/>',
  'link': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/> <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  'unlink': '<path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/> <path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/> <line x1="8" x2="8" y1="2" y2="5"/> <line x1="2" x2="5" y1="8" y2="8"/> <line x1="16" x2="16" y1="19" y2="22"/> <line x1="19" x2="22" y1="16" y2="16"/>',
  'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/> <circle cx="9" cy="9" r="2"/> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  'type': '<polyline points="4 7 4 4 20 4 20 7"/> <line x1="9" x2="15" y1="20" y2="20"/> <line x1="12" x2="12" y1="4" y2="20"/>',
  'message-circle': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/> <polyline points="7 10 12 15 17 10"/> <line x1="12" x2="12" y1="15" y2="3"/>',
  'pin': '<path d="M12 17v5"/> <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  'arrow-up': '<path d="m5 12 7-7 7 7"/> <path d="M12 19V5"/>',
  'arrow-down': '<path d="M12 5v14"/> <path d="m19 12-7 7-7-7"/>',
  'star': '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/> <polyline points="17 8 12 3 7 8"/> <line x1="12" x2="12" y1="3" y2="15"/>',
  'monitor-down': '<path d="M12 13V7"/> <path d="m15 10-3 3-3-3"/> <rect width="20" height="14" x="2" y="3" rx="2"/> <path d="M12 17v4"/> <path d="M8 21h8"/>',
};
const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* The big solid icons, drawn for this app on the same 24 grid. */
const MAN = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="0" cy="-8.2" r="2.4" fill="currentColor" stroke="none"/><path d="M0-4.2V2M0-3.4-3.4 1.2M0-3.4 3.4 1.2M0 2l-2.6 7.4M0 2l2.6 7.4"/></g>`;
const FILMSTRIP = '<path fill="none" stroke="currentColor" stroke-width="1.8" d="M2 5.4h20v11.2H2z"/><path d="M2.8 7h2v1.8h-2zM2.8 10.1h2v1.8h-2zM2.8 13.2h2V15h-2zM19.2 7h2v1.8h-2zM19.2 10.1h2v1.8h-2zM19.2 13.2h2V15h-2z"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="m8 14.8 2.4-2.5 2.6.4.6 2.3M10.4 12.3l1.3-2.7 2.8.9M11.7 9.6 9.4 9.5"/><circle cx="13" cy="7.9" r="1.1"/>';
const ART = {
  man: MAN(12, 12, 1), men: MAN(12, 7.4, .62) + MAN(4.2, 14.4, .56) + MAN(19.8, 14.4, .56) + '<path d="M12 23.6 9.7 21h1.5v-1.6h1.6V21h1.5zM8.8 18.2v1.6L6.9 19zM15.2 18.2v1.6l1.9-.8z"/>',
  cam: '<g fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 5h20v14H2zM2 5l20 14M22 5 2 19"/></g><path d="M9.4 9.2h5.2v5.6H9.4z" fill="var(--b1)" stroke="currentColor" stroke-width="1.6"/>',
  addf: FILMSTRIP + '<path d="M17.6 14.6h2.8v2.8h2.8v2.8h-2.8V23h-2.8v-2.8h-2.8v-2.8h2.8z" stroke="var(--b1)" stroke-width="1" paint-order="stroke"/>', delf: FILMSTRIP + '<path style="color:var(--no)" fill="none" stroke="var(--b1)" stroke-width="5" stroke-linecap="round" d="m16.4 16.2 5.2 5.2m0-5.2-5.2 5.2"/><path fill="none" stroke="var(--no)" stroke-width="3" stroke-linecap="round" d="m16.4 16.2 5.2 5.2m0-5.2-5.2 5.2"/>',
  copy: '<path d="M8.4 2.4h6.8l5 5v9.8H8.4z"/><path d="M3.6 6.6h3v12.4h9.2v2.6H3.6z"/>', paste: '<path d="M4 4.2h3.4V2.6h6v1.6h3.4v4H9.4v11.2H4z"/><path d="M11.2 10h5.6l3.6 3.6v8h-9.2z"/>',
  play: '<path d="M6 3.6 20 12 6 20.4z"/>', stop: '<path d="M4.6 4.6h14.8v14.8H4.6z"/>', view: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M2.5 6h19M2.5 12h19M2.5 18h19"/><circle cx="8" cy="6" r="2.7"/><circle cx="16" cy="12" r="2.7"/><circle cx="6.4" cy="18" r="2.7"/>',
  x: '<path fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="square" d="m6 6 12 12M18 6 6 18"/>', tick: '<path fill="none" stroke="currentColor" stroke-width="4.6" d="m3.6 12.8 5.8 5.8L20.6 6"/>', ear: '<path d="M2.6 8.8h4.6L13 3.6v16.8l-5.8-5.2H2.6z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 8.6c1.8 1.9 1.8 4.9 0 6.8M18.8 5.8c3.4 3.4 3.4 9 0 12.4"/>',
  up: '<path d="M12 2.6 20 11.6h-4.8v9H8.8v-9H4z"/>', down: '<path d="M12 21.4 4 12.4h4.8v-9h6.4v9H20z"/>', left: '<path d="M2.6 12 11.6 4v4.8h9v6.4h-9V20z"/>', right: '<path d="M21.4 12 12.4 20v-4.8h-9V8.8h9V4z"/>',
  fwd: '<path d="M12 1.4 16.2 6h-2.8v4h-2.8V6H7.8z"/><path d="m3 14.4 9-4.6 9 4.6-9 4.6z"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="m3.4 18.2 8.6 4.2 8.6-4.2"/>', bwd: '<path d="M12 22.6 7.8 18h2.8v-4h2.8v4h2.8z"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="m3.4 5.8 8.6-4.2 8.6 4.2"/><path d="m3 9.6 9-4.6 9 4.6-9 4.6z"/>',
  flipx: '<path d="M11 3h2v18h-2zM8.6 6.4v11.2L2.4 12zM15.4 6.4v11.2l6.2-5.6z"/>', flipy: '<path d="M3 11h18v2H3zM6.4 8.6h11.2L12 2.4zM6.4 15.4h11.2L12 21.6z"/>', zin: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.4" cy="10.4" r="6.8"/><path d="m15.6 15.6 5.4 5.4M7.4 10.4h6M10.4 7.4v6"/></g>', zout: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.4" cy="10.4" r="6.8"/><path d="m15.6 15.6 5.4 5.4M7.4 10.4h6"/></g>',
  size: '<path d="M3.4 13.4h7.2v7.2H3.4z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 12 20 4M13.6 4H20v6.4"/>', turn: '<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M18.9 9.2A7.6 7.6 0 1 1 13.6 4.6"/><path d="m11.6.6 6.4 3.8-5.6 5z"/>', wide: '<path d="M1.6 12 7 6.8v3.6h10V6.8l5.4 5.2-5.4 5.2v-3.6H7v3.6z"/>', fat: '<path d="M4 4h16v2.2H4zM4 9h16v3.4H4zM4 15.2h16v5.2H4z"/>', bend: '<path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M5 20C5 10 10 5 20 5"/>',
  link: '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M10 14a4.6 4.6 0 0 0 6.6.2l3-3a4.6 4.6 0 0 0-6.5-6.5l-1.4 1.4"/><path d="M14 10a4.6 4.6 0 0 0-6.6-.2l-3 3a4.6 4.6 0 0 0 6.5 6.5l1.4-1.4"/></g>', pin: '<path d="M8 2.6h8v2l-1.4 1v5l3.2 3.2v1.8h-4.9v6.2h-1.8v-6.2H6.200v-1.800l3.200-3.200v-5L8 4.600z"/>', gear: '<path d="M10 1.800h4l.6 3 2 .9 2.600-1.700 2.800 2.800-1.700 2.600.9 2 3 .6v4l-3 .6-.9 2 1.700 2.600-2.800 2.800-2.600-1.700-2 .9-.6 3h-4l-.6-3-2-.9-2.600 1.700L2 21.200l1.700-2.600-.9-2-3-.6v-4l3-.6.9-2L2 6.800 4.800 4l2.600 1.700 2-.9z" transform="translate(1.900 1.300) scale(.84)" fill-rule="evenodd"/><circle cx="12" cy="12.900" r="3.300" fill="var(--b2)"/>', lock: '<path d="M5 10.400h14V21H5z"/><path fill="none" stroke="currentColor" stroke-width="2.400" d="M8 10.400V7.600a4 4 0 0 1 8 0v2.800"/>', lines: '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M5 6h14M5 12h14M5 18h14"/>', book: '<path d="M3 4.400c3.400-.9 6.400-.5 8.200 1v14.200c-1.800-1.500-4.800-1.900-8.200-1zM21 4.400c-3.400-.9-6.400-.5-8.200 1v14.200c1.800-1.500 4.800-1.900 8.200-1z"/>',
};
const art = (n, s = 22, c = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"${c ? ` class="${c}"` : ''}>${ART[n]}</svg>`;
const SHAPEPIC = { none: '', flat: '<path d="M3 7h18v10H3z"/>', line: '<rect x="2" y="7" width="20" height="10" rx="5"/>', circ: '<circle cx="12" cy="12" r="8"/>', oval: '<ellipse cx="12" cy="12" rx="10" ry="6.500"/>', tri: '<path d="M12 4 21 20H3z"/>', trap: '<path d="M7.500 6h9L21 18H3z"/>', poly: '<path d="m12 3 8.600 6.200-3.300 10.100H6.700L3.400 9.200z"/>', fill: '<path d="M4 8 13 3l8 9-6 9-9-3z"/><g fill="var(--panel)" stroke="currentColor" stroke-width="1.400"><circle cx="4.500" cy="8" r="2"/><circle cx="13" cy="4" r="2"/><circle cx="20" cy="12" r="2"/><circle cx="15" cy="20" r="2"/><circle cx="6.500" cy="17.500" r="2"/></g>' };
