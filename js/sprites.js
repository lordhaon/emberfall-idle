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
    // ---- crafting: materials (m_<kind><tier>), tools (t_*), the Smithy (s_smithy); pixel-art/crafting/mats.py, tools.py
    m_metal0: { pal: { a: '#76778f', b: '#b8c2d4', c: '#ffffff', d: '#61607a', e: '#5b5d76', f: '#4c4b66', g: '#8a94a8', h: '#40415a', i: '#5b6578', j: '#3a3448', m: '#28203b', n: '#2d253e' }, rows: [
      '............', '............', '...aaaaaa...', '..abcbbbbd..', '.ebbbbbbbbf.', 'eggggggggggf', 'hiiiiiiiiijm', 'hiiiiiiiiijm', 'njjjjjjjjjjm', '.mmmmmmmmmm.', '............', '............'] },
    m_metal1: { pal: { a: '#9897a8', b: '#f4f8ff', c: '#ffffff', d: '#7c788d', e: '#85859b', f: '#6d6b83', g: '#d2dae8', h: '#61657f', i: '#94a3b8', j: '#5b6578', m: '#373650', n: '#40415a' }, rows: [
      '............', '............', '...aaaaaa...', '..abccbbbd..', '.ebcbbbbbbf.', 'eggggggggggf', 'hiiiiiiiiijm', 'hiiiiiiiiijm', 'njjjjjjjjjjm', '.mmmmmmmmmm.', '............', '............'] },
    m_metal2: { pal: { a: '#899ba3', b: '#dafff6', c: '#ffffff', d: '#707c89', e: '#5b8d96', f: '#4c717f', g: '#8ae8e0', h: '#2d687f', i: '#3aa8b8', j: '#1f6a78', m: '#1c3850', n: '#1d445a' }, rows: [
      '............', '............', '...aaaaaa...', '..abccbbbd..', '.ebcbbbbbbf.', 'eggggggggggf', 'hiiiiiiiiijm', 'hiiiiiiiiijm', 'njjjjjjjjjjm', '.mmmmmmmmmm.', '............', '............'] },
    m_metal3: { pal: { a: '#ffd24a', b: '#fff4c8', c: '#645496', d: '#9a86e0', e: '#54457f', f: '#483676', g: '#3e2e66', h: '#6a52a8', i: '#322352', j: '#43306a', m: '#241638', n: '#1e1334', o: '#201335' }, rows: [
      '..........a.', '.........aba', '...cccccc.a.', '..cdddddde..', '.fddddddddg.', 'fhhhhhhhhhhg', 'ijjbjjjjjjmn', 'ijjjjjjjjjmn', 'ommmmmbmmmmn', '.nnnnnnnnnn.', '............', '............'] },
    m_leather0: { pal: { a: '#492d2a', b: '#6b4226', c: '#3e262c', d: '#8b5a2b', e: '#4d312e', f: '#5c3b2d', g: '#b07a44' }, rows: [
      '.a........a.', 'abc......abc', 'abdefffffdbc', '.cddddddddc.', '.fdgggggddc.', 'fddggggdddbc', '.edgggdddbc.', '.fdddddddbc.', '.adddddddbc.', 'abdeeeeeedbc', 'abc......cbc', '.c........c.'] },
    m_leather1: { pal: { a: '#362e2b', b: '#4a4428', c: '#30272c', d: '#6a6236', e: '#3e3533', f: '#484033', g: '#8e8650' }, rows: [
      '.a........a.', 'abc......abc', 'abdefffffdbc', '.cddddddddc.', '.fdgggggddc.', 'fddggggdddbc', '.edgggdddbc.', '.fdddddddbc.', '.adddddddbc.', 'abdeeeeeedbc', 'abc......cbc', '.c........c.'] },
    m_leather2: { pal: { a: '#524d63', b: '#7a7a88', c: '#454058', d: '#b0b0bc', e: '#5e586f', f: '#716d81', g: '#e0e0ea' }, rows: [
      '.a........a.', 'abc......abc', 'abdefffffdbc', '.cddddddddc.', '.fdgggggddc.', 'fddggggdddbc', '.edgggdddbc.', '.fdddddddbc.', '.adddddddbc.', 'abdeeeeeedbc', 'abc......cbc', '.c........c.'] },
    m_leather3: { pal: { a: '#362148', b: '#4a2e5a', c: '#301e43', d: '#6e4884', e: '#402956', f: '#4b3061', g: '#9670ac' }, rows: [
      '.a........a.', 'abc......abc', 'abdefffffdbc', '.cddddddddc.', '.fdgggggddc.', 'fddggggdddbc', '.edgggdddbc.', '.fdddddddbc.', '.adddddddbc.', 'abdeeeeeedbc', 'abc......cbc', '.c........c.'] },
    m_wood0: { pal: { a: '#5b3b31', b: '#6c4838', c: '#3f2727', d: '#8a5a32', e: '#a8703e', f: '#5a3820', g: '#372229', h: '#2d1c20', i: '#3a2414', j: '#281923' }, rows: [
      '............', '..aaaaaaabc.', '.cdddddddefg', 'cfffffffdfee', 'hiiiiiiiffef', '.jiiiiiiiffg', 'cdddddddefgc', 'fffffffdfeef', 'iiiiiiiffefg', 'jiiiiiiiffg.', '.jjjjjjjgg..', '............'] },
    m_wood1: { pal: { a: '#3d3e36', b: '#4d4f3f', c: '#2d2c2b', d: '#56603a', e: '#727c4a', f: '#3a4028', g: '#28262c', h: '#1f1d23', i: '#22261a', j: '#1e1a26' }, rows: [
      '............', '..aaaaaaabc.', '.cdddddddefg', 'cfffffffdfee', 'hiiiiiiiffef', '.jiiiiiiiffg', 'cdddddddefgc', 'fffffffdfeef', 'iiiiiiiffefg', 'jiiiiiiiffg.', '.jjjjjjjgg..', '............'] },
    m_wood2: { pal: { a: '#5b5363', b: '#71697a', c: '#3f3747', d: '#8a8488', e: '#b0aab0', f: '#5a5458', g: '#372f42', h: '#2d2535', i: '#3a3438', j: '#282034' }, rows: [
      '............', '..aaaaaaabc.', '.cdddddddefg', 'cfffffffdfee', 'hiiiiiiiffef', '.jiiiiiiiffg', 'cdddddddefgc', 'fffffffdfeef', 'iiiiiiiffefg', 'jiiiiiiiffg.', '.jjjjjjjgg..', '............'] },
    m_wood3: { pal: { a: '#412a55', b: '#543768', c: '#301e40', d: '#5e3c70', e: '#7e5490', f: '#40284c', g: '#2b1b3d', h: '#21132f', i: '#26162e', j: '#1f132f' }, rows: [
      '............', '..aaaaaaabc.', '.cdddddddefg', 'cfffffffdfee', 'hiiiiiiiffef', '.jiiiiiiiffg', 'cdddddddefgc', 'fffffffdfeef', 'iiiiiiiffefg', 'jiiiiiiiffg.', '.jjjjjjjgg..', '............'] },
    m_gem0: { pal: { a: '#719b7f', b: '#3f8452', c: '#b0ffb8', d: '#5ad86a', e: '#376a4a', f: '#ffffff', g: '#2aa040', h: '#215137' }, rows: [
      '............', '...aaaaab...', '..acccccdeb.', '.bccfccccdde', 'bdddddddddgh', '.hgdddfdggh.', '..hgdddghh..', '...hgdggh...', '....hggh....', '.....hh.....', '............', '............'] },
    m_gem1: { pal: { a: '#9f7655', b: '#8d4d2d', c: '#ffc070', d: '#e07a2a', e: '#73402d', f: '#ffffff', g: '#a03a1a', h: '#562326' }, rows: [
      '............', '...aaaaab...', '..acccccdeb.', '.bccfccccdde', 'bdddddddddgh', '.hgdddfdggh.', '..hgdddghh..', '...hgdggh...', '....hggh....', '.....hh.....', '............', '............'] },
    m_gem2: { pal: { a: '#848ea8', b: '#5271a8', c: '#d0eaff', d: '#7ab8ff', e: '#455c8d', f: '#ffffff', g: '#3a7ad8', h: '#28407c' }, rows: [
      '............', '...aaaaab...', '..acccccdeb.', '.bccfccccdde', 'bdddddddddgh', '.hgdddfdggh.', '..hgdddghh..', '...hgdggh...', '....hggh....', '.....hh.....', '............', '............'] },
    m_gem3: { pal: { a: '#947fa8', b: '#7a4da8', c: '#ecd0ff', d: '#c07aff', e: '#65408d', f: '#ffffff', g: '#8a3ad8', h: '#4c237c' }, rows: [
      '............', '...aaaaab...', '..acccccdeb.', '.bccfccccdde', 'bdddddddddgh', '.hgdddfdggh.', '..hgdddghh..', '...hgdggh...', '....hggh....', '.....hh.....', '............', '............'] },
    m_cloth0: { pal: { a: '#916d5b', b: '#7a4d3f', c: '#e8b07a', d: '#c07a4a', e: '#65403c', f: '#8a4a2a', g: '#4c2a2d', h: '#5a2a1a', i: '#371c26', j: '#775851' }, rows: [
      '............', '..aaaaaaaab.', '.accccccccde', 'acfccccccdde', 'acfcddddddfg', 'acfcfffffffg', 'acfcffffffhi', '.jchhhhhhhhi', '..jiiiiiiii.', '............', '............', '............'] },
    m_cloth1: { pal: { a: '#5a695e', b: '#3f5148', c: '#88aa80', d: '#5a805a', e: '#374243', f: '#3a5a3a', g: '#283134', h: '#2a3a2a', i: '#21232d', j: '#4c5554' }, rows: [
      '............', '..aaaaaaaab.', '.accccccccde', 'acfccccccdde', 'acfcddddddfg', 'acfcfffffffg', 'acfcffffffhi', '.jchhhhhhhhi', '..jiiiiiiii.', '............', '............', '............'] },
    m_cloth2: { pal: { a: '#7f849d', b: '#5b6484', c: '#c8d8ec', d: '#8aa0c0', e: '#4c5171', f: '#5a6a8a', g: '#373858', h: '#3a4a6a', i: '#282a4a', j: '#686a85' }, rows: [
      '............', '..aaaaaaaab.', '.accccccccde', 'acfccccccdde', 'acfcddddddfg', 'acfcfffffffg', 'acfcffffffhi', '.jchhhhhhhhi', '..jiiiiiiii.', '............', '............', '............'] },
    m_cloth3: { pal: { a: '#7a5791', b: '#5b3276', c: '#c08ad8', d: '#8a4aa8', e: '#4c2a66', f: '#5e2e78', g: '#391e50', h: '#3a1a4a', i: '#28143c', j: '#65477c' }, rows: [
      '............', '..aaaaaaaab.', '.accccccccde', 'acfccccccdde', 'acfcddddddfg', 'acfcfffffffg', 'acfcffffffhi', '.jchhhhhhhhi', '..jiiiiiiii.', '............', '............', '............'] },
    m_herb0: { pal: { a: '#366d39', b: '#648955', c: '#4ab040', d: '#9ae070', e: '#546e4d', f: '#21402d', g: '#305837', h: '#2a7a2a', i: '#372326', j: '#5a3a1a', m: '#3f2823' }, rows: [
      '........ab..', '...ab..acde.', '..acdeacdde.', '.acddfcddcg.', '.acddhddcga.', '..fhdfdcgacg', '.abffhfhfcde', 'acddfhhfcdde', '.gcddhhddcg.', '..gfhihfeg..', '....ijji....', '....mji.....'] },
    m_herb1: { pal: { a: '#525730', b: '#717143', c: '#7a8a30', d: '#b0b850', e: '#5e5c3e', f: '#303129', g: '#454730', h: '#4a5a20', i: '#372326', j: '#5a3a1a', m: '#3f2823' }, rows: [
      '........ab..', '...ab..acde.', '..acdeacdde.', '.acddfcddcg.', '.acddhddcga.', '..fhdfdcgacg', '.abffhfhfcde', 'acddfhhfcdde', '.gcddhhddcg.', '..gfhihfeg..', '....ijji....', '....mji.....'] },
    m_herb2: { pal: { a: '#486d84', b: '#768d9f', c: '#6ab0c0', d: '#b8e8f0', e: '#617186', f: '#284058', g: '#3e5871', h: '#3a7a8a', i: '#372326', j: '#5a3a1a', m: '#3f2823' }, rows: [
      '........ab..', '...ab..acde.', '..acdeacdde.', '.acddfcddcg.', '.acddhddcga.', '..fhdfdcgacg', '.abffhfhfcde', 'acddfhhfcdde', '.gcddhhddcg.', '..gfhihfeg..', '....ijji....', '....mji.....'] },
    m_herb3: { pal: { a: '#68448d', b: '#886da8', c: '#a06ad0', d: '#d8b0ff', e: '#6f588d', f: '#3e2360', g: '#563878', h: '#6a3a9a', i: '#372326', j: '#5a3a1a', m: '#3f2823' }, rows: [
      '........ab..', '...ab..acde.', '..acdeacdde.', '.acddfcddcg.', '.acddhddcga.', '..fhdfdcgacg', '.abffhfhfcde', 'acddfhhfcdde', '.gcddhhddcg.', '..gfhihfeg..', '....ijji....', '....mji.....'] },
    m_fish0: { pal: { a: '#232848', b: '#7a849d', c: '#2a3a5a', d: '#212343', e: '#c0d8ec', f: '#656a85', g: '#526484', h: '#4a6a8a', i: '#7aa0c0', j: '#1a1020', m: '#455171', n: '#303858' }, rows: [
      '............', '............', '.a....bbbb..', 'acd..beeeef.', 'accdgeeeeeef', 'achiieeeejef', 'achiiiiiiiim', 'accdnhhhhhhn', 'acd..nhhhhn.', '.d....nnnn..', '............', '............'] },
    m_fish1: { pal: { a: '#232823', b: '#71715e', c: '#2a3a1a', d: '#212326', e: '#b0b880', f: '#5e5c54', g: '#52573f', h: '#4a5a2a', i: '#7a8a4a', j: '#1a1020', m: '#45473c', n: '#30312d' }, rows: [
      '............', '............', '.a....bbbb..', 'acd..beeeef.', 'accdgeeeeeef', 'achiieeeejef', 'achiiiiiiiim', 'accdnhhhhhhn', 'acd..nhhhhn.', '.d....nnnn..', '............', '............'] },
    m_fish2: { pal: { a: '#2d3252', b: '#9395a8', c: '#3a4a6a', d: '#282a4a', e: '#eaf6ff', f: '#78778d', g: '#6c7b96', h: '#6a8aa8', i: '#a8c8e0', j: '#1a1020', m: '#5a637f', n: '#3e4766' }, rows: [
      '............', '............', '.a....bbbb..', 'acd..beeeef.', 'accdgeeeeeef', 'achiieeeejef', 'achiiiiiiiim', 'accdnhhhhhhn', 'acd..nhhhhn.', '.d....nnnn..', '............', '............'] },
    m_fish3: { pal: { a: '#23163f', b: '#8876a8', c: '#2a1a4a', d: '#21143c', e: '#d8c0ff', f: '#6f5f8d', g: '#64448d', h: '#5a3a8a', i: '#9a6ad0', j: '#1a1020', m: '#543878', n: '#372358' }, rows: [
      '............', '............', '.a....bbbb..', 'acd..beeeef.', 'accdgeeeeeef', 'achiieeeejef', 'achiiiiiiiim', 'accdnhhhhhhn', 'acd..nhhhhn.', '.d....nnnn..', '............', '............'] },
    m_flax0: { pal: { a: '#968964', b: '#f0e08a', c: '#7a6e58', d: '#685c3c', e: '#c8b84a', f: '#7f713f', g: '#5b2823', h: '#8a3a1a', i: '#4c2326', j: '#64572d', m: '#9a8a2a', n: '#54472d' }, rows: [
      '.abcabcabc..', '.abbcbbdbbc.', '..dedededc..', '..fededed...', '...deeed....', '...ghhhi....', '...feeed....', '..fededed...', '.fedfedded..', '.jmnjmnjmn..', '..n..n..n...', '............'] },
    m_flax1: { pal: { a: '#7f7b5e', b: '#c8c880', c: '#686354', d: '#544e3c', e: '#9a9a4a', f: '#64603f', g: '#5b2823', h: '#8a3a1a', i: '#4c2326', j: '#48442d', m: '#6a6a2a', n: '#3e382d' }, rows: [
      '.abcabcabc..', '.abbcbbdbbc.', '..dedededc..', '..fededed...', '...deeed....', '...ghhhi....', '...feeed....', '..fededed...', '.fedfedded..', '.jmnjmnjmn..', '..n..n..n...', '............'] },
    m_flax2: { pal: { a: '#969ba8', b: '#f0ffff', c: '#7a7c8d', d: '#686a7c', e: '#c8d8d8', f: '#7f8491', g: '#5b2823', h: '#8a3a1a', i: '#4c2326', j: '#646977', m: '#9aaaaa', n: '#545567' }, rows: [
      '.abcabcabc..', '.abbcbbdbbc.', '..dedededc..', '..fededed...', '...deeed....', '...ghhhi....', '...feeed....', '..fededed...', '.fedfedded..', '.jmnjmnjmn..', '..n..n..n...', '............'] },
    m_flax3: { pal: { a: '#8d7b9f', b: '#e0c8f0', c: '#736386', d: '#5a466d', e: '#a888b8', f: '#6c567f', g: '#5b2823', h: '#8a3a1a', i: '#4c2326', j: '#523b64', m: '#7a5a8a', n: '#453158' }, rows: [
      '.abcabcabc..', '.abbcbbdbbc.', '..dedededc..', '..fededed...', '...deeed....', '...ghhhi....', '...feeed....', '..fededed...', '.fedfedded..', '.jmnjmnjmn..', '..n..n..n...', '............'] },
    m_essence: { pal: { a: '#6835a8', b: '#a050ff', c: '#562d8d', d: '#d8a0ff', e: '#fff4ff' }, rows: [
      '.....a......', '....abc.....', '....abc.....', '..aabdbca...', '.abbdedbbc..', 'abbdeeedbc..', '.cbbdedbbc..', '..ccbdbcc...', '....cbc.....', '....abc.....', '.....c......', '............'] },
    t_smith: { pal: { a: '#40415a', b: '#5b6578', c: '#373650', d: '#3a3448', e: '#28203b', f: '#8e8d9f', g: '#61657f', h: '#e2e8f0', i: '#51526d', j: '#94a3b8', m: '#8a5a32', n: '#4c3131', o: '#4a2a14', p: '#301c23', q: '#5b3b31' }, rows: [
      '.abc........', 'abde..ffff..', 'bdedeghhhhi.', 'cededjjjjjji', '..edebjjjjbc', '...ededmnic.', '....edmop...', '....qmopde..', '...qmopdede.', '..qmop.ede..', '.qmop...e...', '..np........'] },
    t_leather: { pal: { a: '#61657f', b: '#94a3b8', c: '#51526d', d: '#882e2e', e: '#e2e8f0', f: '#747186', g: '#5c3b2d', h: '#d8432c', i: '#8b5a2b', j: '#4d312e', m: '#6f272e', n: '#b07a44', o: '#e8dcc0', p: '#5a3a1a', q: '#372326', r: '#8e8d9f' }, rows: [
      '.........abc', '.........def', '..ggggg.dhef', '.giiiiijhmef', 'ginnnniihmef', 'ginoioiijhef', 'giniiiipqmef', 'giniiiopqref', 'gioiiiipqabc', 'giiioiopq.c.', '.jippppq....', '..jqqqq.....'] },
    t_wood: { pal: { a: '#8e8d9f', b: '#e2e8f0', c: '#747186', d: '#61657f', e: '#94a3b8', f: '#5b6578', g: '#373650', h: '#5b3b31', i: '#8a5a32', j: '#4a2a14', m: '#301c23', n: '#714d3c', o: '#b07a44', p: '#5e4039', q: '#4c3131' }, rows: [
      '.........aa.', '........abbc', '........defg', '.......defg.', '......defg..', '.....hefg...', '....hifg....', '...hijm.nn..', '..hijm.noop.', '.hijm.noiqop', 'hijm...poop.', '.qm.....pp..'] },
    t_jewel: { pal: { a: '#8d6430', b: '#e0a030', c: '#735130', d: '#912e36', e: '#9f575b', f: '#8ad0ff', g: '#ffffff', h: '#772734', i: '#e8433a', j: '#ff8a7a', m: '#4c3131', n: '#8a5a32' }, rows: [
      '...aaa......', '..abbbc.de..', '.abfgfbhijh.', 'abfgfffbiiih', 'abfffffbhih.', 'abfffffbch..', '.cbfffbm....', '..cbbbmnm...', '...ccc.mnm..', '........mnm.', '.........mnm', '..........m.'] },
    t_weave: { pal: { a: '#918684', b: '#e8dcc0', c: '#776c71', d: '#5b3b31', e: '#8a5a32', f: '#4c3131', g: '#6f272e', h: '#b07a44', i: '#5e4039', j: '#d8432c', m: '#4a2a14', n: '#301c23', o: '#ff8a7a', p: '#361f20' }, rows: [
      '............', '...aa.......', '.aabbc....d.', 'abbccbc.ddef', '.cc..gbfeehi', '....djjehmn.', '..ddejommn..', '.deehmmnn...', 'dehmmnn.....', 'pmmnn.......', '.nn.........', '............'] },
    t_alch: { pal: { a: '#5b3b31', b: '#8a5a32', c: '#4c3131', d: '#8c8d9f', e: '#dfe8f0', f: '#737186', g: '#9f9ba8', h: '#ffffff', i: '#4b895b', j: '#6ee07a', m: '#b8ffb0', n: '#406e51', o: '#3aa04a' }, rows: [
      '....abbc....', '....deef....', '....deef....', '...gdeefd...', '..dheeeeef..', '.deeheeeeef.', '.ijmjjjjjjn.', '.ijmjjjjojn.', '.ijjjjjojjn.', '..njjjojjn..', '...njjjjn...', '....nnnn....'] },
    t_herb: { pal: { a: '#989296', b: '#f4f0e0', c: '#7c757f', d: '#366d39', e: '#7f7476', f: '#c8bca8', g: '#685d66', h: '#4ab040', i: '#305837', j: '#61657f', m: '#21402d', n: '#2a7a2a', o: '#51526d', p: '#94a3b8', q: '#40415a', r: '#5b6578', s: '#3a3448', t: '#373650' }, rows: [
      '........abc.', '....dd..efg.', '...dhhiefg..', '..dhhi.efg..', '.dhhi.efg...', '.jmnmjefoj..', 'jpppppfpppo.', 'qrsssssssrt.', '.trrrrrrrt..', '..trrrrrt...', '...trrrt....', '....ttt.....'] },
    t_cook: { pal: { a: '#61657f', b: '#2d253e', c: '#94a3b8', d: '#3a3448', e: '#28203b', f: '#361f20', g: '#f4f0e0', h: '#4a2a14', i: '#fff3c0', j: '#ffd23a', m: '#8a5a32', n: '#4c3131', o: '#5b6578', p: '#373650' }, rows: [
      '............', '............', '..aaabb.....', '.acccdde...f', 'acdgddddeffh', 'cdgijgdddhhm', 'dggjjggddmmn', 'ddggggddonn.', 'eddddddop...', '.edddoop....', '..eeepp.....', '............'] },
    t_pick: { pal: { a: '#61657f', b: '#8e8d9f', c: '#40415a', d: '#94a3b8', e: '#e2e8f0', f: '#51526d', g: '#5b6578', h: '#373650', i: '#747186', j: '#5b3b31', m: '#8a5a32', n: '#4a2a14', o: '#301c23', p: '#4c3131' }, rows: [
      '............', '.....abb....', '...acdeef...', '..cdghifdf..', '.cghh..jmdf.', '..h...jmngdf', '.....jmnohgh', '....jmno..hd', '...jmno...ad', '..jmno.....f', '.jmno.......', '..po........'] },
    t_axe: { pal: { a: '#61657f', b: '#8e8d9f', c: '#94a3b8', d: '#e2e8f0', e: '#747186', f: '#40415a', g: '#5b6578', h: '#4c3131', i: '#8a5a32', j: '#4a2a14', m: '#5b3b31', n: '#301c23' }, rows: [
      '......aaab..', '.....acccde.', '.....acccdde', '.....acccdde', '.....fggcdde', '......hijdde', '.....mijnde.', '....mijn.e..', '...mijn.....', '..mijn......', '.mijn.......', '..hn........'] },
    t_knife: { pal: { a: '#61657f', b: '#94a3b8', c: '#51526d', d: '#e2e8f0', e: '#5b6578', f: '#373650', g: '#8d6430', h: '#e0a030', i: '#5b3b31', j: '#8a5a32', m: '#4a2a14', n: '#301c23', o: '#4c3131' }, rows: [
      '............', '..........a.', '........aabc', '.......abbbc', '......abdbef', '.....abdbef.', '...gabdbef..', '..ghhbbef...', '..ijhfef....', '.ijmn.f.....', 'ijmn........', '.on.........'] },
    t_sickle: { pal: { a: '#61657f', b: '#e2e8f0', c: '#747186', d: '#94a3b8', e: '#51526d', f: '#5b3b31', g: '#8a5a32', h: '#4c3131', i: '#4a2a14', j: '#301c23' }, rows: [
      '.....aabc...', '....adddbc..', '...adeeedbc.', '....e..adbc.', '.......adbc.', '......adec..', '.....ade....', '....fde.....', '...fgh......', '..fgij......', '.fgij.......', '..hj........'] },
    t_rod: { pal: { a: '#5b3b31', b: '#918684', c: '#8a5a32', d: '#e8dcc0', e: '#776c71', f: '#4c3131', g: '#361f20', h: '#d8432c', i: '#6f272e', j: '#61657f', m: '#94a3b8', n: '#51526d', o: '#4a2a14' }, rows: [
      '.........ab.', '........acde', '.......acfde', '......acfbde', '......acfbde', '.....acf.bde', '....acf..bde', '...acf...bde', '..gchi...jmn', '.gohi...jmmn', 'gocf.....nn.', 'acf.........'] },
    s_smithy: { pal: { a: '#5b3b31', b: '#94a3b8', c: '#e2e8f0', d: '#8a5a32', e: '#4c3131', f: '#8e8d9f', g: '#51526d', h: '#61657f', i: '#40415a', j: '#373650', m: '#5b6578', n: '#28203b', o: '#3a3448', p: '#2d253e' }, rows: [
      '........abbc', '......aadbbb', '.....addebbb', '..ffffeefggg', '.hcccccccg..', 'ibbbbbbbbbj.', 'mmmmmmmmmmmj', 'jjjnoooonjj.', '..hpoooonh..', '.hbbbbbbbbg.', '.immmmmmmmj.', '..jjjjjjjj..'] },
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
