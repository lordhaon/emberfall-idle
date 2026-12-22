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

    // ---- item icons (12x12), gear + potion drawn in pixel-art/icons/build.py ----
    i_weapon: { pal: { a: '#9795a8', b: '#64667f', c: '#f1f5ff', d: '#9aa4b8', e: '#54536d', f: '#8d6430', g: '#e0a030', h: '#735130', i: '#3e262c', j: '#492d2a', m: '#6b4226' }, rows: [
      '.........ab.', '........acde', '.......acde.', '......acde..', '...f.acde...', '..fghcde....', '...igde.....', '..jmigh.....', '.jmi.h......', 'fgi.........', '.h..........', '............'] },
    i_helm: { pal: { a: '#882e2e', b: '#d8432c', c: '#6f272e', d: '#61657f', e: '#8e8d9f', f: '#e2e8f0', g: '#94a3b8', h: '#373650', i: '#5b6578', j: '#51526d', m: '#40415a' }, rows: [
      '....abbc....', '...abbcdd...', '..effggggh..', '.effgggggih.', '.efggggggih.', '.efggggggih.', '.efiiiiiiih.', '.dgiihhiigj.', '.dgih..higj.', '.miih..miih.', '..hh....hh..', '............'] },
    i_armor: { pal: { a: '#8e8d9f', b: '#61657f', c: '#40415a', d: '#e2e8f0', e: '#94a3b8', f: '#5b6578', g: '#373650', h: '#51526d', i: '#747186', j: '#e0a030' }, rows: [
      '............', '.abc....bcb.', 'adefgbbbefeh', 'adeeeeeeeeeh', '.ihedeeeefg.', '..bedejeefg.', '..bedeeeefg.', '..bedeeeefg.', '..beeeeeeeh.', '..cffffffg..', '...gggggg...', '............'] },
    i_boots: { pal: { a: '#5c3b2d', b: '#8b5a2b', c: '#4d312e', d: '#8d6430', e: '#e0a030', f: '#372326', g: '#3f2823', h: '#5a3a1a' }, rows: [
      '............', '...aa.......', '..abbc......', '..abbc......', '..abbc......', '..debc......', '..abbc......', '..abbbca....', '..abbbbbf...', '..ghhhhhhf..', '...ffffff...', '............'] },
    i_ring: { pal: { a: '#9f575b', b: '#912e36', c: '#ff8a7a', d: '#e8433a', e: '#772734', f: '#9f8136', g: '#ffd23a', h: '#c99a1a', i: '#694e26', j: '#816734', m: '#806023' }, rows: [
      '............', '.....ab.....', '....acde....', '....bdde....', '...fghhgi...', '..fgj..ihi..', '..fgj..mhi..', '..fgj..mhi..', '...jghhhi...', '....jiii....', '............', '............'] },
    i_amulet: { pal: { a: '#c99a1a', b: '#9f8136', c: '#ffd23a', d: '#694e26', e: '#8ad0ff', f: '#3aa0e8' }, rows: [
      '.a........a.', '.a........a.', '..a......a..', '...a....a...', '....abba....', '....bccd....', '...bcefad...', '...bcffad...', '....daad....', '.....dd.....', '............', '............'] },
    i_potion: { pal: { a: '#5c3b2d', b: '#8b5a2b', c: '#4d312e', d: '#8c8d9f', e: '#dfe8f0', f: '#737186', g: '#e8433a', h: '#ff8a7a', i: '#912e36', j: '#772734' }, rows: [
      '.....aa.....', '....abbc....', '....deef....', '...deggef...', '..dehhggef..', '..ighggggj..', '..iggggggj..', '..iggggggj..', '...jggggj...', '....jjjj....', '............', '............'] },
    i_gloves: { pal: { a: '#8e8d9f', b: '#61657f', c: '#e2e8f0', d: '#94a3b8', e: '#51526d', f: '#747186', g: '#40415a', h: '#5b6578', i: '#373650' }, rows: [
      '............', '..ab.ab.....', '.acdecde....', '.acddcddea..', '.acddddddcf.', '.acddddddde.', '.acdddddde..', '..edddddde..', '..ghhhhhi...', '..acccccf...', '...fffff....', '............'] },
    i_legs: { pal: { a: '#8e8d9f', b: '#61657f', c: '#e2e8f0', d: '#94a3b8', e: '#51526d', f: '#5b6578', g: '#373650', h: '#747186' }, rows: [
      '...ab...ab..', '..acde.acde.', '..acde.acde.', '..acfg.acfg.', '..acde.acde.', '..acde.acde.', '..acde.acde.', '..acfg.acfg.', '.acddeacdde.', '..hee..hee..', '............', '............'] },
    i_earring: { pal: { a: '#c99a1a', b: '#9f8136', c: '#ffd23a', d: '#816734', e: '#694e26', f: '#806023', g: '#285183', h: '#3aa0e8', i: '#8ad0ff', j: '#2d649b' }, rows: [
      '.....a......', '.....a......', '.....bb.....', '....bccd....', '...bcddce...', '..bcd..eae..', '..bce..fae..', '...eagfae...', '....ghie....', '....jhhg....', '.....gg.....', '............'] },
    i_shirt: { pal: { a: '#918684', b: '#766863', c: '#e8dcc0', d: '#776c71', e: '#b8a888', f: '#615458' }, rows: [
      '............', '...aa..ab...', '..accdacef..', '.acccccccef.', 'acccccccccef', 'acdcccccefef', '.d.dcccef.f.', '...acccef...', '...acccef...', '...acceef...', '....ddff....', '............'] },
    i_pants: { pal: { a: '#2d3252', b: '#3a4a6a', c: '#282a4a', d: '#3f4464', e: '#5a6a8a', f: '#373858' }, rows: [
      '............', '...aaaaaa...', '..abbbbbbc..', '..deeeeebc..', '..deeffebc..', '..def..cbc..', '..def..abc..', '..def..abc..', '..abc..abc..', '...c....c...', '............', '............'] },
    // ---- food icons (12x12), drawn in pixel-art/icons/build.py ----
    f_rations: { pal: { a: '#98886b', b: '#816144', c: '#f4df96', d: '#cb9b52', e: '#7c6d5e', f: '#78290f', g: '#6a4f3f', h: '#683c2b', i: '#a15b27', j: '#fcf596', m: '#80775e', n: '#441b21', o: '#f0c040', p: '#90520c', q: '#7a5f37', r: '#4f2e20' }, rows: [
      '............', '............', '..aabaaba...', '.accdccdce..', 'accdfcdfce..', 'bddfddfddg..', 'bddddddddg..', 'hiiiiiiijjm.', '.nfffffjjojm', '..nnnnnopooq', '.......qrqq.', '............'] },
    f_stew: { pal: { a: '#dfe8f0', b: '#9aa8bc', c: '#9a7b64', d: '#88412d', e: '#522c2b', f: '#560e14', g: '#363550', h: '#f7c88a', i: '#d8642a', j: '#7a4028', m: '#820d00', n: '#302d49', o: '#4a5068', p: '#bdcae1', q: '#28293e', r: '#201b36', s: '#797c97' }, rows: [
      '....a...b...', '...aa..aa...', '...b....a...', '..cdcedcfc..', '.ghihjihmhn.', 'gopppppppoon', '.npooooooqr.', '.spooooooqr.', '.gooooooqqr.', '..noqqqqqr..', '...nrrrrr...', '............'] },
    f_sausage: { pal: { a: '#e8dcc0', b: '#8f6d60', c: '#e3b083', d: '#531b26', e: '#be6641', f: '#982819', g: '#5a2010', h: '#73040b', i: '#420b1f' }, rows: [
      '..........a.', '........bba.', '.......bccd.', '......bccefd', '.....bccgefd', '....bcceeghi', '...bccgeefhi', '..bcceegfhi.', '.bcgeeffhi..', 'bceefffhhi..', '.dffhhiii...', 'a.ddii......'] },
    f_boar: { pal: { a: '#937963', b: '#774b3a', c: '#ebc588', d: '#bb7541', e: '#4d1f25', f: '#8c3218', g: '#380c1c', h: '#5c0604', i: '#623d38', j: '#f4f0e0', m: '#7c757f', n: '#c8bca8', o: '#685d66' }, rows: [
      '............', '..aabb......', '.accdde.....', 'accdddfe....', 'acddddffg...', 'bddddfffhg..', '.idffffhhg..', '..effhhhhjm.', '...eghhhjno.', '.....gggjnjm', '........mjno', '.........mo.'] },
    f_cake: { pal: { a: '#966d27', b: '#9d9461', c: '#9f9484', d: '#f0b020', e: '#fcf384', f: '#fff3c0', g: '#7a5829', h: '#5e2d14', i: '#904200', j: '#4f261a', m: '#9a8876', n: '#f7dfa8', o: '#823923', p: '#49222a', q: '#d8945a', r: '#885d48', s: '#6f4b43' }, rows: [
      '............', '............', '...abccba...', '..adeffedg..', '.adeeeeeedg.', '.hiddddddij.', '.mninniniop.', '.mninnnqnop.', '.mnnqnqqqop.', '.rqqqqqqoop.', '..sssssspp..', '............'] },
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
