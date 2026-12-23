'use strict';

// A 960 × 410 pixel canvas scaled by the page. The landscape is procedural,
// with a fixed seed so it stays consistent on every device.
function drawLandscape(canvas) {
  const g = canvas.getContext('2d', { alpha: false });
  const { width, height } = canvas;
  const winter = canvas.dataset.world === 'frost';
  const spring = canvas.dataset.world === 'blossom';
  const pick = (sunset, frost, blossom) => winter ? frost : spring ? blossom : sunset;
  const sunX = 574;
  const sunY = pick(148, 100, 95);
  const light = pick('#ffcc59', '#8ceaff', '#fff2b2');
  const haze = pick('#ff9556', '#62b8da', '#a5e7ff');
  const edge = pick('#fff59c', '#c9ffff', '#fffbd1');
  const rim = pick('#ff961a', '#4aaee1', '#feb97f');
  const { round, floor, abs, sin, cos, max, min } = Math;
  let seed = 271828;
  function random(n = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 * n;
  }
  const dice = n => floor(random(n));
  const clamp = t => min(1, max(0, t));
  function mix(a, b, t) {
    const x = parseInt(a.slice(1), 16);
    const y = parseInt(b.slice(1), 16);
    t = clamp(t);
    const channel = shift => round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t);
    return '#' + (0x1000000 + channel(16) * 65536 + channel(8) * 256 + channel(0)).toString(16).slice(1);
  }
  function box(color, x, y, w = 1, h = 1) {
    g.fillStyle = color;
    g.fillRect(round(x), round(y), round(w), round(h));
  }
  function gradient(y, end, colors) {
    const fill = g.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  function glow(x, y, radius, color, strength, stretch = 1) {
    g.save();
    g.translate(x, y);
    g.scale(1, stretch);
    g.globalAlpha = strength;
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, radius);
    fill.addColorStop(0, color);
    fill.addColorStop(.46, color + '75');
    fill.addColorStop(1, color + '00');
    box(fill, -radius, -radius, 2 * radius, 2 * radius);
    g.restore();
  }
  function line(color, x, y, X, Y, size = 1) {
    const length = max(abs(X - x), abs(Y - y), 1);
    for (let i = 0; i <= length; i++) {
      box(color, x + (X - x) * i / length, y + (Y - y) * i / length, size, size);
    }
  }
  // Scanline polygon fill keeps the edges of sloping blocks on the pixel grid.
  function shape(color, ...points) {
    const ys = points.filter((_, i) => i % 2);
    const end = max(...ys);
    for (let y = min(...ys); y < end; y++) {
      const hits = [];
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1], b = points[j + 1];
        if ((a > y) !== (b > y)) {
          hits.push(round(points[i] + (y - a) * (points[j] - points[i]) / (b - a)));
        }
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i < hits.length; i += 2) box(color, hits[i], y, hits[i + 1] - hits[i]);
    }
  }
  function flecks(x, y, w, h, count, scale = 3, colors = ['#ffffff10', '#00001522']) {
    for (let i = 0; i < count; i++) {
      const size = 1 + dice(scale);
      box(colors[dice(colors.length)], x + dice(w - size), y + dice(h - size), size, 1 + dice(size));
    }
  }

  function sky() {
    const tones = pick(
      ['#191d42', '#653459', '#d94e41', '#ff8a1f', '#ffdc76'],
      ['#080e2b', '#0c2253', '#17447a', '#2989a3', '#84e1dc'],
      ['#0f529d', '#368dde', '#74c7f9', '#bbeaff', '#ffefcd']
    );
    box(gradient(0, 200, tones), 0, 0, width, 230);
    glow(sunX, sunY, 245, light, .49);
    if (winter) {
      for (let x = 0; x < width; x++) {
        const base = 45 + 28 * sin(x / 102) + 7 * cos(x / 23) + 4 * sin(x / 10);
        const fill = gradient(base - 62, base + 13, ['#3be7fa00', '#26dfed38', '#47ffd582', '#64fdc500']);
        box(fill, x, base - 60 + dice(9), 1, 75);
      }
    }
    for (let i = 0; i < (winter ? 370 : 78); i++) {
      const x = dice(width), y = dice(winter ? 145 : 68);
      box('#ffffe68c', x, y);
      if (winter && i % 27 === 0) {
        box('#ffffff', x - 1, y, 3);
        box('#ffffff', x, y - 1, 1, 3);
        glow(x, y, 6, '#b1eaff', .6);
      }
    }
    function cloud(x, y, w, h) {
      const near = clamp(1 - abs(x - sunX) / 290) * .43 + y / 290;
      const top = mix(pick('#463654', '#142c54', '#d4efff'), pick('#fc8660', '#3f96ac', '#ffffff'), near);
      const base = mix(pick('#322745', '#0d244c', '#91b4e4'), pick('#ff7953', '#428bad', '#f0f6ff'), near);
      const shine = mix(base, light, near + .36);
      for (let i = 0; i < 6; i++) {
        const X = x + (i - 3) * w / 6;
        const H = max(2, round(h * (.24 + random(.76)) * (1 - abs(i - 3) / 4)));
        const W = w / 6 + dice(8);
        const Y = y - H + dice(3);
        box(gradient(Y, y, [top, base]), X, Y, W, H);
        box(shine, X, Y + H - 2, W, 2);
        box(mix(top, shine, .53), X + (x < sunX ? W - 3 : 0), Y, 3, H - 1);
      }
      for (let i = 0; i < 9; i++) box(shine, x + dice(w) - w / 2, y + dice(8), dice(w / 5), 1 + dice(2));
    }
    g.globalAlpha = winter ? .34 : .94;
    [[93,52,220,51],[287,33,144,24],[345,85,157,30],[452,53,109,26],
      [650,34,163,36],[742,79,116,28],[882,56,181,39],[517,91,53,10],
      [565,66,59,13],[627,108,73,12],[463,114,65,9]].forEach(c => cloud(...c));
    for (let i = 0; i < 80; i++) {
      const x = dice(width), y = 85 + dice(75);
      box(pick('#ffdd8e78', '#aae1ff42', '#ffffffa2'), x, y, 4 + dice(52), 1 + dice(3));
    }
    g.globalAlpha = 1;
    glow(sunX, sunY, 115, light, .74);
  }

  function pine(x, y, h, color) {
    const thin = max(1, round(h * .07));
    const lit = mix(color, winter ? '#b6dff5' : light, winter ? .68 : .27);
    box(mix(color, '#22162b', .5), x - thin / 2, y - h, thin, h);
    for (let i = 1; i <= 5; i++) {
      const r = max(1, round(h * (.026 * i + random(.055))));
      const v = y - h + round(i * .137 * h);
      box(color, x - r, v, r * 2, max(2, h * .161));
      box(color, x - .7 * r, v - thin, 1.4 * r, thin);
      box(lit, x + (x > sunX ? -r : .35 * r), v, max(1, .65 * r), thin);
      if (h > 25) box('#00001421', x - r, v + 2 * thin, 2 * r, thin);
    }
  }
  function waterfall(x, y, h) {
    box('#9cbdee', x, y, 11, h);
    for (let i = 0; i < 32; i++) box(i % 2 ? '#e0f6ff9e' : '#8695cb88', x + dice(11), y + dice(h), 1 + dice(2), 5 + dice(23));
    glow(x + 5, y + h, 28, '#c4edff', .65);
  }

  // Draw ridges from the horizon toward the camera.
  function ridge(points, base, depth) {
    const step = depth + 2;
    const profile = [];
    let segment = 1;
    for (let x = 0; x < width; x += step) {
      while (x > points[segment][0]) segment++;
      const [ax, ay] = points[segment - 1], [bx, by] = points[segment];
      const y = round(ay + (by - ay) * (x - ax) / (bx - ax) + 3 * sin(x / 7) + sin(x / 15) * 4 + dice(6));
      const sun = clamp(1 - abs(sunX - x) / 298);
      const lit = ((by > ay) === (x < sunX)) ? .23 : 0;
      const air = mix(base, haze, sun * sun * (.73 - depth * .15));
      const face = mix(air, light, (lit + random(.09)) * (.4 + sun * .65));
      box(air, x, y, step, 310 - y);
      box(face, x, y, step, 6 + dice(11 + depth * 16));
      const snow = depth === 1 && y < (winter ? 134 : 81) - 6 * sin(x * .13);
      if (snow) box(mix('#6a78a8', edge, .22 + lit * 2), x, y, step, 3 + dice(9));
      if (lit) box(mix(face, edge, .45), x, y, step, 1 + dice(2));
      for (let j = 0; j < 4; j++) box(face, x + dice(step), y + 4 + dice(63), 1, 5 + dice(17));
      for (let k = 0; k < step; k++) profile.push(y);
    }
    if (depth === 2) {
      for (let x = 0; x < width; x += 4 + dice(7)) pine(x, profile[x] + 3, 5 + dice(16), mix(base, haze, clamp(1 - abs(x - sunX) / 182) * .65));
      waterfall(392, profile[392] + 1, 101);
    }
    box(gradient(96, 234, [haze + '00', haze + '2e', haze + '75']), 0, 96, width, 153);
  }
  function mountains() {
    ridge([[0,115],[244,82],[336,142],[431,99],[489,161],[518,148],[558,184],
      [604,170],[648,119],[696,165],[756,99],[823,66],[902,118],[960,54]],pick('#8e5265','#305f94','#679ace'),0);
    ridge([[0,90],[94,15],[178,129],[244,84],[311,51],[352,103],[385,94],[450,158],[469,146],
      [518,184],[579,201],[635,175],[680,130],[718,135],[837,79],[890,134],[967,93]],pick('#4f4661','#254371','#4577ac'),1);
    ridge([[0,60],[172,115],[252,76],[299,139],[372,124],[406,137],[422,163],[469,173],[502,197],
      [575,216],[608,204],[669,163],[700,121],[795,175],[853,135],[960,86]],pick('#303349','#142e55','#35657b'),2);
    glow(sunX, 177, 166, haze, .47, .6);
    glow(sunX, sunY, 77, light, .42);
    // The square sun (or moon) breaks through the atmospheric haze.
    const size = winter ? 29 : 38;
    g.save();
    g.globalCompositeOperation = 'screen';
    glow(sunX, sunY, 92, light, .66);
    glow(sunX, sunY, 49, edge, .82);
    glow(sunX, sunY + 7, 143, light, .29, .15);
    g.restore();
    box(gradient(sunY - 18, sunY + 18, ['#ffffff', edge]), sunX - size / 2, sunY - size / 2, size, size);
    box('#fffffaa6', sunX - 38, sunY + 5, 48, 2);
    box('#fffffa69', sunX + 8, sunY - 9, 43, 1);
  }


  function house(x, y, scale, tower = false) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    const peak = tower ? -37 : -14;
    const w = tower ? 11 : 18;
    const roof = winter ? '#b5d7ee' : spring ? '#e0593a' : '#aa4f31';
    box('#4b2a30', 0, peak, w + 10, -peak);
    box('#a45333', w, peak, 10, -peak);
    for (let i = peak + 3; i < -1; i += 4) box('#190f1e50', 0, i, w + 10);
    for (let k = 0; k < 3; k++) {
      const wx = k === 2 ? w + 3 : 3 + k * (w - 8);
      box('#ff8721', wx, peak + 4, 3, 5);
      box('#ffe993', wx + 1, peak + 4, 2, 4);
      glow(wx + 1, peak + 6, 9, '#ff7d1b', .6);
    }
    if (tower) {
      box('#362436', -1, -25, w + 12, 2);
      box('#ffb342', 4, -18, 3, 7);
      box('#59353a', w / 2, peak - 18, 2, 15);
    } else {
      box('#4c3442', w + 5, peak - 10, 3, 9);
      for (let i = 0; i < 4; i++) box('#ffe8d666', w + 4 + sin(i) * 3, peak - 14 - i * 4, i + 2, i + 2);
    }
    for (let i = 0; i <= 5; i++) {
      box('#331e2a', -2 + i * 2, peak - i * 2, w + 14 - i * 4, 3);
      box(roof, w - 1 - i * 2, peak - i * 2, 13, 2);
      box(light, w + 11 - i * 2, peak - i * 2, 2);
    }
    g.restore();
  }

  function valley() {
    const water = pick(['#ffbc6c','#986876','#4d5677','#283858'],['#73cbdd','#328ab0','#24547d','#122441'],['#cdfaf7','#64cbd3','#1b94bc','#13446a']);
    const land = pick('#475431', '#4a7192', '#467a36');
    const stone = pick('#46303b', '#24395b', '#3b4253');
    box(gradient(210, height, water), 0, 210, width, height - 210);
    for (let i = 0; i < 2300; i++) {
      const y = 211 + dice(189), x = 295 + dice(400);
      box(i % 2 ? '#ffffff2d' : '#3419433a', x, y, 1 + dice(4 + (y - 210) / 10));
    }
    for (let y = 210; y < height; y++) {
      const r = (y - 210) * .21 + 3;
      const x = sunX - r + random(2 * r) + 5 * sin(y / 7);
      box(light + '9a', x - random(24), y, 10 + random(36));
      box(edge, x - 2, y, dice(14) + 2);
      if (dice(3) === 0) box('#fffced', x - 7, y + 1, dice(32));
    }
    glow(571, 257, 44, light, .46, 2);
    function bank(y) {
      const z = y - 210;
      const center = 570 - z * .34 - (17 + z * .32) * sin(z / 16);
      const r = 6 + z * .61;
      return [center - r, center + r];
    }
    for (let y = 210; y < height; y += 3) {
      const [left, right] = bank(y);
      const strip = mix(land, haze, clamp(1 - (y - 210) / 73) * .68);
      box(strip, 0, y, left + dice(6), 3);
      box(strip, right - dice(6), y, width - right + 6, 3);
      box(light, left - 4, y, 8 + dice(6));
      box('#201932aa', right, y, dice(13));
    }
    // Stepped banks and clusters of trees at increasing scales.
    for (let y = 216; y < height + 20; y += 7) {
      const [left, right] = bank(y);
      const distance = (y - 210) / 176;
      const fog = clamp(1 - distance * 3) * .59;
      for (let x = 0; x < width; x += 5 + dice(9)) {
        if (x > left - 9 && x < right) continue;
        const w = 12 + dice(20);
        const dy = (y - 209) * .04 + dice(6);
        const shadow = mix(stone, haze, fog);
        const grass = mix(land, winter ? '#b8f3ff' : light, .06 + random(.31));
        box(shadow, x, y - dy, w, dy);
        box(mix(grass, haze, fog), x, y - dy, w, 1 + round(dy * .31));
        box(light + '80', x + (x > sunX ? 0 : w - 3), y - dy, 3, 2);
        const village = x > 296 && x < 487 && y > 229 && y < 307;
        if (random() > (village ? .16 : .76)) continue;
        const size = (6 + distance * (13 + random(46)) + dice(13)) * (x > 520 && x < 640 ? .74 : 1);
        const forest = mix(pick('#132932','#132844','#1b5942'), land, random(.5));
        pine(x, y - dy, size, mix(forest, haze, fog));
      }
      if (y === 230) {
        house(497, 228, .53);
        house(474, 226, .44);
      }
      if (y === 251) {
        house(449, 245, .88, true);
        house(416, 248, .8);
        house(391, 250, .74);
        house(467, 252, .63);
      }
      if (y === 279) {
        house(364, 273, 1.43);
        house(332, 278, 1.15);
        house(415, 270, 1.08);
        house(445, 279, .93);
      }
    }
    for (let i = 0; i < 68; i++) {
      const x = dice(355), y = 263 + dice(160);
      pine(x, y, 42 + dice(91), mix('#0b1526', '#254236', random(.89)));
    }
    for (let i = 0; i < 21; i++) {
      const x = 354 + dice(159), y = 252 + dice(50);
      box('#ffe38d', x, y, 2, 2);
      glow(x, y, 8, '#ff982f', .55);
    }
    glow(sunX, 207, 135, haze, .38, .46);
    g.save();
    g.globalCompositeOperation = 'screen';
    glow(sunX, 235, 88, light, .38, .86);
    glow(466, 256, 64, rim, .18, .46);
    glow(570, 272, 36, light, .36, 1.3);
    g.restore();
  }

  function grass(x, y, h) {
    for (let i = 0; i < 6; i++) {
      const t = dice(h) + 2;
      const offset = dice(12) - 6;
      const color = winter ? '#98c6db' : i % 2 ? '#688421' : '#b1b930';
      line(color, x + offset, y, x + offset * 1.6, y - t, 2);
      box(light, x + offset * 1.6, y - t, 2, 2);
    }
  }
  function ledge() {
    const top = pick('#808a27','#87c5e4','#70a42c');
    const stone = pick('#4c3838','#343958','#583b35');
    const moss = pick('#435218','#447492','#36732a');
    // Receding blocks and an irregular lip of turf.
    [[606,312,46],[643,297,49],[867,292,69],[915,267,68],
     [536,366,78],[582,327,62],[628,313,44],[663,302,64],
     [724,315,58],[780,310,53],[827,312,52],[876,320,76],[934,299,50],
     [564,397,92],[615,363,83],[686,351,65],[740,366,81],[815,353,64],[869,345,88],[932,327,70]]
      .forEach(([x,y,w]) => {
        box(stone, x, y, w, height - y);
        box('#21182e65', x, y + 3, w * .45, height - y);
        for (let j = 0; j < 75; j++) {
          const dx = dice(w / 6) * 6;
          box(['#19122451','#ef8f4836','#17142799','#ac897920'][dice(4)], x + dx, y + dice(15) * 7, 6, 7);
        }
        box(moss, x, y, w, 11);
        for (let dx = 0; dx < w; dx += 5) {
          box(mix(moss, top, random(.46)), x + dx, y, 5, 7 + dice(14));
        }
        shape(top, x, y, x + 34, y - 11, x + w + 34, y - 11, x + w, y);
        for (let j = 0; j < 32; j++) {
          const dy = dice(10);
          box(j % 3 ? '#2c2f1a54' : '#fff6857a', x + dy * 3 + dice(w - 5), y - dy - 1, 2 + dice(7), 2);
        }
        box(light, x, y, w, 2);
        line(edge, x, y, x + 34, y - 11, 2);
        box(rim, x, y + 2, 2, 18);
      });
    shape(top, 614,310, 677,287, 944,281, 966,290, 916,325, 817,319, 734,326, 663,309);
    flecks(666, 289, 250, 23, 243, 8, ['#1f342855','#fff27b42','#fff77568']);
    line(edge, 614, 310, 677, 287, 2);
    line(light, 677, 287, 917, 281, 1);
    for (const [x,y,h] of [[610,319,12],[643,304,16],[591,351,21],[696,342,21],[785,326,16],[870,344,16],[916,305,22],[944,271,19],[951,321,17]]) grass(x, y, h);
    for (const [x,y] of [[884,326],[904,335],[938,302],[626,317],[593,367]]) {
      box(moss, x, y, 3, 11);
      box('#e38322', x - 4, y - 5, 11, 7);
      box('#ffbf29', x - 1, y - 8, 5, 10);
      box(edge, x - 3, y - 5, 6, 3);
    }
    shape('#11112589', 686,302,721,291,778,292,849,324,803,319,764,323);
    shape('#181b29a8', 812,298,863,288,934,310,863,313);
    glow(628, 309, 66, light, .37, .58);
  }

  function wolf() {
    g.save();
    g.translate(16, 1);
    const coat = pick('#ded1c3','#c2e1f7','#f1e3dd');
    const shade = '#938596';
    const back = '#75667a';
    const white = '#fffae9';
    // Tail, legs and the seated haunches.
    shape('#53445c', 835,285, 863,285, 870,272, 881,273, 879,295, 866,300, 835,299);
    box(coat, 855,284,16,10);
    box(white, 867,270,13,12);
    box(shade, 867,281,13,12);
    box('#b1a3ab', 852,290,16,7);
    shape('#35263a', 797,242, 824,232, 853,274, 853,301, 797,301);
    shape(coat, 797,241, 813,240, 828,272, 817,294, 797,295);
    shape(shade, 812,240, 823,234, 850,273, 850,296, 824,299, 823,272);
    box(white, 798,246,5,48);
    box(white, 791,291,14,9);
    box(shade, 804,291,7,9);
    box(coat, 807,290,14,10);
    box(back, 819,290,7,10);
    box('#a796a1', 822,273,17,23);
    box(coat, 817,273,12,21);
    box(white, 817,273,5,19);
    box(coat, 815,293,15,7);
    box(back, 837,274,13,23);
    box('#b9aab6', 830,293,9,7);
    line(edge,796,246,796,290,2);
    flecks(809,252,16,28,13,4);
    // Ears and muzzle point inward toward the valley.
    box('#30253c', 791,219,37,28);
    box('#322538', 792,209,9,13);
    box(white, 793,210,7,12);
    box(shade, 796,212,4,9);
    box(coat, 791,220,33,24);
    box(white, 791,220,10,23);
    box('#392432', 778,232,16,11);
    box(white, 779,232,16,9);
    box('#271e28',778,230,6,6);
    box('#392635', 793,227,4,5);
    box('#ffdb75',794,227,2,2);
    box(shade, 805,220,22,23);
    box('#bbaaaf', 805,220,17,8);
    box('#c4b8bc',806,231,7,12);
    box('#635363',812,208,13,15);
    box(white,812,207,10,13);
    box(shade,815,210,7,11);
    box(edge,790,219,22,2);
    box(edge,811,207,2,14);
    box('#52152b',793,243,36,7);
    box('#eb3032',793,243,13,5);
    box('#af1627',806,243,22,5);
    box(light,793,244,4,5);
    line(edge,789,220,789,230);
    box('#fff6dc',796,289,6,4);
    box('#cdc3c9',802,272,3,18);
    box('#6b5366',815,294,2,6);
    box('#fde1b5',823,275,5,3);
    box('#938596',798,238,8,2);
    glow(794,231,16,light,.28);
    g.restore();
  }

  function boot(x, y, far) {
    g.save();
    g.translate(x, y);
    shape('#171526', -16,0,17,0,19,47,14,61,-16,60,-21,25);
    shape(far ? '#272133' : '#393044', -16,5,13,7,15,54,-12,53);
    shape('#151529', -3,17, 14,14, 15,51, 1,48);
    box('#49323a',-15,22,27,7);
    box('#815135',-15,22,10,7);
    box('#c4843e',-14,23,4,4);
    box('#17101e',-18,42,36,37);
    box('#33252d',-14,47,29,26);
    box('#514058',-9,54,14,5);
    box('#4f3031',-11,61,26,10);
    box('#7b432b',-17,41,34,7);
    box('#472630',1,42,17,6);
    box('#f2a04c',-16,41,12,2);
    box('#ba7333',-17,42,5,7);
    box('#1e1926',-26,71,44,13);
    box('#121121',-26,80,44,5);
    box('#57342e',-25,69,18,10);
    box('#34232a',-8,70,24,10);
    box('#875337',-21,71,13,3);
    box(rim,-26,69,14,2);
    line(rim,-19,5,-15,42,2);
    box(light,-18,48,2,21);
    box(edge,-26,71,2,9);
    box(rim,-25,80,9);
    flecks(-10,5,23,33,10,4);
    g.restore();
  }

  function cape() {
    // Per-column construction lets the folds, pattern and hem follow the same arc.
    for (let i = 0; i < 163; i++) {
      const t = i / 162;
      const x = 756 + i;
      const y = round(116 + 25 * t + 8 * sin(t * 6.8) + 2 * sin(t * 12));
      const depth = round(53 + 23 * t + 9 * sin(5 * t) + 4 * sin(12 * t));
      const fold = .43 + .31 * sin(11 * t + .5) + .16 * sin(19 * t);
      const lit = mix('#8e0f27', '#f82f21', fold);
      const middle = mix('#490f28', '#c61624', fold);
      const shadow = mix('#260f24', '#7b0b24', fold);
      const bend = round(depth * (.34 + .16 * sin(t * 6.8)));
      const end = round(depth * (.77 + .08 * sin(t * 9)));
      const notch = i > 140 ? round((i - 140) / 4) * 4 : 0;
      box(shadow, x, y, 1, depth - notch);
      box(middle, x, y + 2, 1, bend + 8);
      box(lit, x, y + 1, 1, max(2, bend - 4));
      box(middle, x, y + bend / 3, 1, 4);
      box(lit, x, y + end, 1, depth - end - round(notch / 3));
      box('#ff682b', x, y + depth - 3 - round(notch / 3), 1, 2);
      box('#ee332738', x, y + bend + 7, 1, 3);
      box(mix('#ff8738', '#f24024', t), x, y, 1, 2);
      if (i % 5 === 0) {
        box('#ff986c22', x, y + dice(bend), 4, 3 + dice(6));
        box('#1406233a', x, y + dice(13) + bend, 5, 4 + dice(8));
      }
    }
    shape('#760a24', 829,150,862,141,905,145,925,150,907,162,855,159);
    shape('#de181a', 831,150,874,144,901,147,925,150,907,154,872,152);
    shape('#ae1120', 858,172,901,176,927,188,919,193,886,184);
    line('#fa462a',867,171,923,186,2);
    line('#ff932a', 765,119,786,129,2);
  }

  function sword() {
    // Blade and guard are built along two perpendicular pixel diagonals.
    const teal = '#19cfce', gleam = '#bafff1';
    glow(674,257,44,teal,.35,1.27);
    shape('#082031', 685,223, 702,233, 672,291, 654,302, 655,281);
    shape('#096475', 686,228, 698,234, 669,290, 656,299, 658,281);
    shape(teal, 686,228, 691,235, 663,289, 656,298, 658,280);
    line(gleam,686,228,658,281,2);
    line('#5cfef1',690,236,661,290,2);
    for (let i = 0; i < 8; i++) {
      const x = 682 - i * 3.5, y = 234 + i * 6.6;
      box(i % 3 ? '#33f1ef' : gleam, x, y, 4, 5);
      box(i % 2 ? '#1a8c98' : '#096577', x + 7, y + 2, 4, 4);
    }
    shape('#14152a',663,216,672,207,714,230,712,243,704,242,702,235,677,222,668,225);
    shape('#086465',665,216,672,209,712,231,711,240,706,239,705,233,678,219,669,223);
    line('#35e5cb',672,209,710,230,2);
    box('#9ffff8',667,214,5,5);
    box('#10b9bc',704,232,6,6);
    shape('#68442c',687,221,705,188,713,192,696,226);
    box('#0f5f6c',685,219,10,10);
    box(teal,687,220,7,6);
    box(gleam,687,220,3,3);
    glow(662,276,20,teal,.27);
  }

  function traveler() {
    const dark = '#181521', top = '#363044', leather = '#78452e';
    boot(762,212,true);
    boot(718,221,false);
    // Jacket with broad shoulders, layered leather and a brass belt.
    shape(dark,711,124,765,117,793,162,783,196,779,236,752,236,738,223,728,235,694,232,701,172);
    shape(top,713,134,757,133,773,169,769,204,705,204,701,171);
    shape('#242234',738,145,770,137,780,193,763,215,729,203);
    shape('#4b3940',726,138,731,147,749,203,730,200);
    shape('#312433',704,199,770,199,772,225,744,216,733,210,716,229,698,226);
    box('#191621',748,212,27,14);
    flecks(718,144,49,55,32,7);
    shape('#171221',710,132,722,128,773,201,758,207);
    shape(leather,712,130,721,129,770,201,762,204);
    line('#ad6635',712,132,760,203,2);
    box('#d18836',737,165,10,10);
    box('#503134',739,167,6,6);
    box('#efe188',738,165,5,2);
    box('#170f1d',701,197,75,15);
    box('#57302b',701,199,75,9);
    box('#885037',702,198,67,2);
    box('#c68437',721,197,12,13);
    box('#4c3033',724,199,7,9);
    box('#ebad51',722,197,9,2);
    box('#24131e',751,193,26,23);
    box(leather,753,194,22,20);
    box('#4c2830',754,203,21,11);
    box('#a96530',754,196,21,6);
    box('#ffc667',762,201,5,5);
    box('#4c2c2c',744,198,4,11);
    box('#a57141',744,199,3,4);
    line(rim,699,212,696,231,2);
    box(light,697,231,12);
    cape();

    // Head in three-quarter back view, with a sunlit cheek on the left.
    shape('#1a1221',703,75,723,63,771,69,775,78,775,123,758,133,713,123,702,114);
    shape('#48212b',704,76,722,65,769,70,752,81);
    shape('#572a24',703,77,720,84,721,125,705,115);
    shape('#241723',720,81,773,73,772,119,721,125);
    shape('#341d23',722,81,743,77,742,110,728,119,720,112);
    box('#4a2828',714,76,13,15);
    box('#311920',728,72,15,12);
    box('#361d20',751,77,15,20);
    box('#201521',744,97,17,21);
    box('#190f1c',762,91,11,20);
    box('#493039',729,82,6,12);
    box('#391e20',756,100,7,14);
    box('#372024',720,112,22,10);
    box('#442629',711,86,7,19);
    flecks(720,81,50,34,35,7,['#f59e4813','#09051b33']);
    shape('#b95f33',704,96,710,98,711,108,719,109,719,124,704,117);
    box('#f89840',704,100,4,16);
    box('#ffd569',704,105,2,10);
    box('#2c1621',704,99,3,5);
    box('#e18b49',715,106,7,9);
    box('#aa5031',718,108,4,5);
    line(rim,701,76,724,63,2);
    line(edge,702,75,723,63);
    line(light,723,63,771,69,2);
    box(edge,702,76,2,37);
    box(rim,704,77,3,14);
    box(light,708,76,8,2);
    line('#73382a',720,81,763,74,2);
    glow(702,83,18,rim,.32);

    // Red scarf and the near arm.
    shape('#531126',703,117,746,111,774,115,782,131,748,151,709,142,699,135);
    shape('#d92320',703,118,740,113,772,115,755,121,718,127,702,126);
    shape('#8d0d25',700,126,719,128,755,122,778,119,762,132,742,142,702,134);
    shape('#de1920',714,129,748,128,769,124,750,132,728,135);
    line('#ff6829',702,118,739,113,2);
    line(edge,703,118,700,134,2);
    shape(dark,700,132,717,136,731,148,719,177,700,213,680,208,676,193,685,171);
    shape('#2a2635',701,135,719,140,726,149,709,180,684,172);
    shape('#493544',700,136,711,142,693,174,683,170);
    shape('#201b2c',711,142,727,148,717,169,701,162);
    shape('#77442e',688,158,715,170,712,177,685,165);
    line('#c97b37',688,159,714,170,2);
    shape('#4a3440',685,169,712,181,705,193,681,182);
    shape('#171724',680,183,707,194,699,209,677,202);
    shape('#784231',679,184,706,195,703,201,677,191);
    line('#d98131',680,184,705,195,2);
    line(edge,700,134,682,171,2);
    line(rim,683,172,675,195,3);
    line(edge,682,172,674,195);
    box(light,674,195,2,9);
    sword();
    shape('#2b1626',678,197,702,205,698,223,683,221,675,211);
    shape('#9d4c2d',678,200,699,207,695,218,682,215,676,210);
    shape('#e08133',677,199,686,203,683,215,676,210);
    line(edge,677,199,675,209,2);
    box('#622e27',691,209,6,7);
    box('#fcb646',679,205,3,5);
    line('#ffba45',699,134,715,137,2);
    g.save();
    g.globalCompositeOperation = 'screen';
    glow(697,115,31,rim,.34);
    glow(678,172,20,rim,.31,1.7);
    glow(684,230,24,'#15eede',.25,1.4);
    glow(679,277,18,'#14d0b3',.23,1.35);
    glow(719,63,27,light,.30,.29);
    g.restore();
  }

  function canopy() {
    const leaves = pick(['#101b18','#17281a','#485421','#8a8c22'],['#111938','#1b3150','#28738b','#9feaff'],['#6f2945','#b63867','#ef7391','#ffc9d2']);
    box('#46282a',947,0,19,242);
    box('#281b29',953,0,10,241);
    box(rim,946,115,3,124);
    shape(leaves[0], 784,0, 960,0, 960,63, 879,29, 812,17);
    for (let i = 0; i < 68; i++) {
      const x = 754 + dice(211);
      const y = (x - 764) * .39 - dice(66);
      const w = 15 + dice(28), h = 9 + dice(24);
      const c = leaves[dice(3)];
      box(c, x, y, w, h);
      box(leaves[3], x, y + h - 3, w / 2, 3);
      flecks(x, y, w, h, 21, 6, leaves);
    }
    for (let i = 0; i < 42; i++) {
      const x = dice(width), y = 130 + dice(254);
      const color = spring ? '#ffa2bc' : edge;
      const size = spring ? 3 : 2;
      if (x > 661 && x < 851) continue;
      box(color, x, y, size, size);
      glow(x, y, 5, color, .43);
    }
  }

  sky();
  mountains();
  valley();
  ledge();
  wolf();
  traveler();
  canopy();
}
