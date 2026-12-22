// Emberfall Idle — pixel art. Each sprite is rows of palette letters ('.' is empty).
// sym: the rows are the left half and get mirrored to make the right half.
(function () {
  'use strict';
  const S = {};
  const OUT = '#1a1020';

  S.DEFS = {
    // ---- heroes (16x16, facing right) ----
    fighter: { pal: { k: OUT, S: '#e2e8f0', s: '#94a3b8', d: '#5b6578', r: '#d8432c', f: '#f0b890', b: '#2f5aa8', w: '#f1f5ff', g: '#e0a030', n: '#6b4226' }, rows: [
      '......rrr.......',
      '.....rr.........',
      '....kkkkkk......',
      '...kSSsssdk.....',
      '...kSsssssk.....',
      '...kSkkkkkk...kw',
      '...ksssssdk..kwk',
      '....kkkkkk..kwk.',
      '..kssbbbbsk.kwk.',
      '.kSskbbbbkskwk..',
      '.kSskbbbbkfgk...',
      '.kSskbbbbkkg....',
      '..kkksssskkk....',
      '...kdk..kdk.....',
      '...knk..knk.....',
      '..kknk.kknk.....'] },
    rogue: { pal: { k: OUT, h: '#3a3550', H: '#57507a', f: '#e8b48a', e: '#9be7a8', c: '#4a2f2a', l: '#6b4a32', w: '#dde6f0', g: '#c9a040' }, rows: [
      '................',
      '.....kkkk.......',
      '....kHHHHk......',
      '...kHhhhhhk.....',
      '...kHhkffff.....',
      '...khhkfekf.....',
      '...khhkffff.....',
      '....khhhhk......',
      '...kccccccck....',
      '..kcllcccclk..w.',
      '..kcfkllllfgkw..',
      '...kkllllkkgk...',
      '....kllllk......',
      '....kck.kck.....',
      '....kck.kck.....',
      '...kkck.kkck....'] },
    wizard: { pal: { k: OUT, p: '#5b3aa0', P: '#7d58c8', y: '#f2c94c', f: '#f0b890', w: '#e5e5e5', b: '#8b5a2b', o: '#ff7a2f', O: '#ffd27a' }, rows: [
      '......k.........',
      '.....kPk......O.',
      '....kPpPk....ooO',
      '....kpPpk.....o.',
      '...kpPpppk....b.',
      '..kyyyyyyyk...b.',
      '....kffffk....b.',
      '....kfkfkf....b.',
      '....kwwwwk....b.',
      '...kpwwwwpk..kb.',
      '..kpPwwwwPpkkfb.',
      '..kpkpPPPpkk..b.',
      '...kpPpppPk...b.',
      '...kpPpppPk...b.',
      '..kpPpppppPk..b.',
      '..kkkkkkkkkk....'] },
    barbarian: { pal: { k: OUT, f: '#d9925f', F: '#b8704a', h: '#c8662b', g: '#8a8f99', G: '#d0d4da', n: '#6b4226', b: '#3d2b1f' }, rows: [
      '................',
      '....hhhhh.......',
      '...hhhhhhh...kk.',
      '...hkffffh..kGGk',
      '...hffkfkf..kGGk',
      '...hhffffh...kk.',
      '...hhhffh....kn.',
      '..kfffffffk..kn.',
      '.kffFffffFfk.kn.',
      '.kfkfFfffkffkn..',
      '.kfk.bbbbkkfkn..',
      '.kfk.kbbbk..kn..',
      '.....knnnk......',
      '....kfk.kfk.....',
      '....kfk.kfk.....',
      '...kkbk.kkbk....'] },

    // ---- monsters (16x16, half rows mirrored) ----
    slime: { sym: true, pal: { k: OUT, G: '#9ff06a', g: '#4fb83a', d: '#2f7a2a', w: '#ffffff' }, rows: [
      '........', '........', '........', '........', '........',
      '.......k', '.....kkG', '....kGGg', '...kGggg', '...kGggg',
      '..kggkwg', '..kggkkg', '..kggggg', '..kdgggk', '...kkkkk', '........'] },
    bat: { sym: true, pal: { k: OUT, p: '#6a4a8a', P: '#8e6ab0', r: '#ff4040' }, rows: [
      '........', '........', '........', 'k.......', 'kk...k..', 'kPk..kPk',
      'kpPkkppp', 'kpppppkr', '.kpppppp', '..kpp.kp', '...kk..k', '........',
      '........', '........', '........', '........'] },
    mushroom: { sym: true, pal: { k: OUT, r: '#d23c3c', R: '#f06a5a', w: '#fff3e0', f: '#f2dcc0', F: '#c9a88a' }, rows: [
      '........', '.....kkk', '...kkRRr', '..kRrwwr', '.kRrrwwr', '.krrrrrr',
      'krwwrrrr', 'krwwrrrr', '.kkkkkkk', '...kffff', '...kfkff', '...kffff',
      '...kffkk', '...kFfff', '....kkkk', '........'] },
    goblin: { sym: true, pal: { k: OUT, g: '#7fae4a', G: '#a5d36a', y: '#ffe14a', n: '#7a5232', N: '#5a3a22' }, rows: [
      '........', '.....kkk', 'k...kGGg', 'kgk.kggg', '.kgkgggg', '..kgyykg',
      '..kggggg', '...kgkkk', '....kkkk', '...knnnn', '..kgkNnn', '..kgknnn',
      '...kknnk', '....kgk.', '....kgk.', '...kkk..'] },
    skeleton: { sym: true, pal: { k: OUT, w: '#e8e4d8', W: '#b8b2a0', r: '#ff3b3b' }, rows: [
      '.....kkk', '....kwww', '...kwwww', '...kwkkw', '...kwkrw', '...kwwwk',
      '....kwkw', '.....kkk', '....kwkw', '..kwkWww', '..kw.kwk', '..kw.kWw',
      '.....kwk', '.....kwk', '....kw.k', '...kkk..'] },
    ghost: { sym: true, pal: { k: '#2a2040', w: '#cfe6ff', W: '#9ec3ee', b: '#1a1030' }, rows: [
      '........', '.....kkk', '....kwww', '...kwwww', '..kwwwww', '..kwwbbw',
      '..kwwbbw', '..kwwwww', '..kWwwwb', '..kWwwww', '..kWwwww', '..kWwwww',
      '..kWkwwk', '..kk.kk.', '........', '........'] },

    // ---- bosses (24x24, half rows mirrored) ----
    ogre: { sym: true, pal: { k: OUT, o: '#8aa05a', O: '#6b8044', y: '#ffd23a', w: '#f4f0e0', n: '#6b4226', N: '#4a2d18', s: '#a8a8a8' }, rows: [
      '............', '........kkkk', '......kkoooo', '.....koooooo', '....kooooooo', '....kookkooo',
      '....kokyykoo', '....kooooooo', '....kooookkk', '....koookwkw', '.....koooookk', '...kkkkooooo',
      '..kOOOOkoooo', '.kOOOOOOkooo', '.kOOkOOOknnn', '.kook.kOkNnn', '.koook.knnnn', '.kkkk..kOOOO',
      '.......kOOOk', '.......kOOk.', '......kkkkk.', '............', '............', '............'] },
    wyrm: { sym: true, pal: { k: OUT, r: '#c23a2a', R: '#e8643a', o: '#ffb347', y: '#fff07a', d: '#7a1f1a', w: '#f4f0e0' }, rows: [
      '..k.........', '..kk........', '..kRk.......', '..kRRk...kkk', '...kRRkkkRRR', '....kRRRRRrr',
      '.....kRrrrrr', '....kRrryyrr', '....kRrykkrr', '....kRrrrrrr', '.....kRrrrrr', '.....kRrrooo',
      '......krrooo', '......kRrkwk', '.....kRrrkkk', '....kRrrrooo', '...kRrrrrooo', '..kRrrdrrooo',
      '..kRrdkdrrro', '..kRk..kdrrr', '..kk....kddr', '.........kkk', '............', '............'] },
    boneking: { sym: true, pal: { k: OUT, y: '#ffd23a', Y: '#c99a1a', w: '#e8e4d8', W: '#b8b2a0', p: '#5a2a7a', P: '#7a3aa0', r: '#ff3b3b' }, rows: [
      '............', '......y..y.y', '......yykyyy', '......yYYYYY', '.......kkkkk', '......kwwwww',
      '.....kwwwwww', '.....kwkkkww', '.....kwkrkww', '.....kwwwwkw', '......kwkwkw', '.......kkkkk',
      '....kkPPPPkw', '...kPppppPkw', '..kPpkpppPkW', '..kPpk.kPPkw', '..kww..kpppp', '..kwk..kpPpp',
      '.......kpppp', '.......kpPpp', '......kppppp', '......kkkkkk', '............', '............'] },

    // ---- item icons (12x12) ----
    i_weapon: { pal: { k: OUT, w: '#f1f5ff', s: '#9aa4b8', g: '#e0a030', n: '#6b4226' }, rows: [
      '.........kk.', '........kwsk', '.......kwsk.', '......kwsk..', '.....kwsk...', '.k..kwsk....',
      '.kkkwsk.....', '..kgsk......', '.kgkgk......', 'knkkkk......', 'kk..........', '............'] },
    i_helm: { pal: { k: OUT, S: '#e2e8f0', s: '#94a3b8', d: '#5b6578', r: '#d8432c' }, rows: [
      '.....rr.....', '....rr......', '...kkkkkk...', '..kSSssssk..', '.kSSsssssdk.', '.kSsssssssk.',
      '.kSkkkkkkdk.', '.kskk..kksk.', '.ksk....ksk.', '.kdk....kdk.', '.kkk....kkk.', '............'] },
    i_armor: { pal: { k: OUT, S: '#e2e8f0', s: '#94a3b8', d: '#5b6578', g: '#e0a030' }, rows: [
      '............', '.kkk....kkk.', 'kSsdkkkksdsk', 'kSsssssssssk', '.kksSssssdkk', '..ksSsgssdk.',
      '..ksSssssdk.', '..ksSssssdk.', '..ksssssssk.', '..kddddddk..', '...kkkkkk...', '............'] },
    i_boots: { pal: { k: OUT, n: '#8b5a2b', N: '#5a3a1a', g: '#e0a030' }, rows: [
      '............', '..kkkk......', '..knnk......', '..knnk......', '..knnk......', '..kgnk......',
      '..knnk......', '..knnnkk....', '..knnnnnk...', '..kNNNNNNk..', '..kkkkkkkk..', '............'] },
    i_ring: { pal: { k: OUT, y: '#ffd23a', Y: '#c99a1a', r: '#e8433a', R: '#ff8a7a' }, rows: [
      '............', '.....kk.....', '....kRrk....', '....krrk....', '...kykkyk...', '..kyk..kYk..',
      '..kyk..kYk..', '..kyk..kYk..', '...kykkYk...', '....kkkk....', '............', '............'] },
    i_amulet: { pal: { k: OUT, y: '#ffd23a', Y: '#c99a1a', b: '#3aa0e8', B: '#8ad0ff' }, rows: [
      '.k........k.', '.k........k.', '..k......k..', '...k....k...', '....k..k....', '.....kk.....',
      '....kyyk....', '...kyBbYk...', '...kybbYk...', '....kYYk....', '.....kk.....', '............'] },
    i_potion: { pal: { k: OUT, w: '#dfe8f0', r: '#e8433a', R: '#ff8a7a', n: '#8b5a2b' }, rows: [
      '....kkkk....', '....knnk....', '.....kk.....', '....kwwk....', '...kwrRwk...', '..kwrRrrwk..',
      '..krRrrrrk..', '..krrrrrrk..', '..krrrrrrk..', '...krrrrk...', '....kkkk....', '............'] },
    i_gloves: { pal: { k: OUT, S: '#e2e8f0', s: '#94a3b8', d: '#5b6578' }, rows: [
      '............', '..kk.kk.....', '.kSskSsk....', '.kSskSskkk..', '.kSssssskSk.', '.kSsssssssk.',
      '.kSssssssk..', '..kssssssk..', '..kdddddk...', '..kSSSSSk...', '..kkkkkkk...', '............'] },
    i_legs: { pal: { k: OUT, S: '#e2e8f0', s: '#94a3b8', d: '#5b6578' }, rows: [
      '..kkkk.kkkk.', '..kSsk.kSsk.', '..kSsk.kSsk.', '..kSdk.kSdk.', '..kSsk.kSsk.', '..kSsk.kSsk.',
      '..kSsk.kSsk.', '..kSdk.kSdk.', '.kSssk.kSssk', '.kkkkk.kkkkk', '............', '............'] },
    i_earring: { pal: { k: OUT, y: '#ffd23a', Y: '#c99a1a', b: '#3aa0e8', B: '#8ad0ff' }, rows: [
      '............', '.....kk.....', '.....kk.....', '....kyyk....', '...ky..yk...', '..ky....Yk..',
      '..ky....Yk..', '...kY..Yk...', '....kbBk....', '....kbbk....', '.....kk.....', '............'] },
    i_shirt: { pal: { k: OUT, w: '#e8dcc0', W: '#b8a888' }, rows: [
      '............', '...kk..kk...', '..kwwkkwwk..', '.kwwwwwwwwk.', 'kwwwwwwwwwwk', 'kwkwwwwwwkwk',
      'kk.kwwwwk.kk', '...kwwwwk...', '...kwwWwk...', '...kwwwwk...', '...kkkkkk...', '............'] },
    i_pants: { pal: { k: OUT, n: '#5a6a8a', N: '#3a4a6a' }, rows: [
      '............', '..kkkkkkkk..', '..kNnnnnnk..', '..knnnnnnk..', '..knnkknnk..', '..knk..knk..',
      '..knk..knk..', '..knk..knk..', '..kNk..kNk..', '..kkk..kkk..', '............', '............'] },
    // ---- food icons (12x12) ----
    f_rations: { pal: { k: OUT, n: '#c08a4a', N: '#8b5a2b', s: '#e8dcc0' }, rows: [
      '....s..s....', '.....ss.....', '.kkkkkskkkk.', 'kNnnnnsnnnnk', 'knnnnnsnnnNk', 'knnnnnsnnnNk',
      'ksssssssssNk', 'knnnnnsnnnNk', 'knnnnnsnnnNk', 'kNNNNNsNNNNk', '.kkkkkkkkkk.', '............'] },
    f_stew: { pal: { k: OUT, d: '#3a3a48', D: '#5b6578', o: '#e8643a', O: '#ffb347', w: '#dfe8f0' }, rows: [
      '....w..w....', '...w..w.....', '....w..w....', '.kkkkkkkkkk.', 'kDOoOooOoODk', '.kddDDDDddk.',
      '.kdDddddddk.', '.kddddddddk.', '..kddddddk..', '...kkkkkk...', '............', '............'] },
    f_sausage: { pal: { k: OUT, r: '#b8432c', R: '#e8744a', d: '#7a2a1a', w: '#f4e0c0' }, rows: [
      '............', '........kkk.', '.......kRRrk', '......kRrrdk', '.....kRrrdk.', '....kwwrdk..',
      '...kRwwkk...', '..kRrrdk....', '.kRrrdk.....', '.kRrdk......', '.kkkk.......', '............'] },
    f_boar: { pal: { k: OUT, n: '#8b4a2b', N: '#5a2a1a', o: '#c8733a', w: '#f4f0e0' }, rows: [
      '............', '..kkkkk.....', '.koonnnk....', 'konnnnnnk...', 'knnnnnnnnk..', 'knnnnnnnNk..',
      '.knnnnnNNk..', '..kNNNNNkk..', '....kkkkwk..', '........kwkk', '.......kwwwk', '........kwk.'] },
    f_cake: { pal: { k: OUT, y: '#ffd23a', Y: '#e0a030', w: '#fff3a0', c: '#c88a4a', C: '#9a5a2a' }, rows: [
      '............', '............', '...kkkkkk...', '..kyywyyyk..', '.kyyyyyyyyk.', '.kYyYyyYyYk.',
      '.kcYcccYcck.', '.kcccccccCk.', '.kcccccccCk.', '.kCCCCCCCCk.', '..kkkkkkkk..', '............'] },
    i_coin: { pal: { k: OUT, y: '#ffd23a', Y: '#c99a1a', w: '#fff3a0' }, rows: [
      '..kkkk..', '.kywyyk.', 'kywyyyYk', 'kyyyyyYk', 'kyyyyyYk', 'kyyyyYYk', '.kyYYYk.', '..kkkk..'] },
  };

  // per-zone colors for the same monster shapes
  S.TINTS = {
    slime: [{}, { G: '#ffb070', g: '#e0602a', d: '#8a2a12' }, { G: '#b0a0ff', g: '#6a50d0', d: '#3a2a80' }, { G: '#ff8a8a', g: '#c02a2a', d: '#701010' }],
    bat: [{}, { p: '#8a3a2a', P: '#b85a3a' }, { p: '#3a3a5a', P: '#5a5a80' }, { p: '#5a1a1a', P: '#8a2a2a' }],
    mushroom: [{}, { r: '#8a4ad2', R: '#b07af0' }, { r: '#3a8a6a', R: '#5ab08a' }, { r: '#e0801a', R: '#ffb050' }],
    goblin: [{}, { g: '#a0703a', G: '#c89a5a' }, { g: '#5a7a8a', G: '#7a9aaa' }, { g: '#a03a3a', G: '#c85a5a' }],
    skeleton: [{}, { w: '#f0d8b0', W: '#c0a070' }, {}, { w: '#d0d0e8', W: '#9090b8', r: '#4af0ff' }],
    ghost: [{}, { w: '#ffd8b0', W: '#e0a070' }, {}, { w: '#d0ffd8', W: '#90d0a0' }],
    ogre: [{}, { o: '#a06a4a', O: '#7a4a30' }, { o: '#6a7a9a', O: '#4a5a7a' }, { o: '#a04040', O: '#7a2a2a' }],
    wyrm: [{}, {}, { r: '#2a6ac2', R: '#3a8ae8', d: '#1a3a7a' }, { r: '#202020', R: '#404040', d: '#101010' }],
    boneking: [{}, {}, {}, { p: '#1a5a3a', P: '#2a8a5a' }],
  };

  const cache = {};
  // draws a sprite to its own small canvas once; tint overrides palette letters
  S.get = (name, tintIndex) => {
    const key = name + ':' + (tintIndex || 0);
    if (cache[key]) return cache[key];
    const def = S.DEFS[name];
    const pal = Object.assign({}, def.pal, (S.TINTS[name] && S.TINTS[name][tintIndex || 0]) || {});
    let rows = def.rows;
    if (def.sym) rows = rows.map((r) => r + r.split('').reverse().join(''));
    const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let i = 0; i < row.length; i++) {
        const col = pal[row[i]];
        if (!col) continue;
        x.fillStyle = col; x.fillRect(i, y, 1, 1);
      }
    });
    cache[key] = c;
    return c;
  };
  // a sprite as an image URL, scaled up, for HTML icons
  const urls = {};
  S.url = (name, scale) => {
    const key = name + '@' + (scale || 4);
    if (urls[key]) return urls[key];
    const src = S.get(name); const k = scale || 4;
    const c = document.createElement('canvas'); c.width = src.width * k; c.height = src.height * k;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height);
    return (urls[key] = c.toDataURL());
  };

  window.EFS = S;
})();
