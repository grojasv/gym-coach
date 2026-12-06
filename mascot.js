/* El Titán: Gym Coach's luchador, drawn as inline SVG.
 * The app animates .titan-mouth while he speaks and .titan-eye when he blinks. */
(function (root) {
  'use strict';

  const C = {
    ink: '#25172a',
    gold: '#ffca37',
    goldHi: '#ffe17f',
    red: '#d93642',
    redDark: '#a82e3d',
    navy: '#272b48',
    navyHi: '#42496d',
    skin: '#dba171',
    skinDark: '#b87956',
    white: '#fff5df',
    mouth: '#67243a',
    tongue: '#f07a8a',
    water: '#8fd8ff',
  };
  const POSES = ['idle', 'work', 'rest', 'cheer', 'champ'];
  const outline = `stroke="${C.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;

  function shape(d, fill, width = 4) {
    return `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function detail(d, color, width) {
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function star(x, y, radius, fill = C.gold) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? radius * 0.48 : radius;
      return `${(x + r * Math.cos(angle)).toFixed(1)},${(y + r * Math.sin(angle)).toFixed(1)}`;
    });
    return `<polygon points="${points.join(' ')}" fill="${fill}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`;
  }

  // Drawn in local coordinates so the same mask works in the app icon and on the body.
  function eye(kind, side) {
    const flame = shape('M -4 -7 Q -12 9 -27 4 Q -38 0 -43 -17 Q -35 -12 -29 -13 L -33 -28 Q -23 -18 -15 -16 Q -8 -14 -4 -7 Z', C.red, 3);
    const open = kind === 'work'
      ? 'M -31 -13 Q -20 -10 -9 -6 Q -15 5 -25 0 Q -30 -4 -31 -13 Z'
      : 'M -32 -8 Q -28 -19 -19 -17 Q -11 -15 -8 -7 Q -14 5 -24 2 Q -31 0 -32 -8 Z';
    const closed = kind === 'cheer' || (kind === 'rest' && side === -1);
    const eyelid = detail('M -29 -4 Q -21 -16 -12 -4', C.ink, 3.2);
    const pupil = `<circle cx="-19" cy="-7" r="4.9" fill="${C.ink}"/><circle cx="-17.6" cy="-8.9" r="1.5" fill="${C.white}"/>`;
    return `<g transform="scale(${-side} 1)">${flame}
      <g${kind === 'idle' ? ' class="titan-eye"' : ''}>
        ${shape(open, closed ? C.skin : C.white, 2.5)}${closed ? eyelid : pupil}
      </g></g>`;
  }

  function mouth(kind) {
    let expression;
    switch (kind) {
      case 'work':
        expression = shape('M -9 24 Q -8 19 1 19 Q 11 19 11 27 Q 9 37 0 37 Q -9 36 -9 24 Z', C.mouth, 2.4) +
          `<path d="M -7 23 Q 1 19 8 23 L 7 26 Q 1 24 -7 26 Z" fill="${C.white}"/>` +
          `<ellipse cx="1" cy="33" rx="4.4" ry="2.1" fill="${C.tongue}"/>`;
        break;
      case 'rest':
        expression = detail('M -12 26 Q -3 32 7 27 Q 11 25 12 22', C.ink, 3);
        break;
      case 'cheer':
        expression = shape('M -17 22 Q -3 26 17 20 Q 15 37 3 39 Q -10 41 -17 22 Z', C.mouth, 2.4) +
          `<path d="M -14 24 Q 1 27 14 22 L 11 28 Q 0 32 -12 28 Z" fill="${C.white}"/>` +
          `<path d="M -4 36 Q 1 31 9 34 Q 3 39 -4 36 Z" fill="${C.tongue}"/>`;
        break;
      default:
        expression = shape('M -15 23 Q -2 29 15 21 Q 11 34 1 35 Q -8 35 -15 23 Z', C.white, 2.4);
    }
    return `<g class="titan-mouth">${expression}</g>`;
  }

  function headGroup(kind) {
    return (
      shape('M 36 -25 Q 51 -36 59 -25 Q 53 -16 39 -18 Q 53 -16 55 -8 Q 48 -5 37 -13 Z', C.red, 3.5) +
      shape('M -44 -11 C -47 -39 -29 -51 -1 -52 C 27 -53 44 -37 46 -15 L 43 14 Q 41 35 20 47 Q 0 56 -20 47 Q -41 36 -44 13 Z', C.gold) +
      `<path d="M -38 -25 Q -29 -46 -9 -46 L -16 -36 Q -27 -35 -38 -25 Z" fill="${C.goldHi}"/>` +
      shape('M 0 -48 L 9 -35 L 1 -21 L -8 -35 Z', C.red, 3) +
      eye(kind, -1) + eye(kind, 1) +
      detail('M -4 10 Q 0 13 4 9', C.ink, 2.4) +
      shape('M -26 22 Q -17 12 -2 15 Q 13 12 26 21 Q 19 41 0 43 Q -19 40 -26 22 Z', C.red, 3) +
      shape('M -21 22 Q -8 16 0 18 Q 10 15 21 21 Q 15 38 0 39 Q -13 38 -21 22 Z', C.skin, 2) +
      mouth(kind)
    );
  }

  function arm(d) {
    return detail(d, C.ink, 36) + detail(d, C.skin, 28);
  }

  function wrappedFist(x, y, angle) {
    return `<g transform="translate(${x} ${y}) rotate(${angle})">
      ${shape('M -14 4 L -14 -7 Q -14 -14 -7 -15 Q -3 -18 2 -15 Q 9 -17 13 -11 Q 16 -8 14 0 L 12 10 Q 0 17 -13 10 Z', C.skin, 3.5)}
      ${shape('M -14 3 Q 0 6 14 2 L 12 11 Q 0 16 -13 11 Z', C.red, 3)}
      ${detail('M -7 -13 L -7 -9 M 1 -14 L 1 -10 M 8 -12 L 8 -8', C.skinDark, 2)}
    </g>`;
  }

  function belt(x, y, scale, strap) {
    return `<g transform="translate(${x} ${y}) scale(${scale})">
      ${shape(strap, C.redDark)}
      ${shape('M -24 -8 L -18 -15 H 18 L 24 -8 L 22 9 L 16 15 H -16 L -22 9 Z', C.gold, 3.5)}
      ${detail('M -17 -10 H 17', C.goldHi, 2.3)}
      ${star(0, 1, 10.5, C.red)}
    </g>`;
  }

  function torso(pose) {
    return (
      shape('M 61 113 Q 74 99 88 100 H 113 Q 131 100 141 113 Q 156 133 150 158 L 141 193 L 148 218 H 52 L 59 193 L 50 158 Q 45 132 61 113 Z', C.navy) +
      shape('M 71 106 Q 83 99 88 100 H 113 Q 121 101 129 105 Q 123 135 100 140 Q 78 135 71 106 Z', C.skin, 3.5) +
      detail('M 63 128 Q 56 152 67 178 M 137 128 Q 144 152 133 178', C.red, 5) +
      detail('M 81 153 Q 91 158 100 154 Q 109 158 119 153', C.navyHi, 3) +
      (pose === 'champ' ? detail('M 61 189 Q 100 196 139 189', C.red, 5) :
        belt(100, 191, 1, 'M -41 -11 Q 0 -6 41 -11 L 45 8 Q 0 15 -45 8 Z'))
    );
  }

  function arms(pose) {
    switch (pose) {
      case 'work':
        return arm('M 58 122 Q 38 134 22 123 Q 19 118 26 78') +
          arm('M 142 122 Q 162 134 178 123 Q 181 118 174 78');
      case 'rest':
        return arm('M 58 121 Q 34 126 32 152 L 38 178') +
          arm('M 142 120 Q 160 126 175 147 Q 182 148 172 114');
      case 'cheer':
        return arm('M 58 125 Q 34 107 24 88 Q 21 82 32 44') +
          arm('M 142 125 Q 165 107 176 88 Q 179 82 168 44');
      case 'champ':
        return arm('M 58 125 Q 33 104 22 81 Q 20 75 28 19') +
          arm('M 142 125 Q 167 104 178 81 Q 180 75 172 19');
      default:
        return arm('M 59 123 Q 38 111 32 91 L 29 75') +
          arm('M 141 121 Q 169 126 167 147 Q 165 161 141 178');
    }
  }

  function handsAndProps(pose) {
    switch (pose) {
      case 'work':
        return wrappedFist(26, 75, 12) + wrappedFist(174, 75, -12) +
          shape('M 168 28 Q 157 41 163 45 Q 173 50 168 28 Z', C.water, 2.4);
      case 'rest':
        return shape('M 29 154 H 46 L 49 164 V 199 Q 49 204 44 204 H 33 Q 27 204 27 199 V 163 Z', C.water, 3) +
          `<rect x="30" y="146" width="15" height="9" rx="2.5" fill="${C.red}" ${outline}/>` +
          wrappedFist(37, 180, 90) +
          shape('M 162 105 L 161 91 Q 161 85 166 85 Q 172 85 173 92 L 174 102 Q 185 102 185 109 L 183 120 Q 180 130 164 126 Q 157 124 157 116 Q 157 109 162 105 Z', C.skin, 3.5) +
          detail('M 174 111 H 183 M 173 117 H 181', C.skinDark, 2.4) +
          shape('M 29 125 Q 42 100 67 105 L 80 114 L 82 160 L 60 163 L 55 122 Q 46 122 39 134 Z', C.white, 3.5) +
          detail('M 61 151 L 80 149', C.red, 4);
      case 'cheer':
        return wrappedFist(32, 42, 14) + wrappedFist(168, 42, -14) +
          '<g class="mascot-deco">' + star(12, 19, 8) + star(188, 19, 8) + star(8, 63, 5) + star(192, 63, 5) + '</g>';
      case 'champ':
        // The raised belt is drawn in front of the face. A seasonal hat in this pose goes after it, tilted on his head
        // below the belt (app.json costume.poses.champ, into .titan-body), so it is never hidden behind it or set on top of it.
        return belt(100, -4, 1.15, 'M -62 12 Q 0 -12 62 12 L 62 27 Q 0 3 -62 27 Z') +
          wrappedFist(28, 19, 12) + wrappedFist(172, 19, -12) +
          star(11, -9, 7) + star(189, -9, 7) + star(55, -16, 5) + star(145, -16, 5);
      default:
        return wrappedFist(29, 72, -10) + wrappedFist(140, 178, 52);
    }
  }

  const sizeAttrs = (size, ratio) =>
    size ? ` width="${size}" height="${Math.round(size * ratio)}"` : '';

  const api = {
    poses: POSES.slice(),

    /** Waist-up SVG string. Size is the width in pixels. */
    svg(pose = 'idle', { size } = {}) {
      if (!POSES.includes(pose)) pose = 'idle';
      const tall = pose === 'champ';
      const head = tall ? 'translate(100 69)' : 'translate(100 61) rotate(4)';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${tall ? '0 -30 200 250' : '0 0 200 220'}"${sizeAttrs(size, tall ? 1.25 : 1.1)} class="titan titan-${pose}" role="img" aria-label="El Titán">
        <g class="titan-body">${arms(pose)}${torso(pose)}
          <g class="titan-face" transform="${head}">${headGroup(tall ? 'cheer' : pose)}</g>
          ${handsAndProps(pose)}
        </g></svg>`;
    },

    /** Just the masked head, on a square viewBox for the app icon. */
    head(pose = 'idle', { size } = {}) {
      if (!POSES.includes(pose)) pose = 'idle';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -58 116 116"${sizeAttrs(size, 1)} class="titan-head" role="img" aria-label="El Titán">
        <g class="titan-body">${headGroup(pose === 'champ' ? 'cheer' : pose)}</g></svg>`;
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Titan = api;
})(this);
