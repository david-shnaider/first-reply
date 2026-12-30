// The building in section: your apartment is the middle floor. The part that broke lights up,
// so it is clear at a glance whose territory the repair is in.

const ZONES = {
  roof: [44, 34, 430, 78, 'Roof'],
  above: [66, 126, 294, 136, 'Apartment above'],
  living: [66, 276, 128, 136, 'Your apartment'],
  kitchen: [198, 276, 80, 136, 'Your kitchen'],
  bath: [282, 276, 78, 136, 'Your bathroom and pipes'],
  home: [66, 276, 294, 136, 'Your apartment'],
  door: [344, 326, 40, 86, 'Your front door'],
  wall: [18, 276, 50, 136, 'Outside wall and balcony'],
  below: [66, 426, 294, 136, 'Apartment below'],
  shared: [372, 126, 82, 436, 'Shared part of the building'],
};

const PLACE = {
  gas: 'kitchen', oven: 'kitchen', cooktop: 'kitchen', fridge: 'kitchen', washer: 'kitchen', dishwasher: 'kitchen',
  flood: 'bath', leak: 'bath', tap: 'bath', toilet: 'bath', toilet_block: 'bath', drain: 'bath', boiler: 'bath', boiler_leak: 'bath', no_water: 'bath', dirty_water: 'bath', smell: 'bath', fan: 'bath', bill: 'bath',
  scald: 'bath', ceiling: 'above', noise: 'above', below: 'below', rain: 'wall', falling: 'wall', key: 'door', lock: 'door', intercom: 'shared', common: 'shared',
  ac: 'living', light: 'living', shutter: 'living', window: 'living', mold: 'living', wall: 'living', fixture: 'living', mamad: 'living', heating: 'living', detector: 'living', bulb: 'living', upkeep: 'living', net_socket: 'living', internet: 'living',
};

/** Where to point: the words of the message win over the usual place. */
export function place(plan, text) {
  if (plan.payer === 'committee') return 'shared';
  const where = PLACE[plan.issue.id] || 'home';
  if (['above', 'below', 'wall', 'door', 'shared'].includes(where)) return where;
  if (/kitchen|מטבח/i.test(text)) return 'kitchen';
  if (/bathroom|shower|toilet|אמבטיה|מקלחת|שירותים/i.test(text)) return 'bath';
  if (/bedroom|living room|salon|סלון|חדר שינה/i.test(text)) return 'living';
  return where;
}
export const placeName = (zone) => ZONES[zone][4];

const r = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;

function floor(y, mine, i) {
  const wall = mine ? `url(#warm${i})` : `url(#cool${i})`;
  const dim = mine ? '' : ' opacity=".62"';
  let s = r(66, y, 294, 136, wall, 3);
  if (mine) {
    // living room
    s += r(82, y + 34, 50, 46, '#bfd8d6', 3) + r(82, y + 34, 50, 14, '#8a9f93', 3) + `<path d="M107 ${y + 34}v46M82 ${y + 60}h50" stroke="#fff" stroke-width="2.5"/>`
      + r(142, y + 18, 42, 13, '#fffdf8', 4) + r(146, y + 26, 34, 2, '#b9c2ba', 1)
      + r(80, y + 100, 74, 24, '#c8604a', 8) + r(84, y + 90, 66, 20, '#d97a62', 8) + r(84, y + 124, 5, 8, '#5b4636') + r(144, y + 124, 5, 8, '#5b4636')
      + `<path d="M172 ${y + 132}V${y + 84}" stroke="#5b4636" stroke-width="3"/><path d="M160 ${y + 86}h24l-6-18h-12z" fill="#ffe2a3"/><circle cx="172" cy="${y + 90}" r="26" fill="url(#lamp${i})"/>`
      // kitchen
      + r(194, y, 4, 136, '#fffaf0') + r(204, y + 88, 46, 44, '#2f5d4f', 3) + r(202, y + 83, 50, 6, '#f3ead8', 2) + r(222, y + 98, 22, 24, '#17332b', 3) + r(226, y + 103, 14, 12, '#e9a45c', 2)
      + r(256, y + 52, 20, 80, '#eef1ec', 4) + r(256, y + 78, 20, 2, '#b9c2ba') + r(204, y + 22, 40, 26, '#3c7060', 3) + `<path d="M214 ${y + 82}c0-14 14-14 14-4" stroke="#8a968f" stroke-width="3" fill="none"/>`
      // bathroom
      + r(278, y, 4, 136, '#fffaf0') + r(286, y + 14, 44, 20, '#fdfdfb', 10) + r(286, y + 27, 44, 3, '#d5dcd6') + r(338, y + 14, 3, 60, '#8a968f') + `<path d="M330 ${y + 22}h10" stroke="#8a968f" stroke-width="3"/><path d="M328 ${y + 76}h22l-4 8h-14z" fill="#8a968f"/>`
      + r(288, y + 92, 14, 24, '#fdfdfb', 4) + `<path d="M298 ${y + 108}h20c0 12-6 16-12 16h-8z" fill="#fdfdfb"/>` + r(302, y + 122, 10, 10, '#e4e7e0', 2) + r(326, y + 126, 30, 6, '#cfdcd6', 3);
  } else {
    s += `<g${dim}>` + r(84, y + 34, 50, 46, '#c9d8d3', 3) + `<path d="M109 ${y + 34}v46M84 ${y + 57}h50" stroke="#fff" stroke-width="2.5"/>` + r(160, y + 96, 80, 34, '#93a79b', 8) + r(262, y + 48, 26, 84, '#b9c6bb', 3) + r(306, y + 34, 38, 46, '#c9d8d3', 3) + '</g>';
  }
  // inner shadow under the slab, slab, front door, balcony
  s += r(66, y, 294, 18, `url(#shade${i})`) + r(356, y + 58, 10, 74, mine ? '#c8604a' : '#a08c74', 2);
  s += r(18, y + 128, 50, 8, '#cdbd9f', 2) + r(18, y + 92, 50, 4, '#6d7f74', 2) + [22, 32, 42, 52, 62].map((x) => r(x, y + 94, 2.5, 36, '#6d7f74')).join('');
  return s;
}

const plant = (x, y) => `<path d="M${x} ${y - 10}c-9-4-9-14-6-18 5 3 7 9 6 18zM${x} ${y - 10}c9-4 10-13 8-17-6 2-9 8-8 17z" fill="#3c7060"/><path d="M${x - 6} ${y - 11}h12l-2 11h-8z" fill="#c8604a"/>`;

/** `i` keeps gradient ids unique when the drawing is on the page twice. */
export function building(i) {
  const g = (id, a, b) => `<linearGradient id="${id}${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const stairs = [126, 276, 426].map((y) => r(372, y, 82, 136, `url(#stair${i})`, 3) + `<path d="M380 ${y + 132}h12v-14h12v-14h12v-14h12v-14h12v-14h10" fill="none" stroke="#8d9c8f" stroke-width="5"/><path d="M384 ${y + 104}l58-68" stroke="#6d7f74" stroke-width="3"/>` + r(372, y, 82, 16, `url(#shade${i})`)).join('');
  const tank = (x) => `<path d="M${x} 104l20-42h44l-20 42z" fill="#1d4a55"/><path d="M${x + 14} 104l20-42M${x + 28} 104l20-42M${x + 10} 84h44" stroke="#5b8a92" stroke-width="1.5"/>` + r(x + 14, 42, 66, 22, `url(#tank${i})`, 11) + r(x + 70, 62, 3, 42, '#8a968f');
  return `<svg viewBox="0 0 560 620" role="img" aria-label="A building in section. Your apartment is the middle floor.">
<defs>${g('front', '#f3e8d3', '#dccbab')}${g('side', '#c3b08d', '#a8946f')}${g('warm', '#fff0cf', '#f7d9a4')}${g('cool', '#d9ded2', '#c5cdc0')}${g('stair', '#e6e4d6', '#d2d3c3')}${g('tank', '#ffffff', '#cfd6d0')}
<linearGradient id="shade${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a22" stop-opacity=".34"/><stop offset="1" stop-color="#4a3a22" stop-opacity="0"/></linearGradient>
<radialGradient id="lamp${i}"><stop offset="0" stop-color="#fff3c9" stop-opacity=".95"/><stop offset="1" stop-color="#fff3c9" stop-opacity="0"/></radialGradient>
<radialGradient id="ground${i}"><stop offset="0" stop-color="#14382f" stop-opacity=".34"/><stop offset="1" stop-color="#14382f" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="290" cy="590" rx="270" ry="26" fill="url(#ground${i})"/>
<path d="M470 112l44-26v478l-44 24z" fill="url(#side${i})"/><path d="M50 112l44-26h420l-44 26z" fill="#fbf4e4"/>
${tank(120)}${tank(270)}
<path d="M526 596c-26-44-24-164 0-224 24 60 26 180 0 224z" fill="#3c7060"/><path d="M526 596c-4-44-4-164 0-224 24 60 26 180 0 224z" fill="#2a5648"/>
<path d="M50 112h420v476H50z" fill="url(#front${i})"/>
${floor(126, false, i)}${floor(276, true, i)}${floor(426, false, i)}${stairs}
${plant(28, 404)}${plant(48, 254)}
<path d="M396 562v-54a18 18 0 0 1 36 0v54z" fill="#2f5d4f"/><circle cx="424" cy="536" r="2.5" fill="#f3e8d3"/>
<path class="dim" fill="#f3ead9" fill-rule="evenodd"/>
${Object.entries(ZONES).map(([k, [x, y, w, h]]) => `<rect class="zone" data-zone="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`).join('')}
</svg>`;
}

export function light(root, zone) {
  root.querySelectorAll('.zone').forEach((z) => z.classList.toggle('on', z.dataset.zone === zone));
  const [x, y, w, h] = ZONES[zone];
  root.querySelector('.dim').setAttribute('d', `M0 30h560v570H0z M${x} ${y}h${w}v${h}h${-w}z`);
  root.style.setProperty('--zx', `${((x + w / 2) / 560) * 100}%`);
  root.style.setProperty('--zy', `${((y + h + 7) / 620) * 100}%`);
  root.style.setProperty('--mid', `${-(y + h / 2)}px`);
}
