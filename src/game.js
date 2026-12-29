import * as THREE from 'three';

const canvas = document.querySelector('#game');
const overlay = document.querySelector('#overlay');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const coffeeEl = document.querySelector('#coffee');
const districtEl = document.querySelector('#district');
const startButton = document.querySelector('#start');
const bestKey = 'bengaluru-rush-best';
const best = Number(localStorage.getItem(bestKey) || 0);
bestEl.innerHTML = `${best} <em>m</em>`;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#7a7074');
scene.fog = new THREE.FogExp2('#a17d6d', .0105);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 260);
camera.position.set(0, 7.4, 12.5);
camera.lookAt(0, 1.2, -20);

scene.add(new THREE.HemisphereLight(0xc2d6ec, 0x392c25, 2.0));
const sun = new THREE.DirectionalLight(0xffc99b, 3.2);
sun.position.set(-22, 34, -38);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
sun.shadow.camera.top = 28; sun.shadow.camera.bottom = -28;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 105;
sun.shadow.bias = -.0005;
scene.add(sun);
const warmFill = new THREE.PointLight(0xffa66e, 34, 62, 2);
warmFill.position.set(11, 9, -36); scene.add(warmFill);
const coolFill = new THREE.PointLight(0x4b83aa, 18, 56, 2);
coolFill.position.set(-13, 8, -54); scene.add(coolFill);

const mat = (color, roughness = .76, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const asphalt = mat('#353a3d', .92), curb = mat('#b1a28a'), sidewalk = mat('#786f63', .93);
const whiteLine = mat('#ddd2b5', .6, .1), tireMat = mat('#141718', .95), glass = mat('#18272a', .23, .3, { emissive: '#101c1f', emissiveIntensity: .25 });
const road = new THREE.Mesh(new THREE.PlaneGeometry(20, 260), asphalt);
road.rotation.x = -Math.PI / 2; road.position.set(0, -.15, -103); road.receiveShadow = true; scene.add(road);
for (const side of [-1, 1]) {
  const walk = new THREE.Mesh(new THREE.BoxGeometry(7, .32, 260), sidewalk);
  walk.position.set(side * 13.4, -.06, -103); walk.receiveShadow = true; scene.add(walk);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(.36, .38, 260), curb);
  edge.position.set(side * 10.15, .02, -103); scene.add(edge);
}
// Fine flecks and repairs keep the asphalt from reading as a flat grey plane.
let seed = 714;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const roadNoise = new THREE.Group(); scene.add(roadNoise);
for (let i = 0; i < 260; i++) {
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(.12 + rand() * .42, .08 + rand() * .5), mat(rand() > .5 ? '#414447' : '#2e3335', .98));
  patch.rotation.x = -Math.PI / 2; patch.position.set((rand() - .5) * 19, -.138, 16 - rand() * 230); roadNoise.add(patch);
}
const laneDashes = [];
for (const x of [-3.25, 3.25]) for (let i = 0; i < 32; i++) {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(.11, .025, 4.1), whiteLine);
  dash.position.set(x, -.015, 12 - i * 7.5); scene.add(dash); laneDashes.push(dash);
}
const farSun = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: '#f6bb89' }));
farSun.position.set(42, 32, -175); scene.add(farSun);

const districtNames = [
  ['KR MARKET', 'FLOWERS · FRUIT · BENGALURU', '#db6d4c'],
  ['COMMERCIAL STREET', 'COMMERCIAL STREET · BENGALURU', '#d9964f'],
  ['RUSSELL MARKET', 'RUSSELL MARKET · SHIVAJINAGAR', '#b46143'],
  ['CHICKPET', 'CHICKPET · TEXTILES & SPICE', '#b77c4c'],
  ['MG ROAD', 'MAHATMA GANDHI ROAD', '#51766d'],
  ['JAYANAGAR', 'JAYANAGAR 4TH BLOCK', '#a56850']
];
const shopColors = ['#6c473b', '#65543e', '#38514e', '#765244', '#485c52', '#6b6253'];
const streetGroups = [];
const shopMaterials = [];
const signTextures = [];
function signTexture(text, color) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#18201e'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = color; g.fillRect(0, 0, 12, c.height); g.fillRect(c.width - 12, 0, 12, c.height);
  g.fillStyle = '#fff1ce'; g.font = 'bold 46px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 320, 65, 580);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; signTextures.push(tex); return tex;
}
function shopBlock(side, index) {
  const root = new THREE.Group(); root.position.set(side * 14.1, 0, -20 - index * 38); scene.add(root); streetGroups.push(root);
  const width = 8.6 + rand() * 3.3, height = 8 + rand() * 7, depth = 30 + rand() * 7;
  const shell = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat(shopColors[(index + (side > 0 ? 2 : 0)) % shopColors.length]));
  shell.position.set(side * .1, height / 2 - .16, 0); shell.castShadow = true; shell.receiveShadow = true; root.add(shell);
  const floors = Math.max(2, Math.floor(height / 3));
  const faceX = -side * (width / 2 + .08);
  for (let f = 0; f < floors; f++) for (let k = 0; k < 4; k++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(.11, .95, 1.1 + rand() * .5), glass);
    win.position.set(faceX, 2.4 + f * 2.45, -depth * .36 + k * depth * .24); root.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(.24, .12, 1.56), mat('#84705c'));
    sill.position.set(faceX - side * .08, win.position.y - .57, win.position.z); root.add(sill);
  }
  const shop = new THREE.Mesh(new THREE.BoxGeometry(.18, 2.35, width * .88), mat('#221e1a'));
  shop.position.set(faceX, 1.25, 0); root.add(shop);
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.68, width * .36), mat('#8f8879', .86, .22));
  shutter.position.set(faceX - side * .11, 1.22, -width * .25); root.add(shutter);
  for (let y = .52; y < 1.95; y += .2) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(.04, .035, width * .35), mat('#5e5a50'));
    rib.position.set(shutter.position.x - side * .05, y, shutter.position.z); root.add(rib);
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(width * .93, 1.02), new THREE.MeshBasicMaterial({ map: signTexture(districtNames[index % districtNames.length][1], districtNames[index % districtNames.length][2]) }));
  board.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  board.position.set(faceX - side * .15, 3.25, 0); root.add(board);
  const awningX = -side * (width / 2 + 1.02);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.1, .22, width * .94), mat(districtNames[index % districtNames.length][2], .8));
  awning.position.set(awningX, 2.55, 0); awning.castShadow = true; root.add(awning);
  for (let s = 0; s < 5; s++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, .025, width * .188), mat(s % 2 ? '#f2dab0' : districtNames[index % districtNames.length][2]));
    stripe.position.set(awningX, 2.68, -width * .376 + s * width * .188); root.add(stripe);
  }
  // Crates and flower baskets outside market shops.
  for (let k = 0; k < 3; k++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(.9, .62 + rand() * .25, .8), mat(['#9c6a37', '#ad493e', '#55774d'][k]));
    crate.position.set(-side * (width / 2 + 1.55), .38, -width * .25 + k * width * .25); root.add(crate);
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(.12, 9, 7), mat(['#dfb34d', '#c24838', '#629249'][k]));
    fruit.position.set(crate.position.x, .82, crate.position.z); root.add(fruit);
  }
  const lamp = new THREE.PointLight('#ffbb78', 8, 14, 2); lamp.position.set(-side * (width / 2 + 1.4), 3.8, 0); root.add(lamp);
  // Short overhead power lines, common above the older market streets.
  for (let z of [-10, 4, 18]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 17, 5), mat('#252525', .8, .2));
    cable.position.set(0, height + 2.6, z); cable.rotation.z = Math.PI / 2; root.add(cable);
  }
}
for (let i = 0; i < 8; i++) for (const side of [-1, 1]) shopBlock(side, i);

// Distant apartment towers and tree silhouettes anchor the route as Bengaluru.
const skyline = new THREE.Group(); scene.add(skyline);
for (let i = 0; i < 34; i++) {
  const x = (rand() - .5) * 150, height = 18 + rand() * 48;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(4 + rand() * 8, height, 5 + rand() * 6), mat(i % 3 ? '#625d5b' : '#7b685b'));
  tower.position.set(x, height / 2 - 2, -180 - rand() * 110); skyline.add(tower);
  for (let f = 1; f < height / 5; f++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.6, .07, .1), mat('#f5bd7b', .4, .1, { emissive: '#c47743', emissiveIntensity: rand() * .5 }));
    win.position.set(x, f * 5, tower.position.z + 2.54); skyline.add(win);
  }
}
function makeTree() {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16, .25, 3.6, 7), mat('#694634')); trunk.position.y = 1.8; tree.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.75 + rand() * .45, 9, 7), mat(['#3d5e47', '#496b50', '#576f4a'][i % 3]));
    leaf.position.set((rand() - .5) * 1.7, 3.3 + rand() * 1.8, (rand() - .5) * 1.5); tree.add(leaf);
  }
  return tree;
}
const trees = [];
for (let side of [-1, 1]) for (let i = 0; i < 11; i++) {
  const tree = makeTree(); tree.position.set(side * (19 + rand() * 3), 0, -15 - i * 23); scene.add(tree); trees.push(tree);
}

function box(parent, w, h, d, material, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function wheel(parent, x, y, z, radius, width) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
  mesh.rotation.z = Math.PI / 2; mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function human(parent, x, z, shirt = '#406a68', size = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(size); parent.add(g);
  const skin = mat('#a97758'), cloth = mat(shirt), pants = mat('#292c2c');
  const legA = box(g, .22, .66, .24, pants, -.14, .48, 0), legB = box(g, .22, .66, .24, pants, .14, .48, 0);
  box(g, .68, .76, .38, cloth, 0, 1.28, 0);
  const armA = box(g, .19, .73, .2, skin, -.45, 1.26, .04), armB = box(g, .19, .73, .2, skin, .45, 1.26, .04);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 10), skin); head.position.set(0, 1.88, 0); g.add(head);
  return { group: g, armA, armB, legA, legB };
}
function buildScooter() {
  const g = new THREE.Group();
  const body = mat('#a4c753', .32, .28), trim = mat('#d8dfc0', .28, .38), metal = mat('#a9a79f', .32, .7), seat = mat('#242523', .8);
  wheel(g, 0, .55, -.82, .48, .25); wheel(g, 0, .55, .88, .48, .25);
  box(g, .9, .36, 1.28, body, 0, .83, .12);
  box(g, .54, .78, .3, body, 0, 1.26, -.78);
  box(g, .66, .18, .65, seat, 0, 1.2, .57);
  box(g, .2, .2, .32, trim, 0, .9, -1.02);
  const light = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff0bd', emissive: '#ffd38a', emissiveIntensity: 3 })); light.position.set(0, 1.18, -1.13); g.add(light);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1.2, 8), metal); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.75, -.83); g.add(bar);
  const rider = new THREE.Group(); g.add(rider); rider.position.set(0, 0, .12);
  const jacket = mat('#333a38'), jeans = mat('#292b2b'), skin = mat('#ac8065'), helmet = mat('#222b2d', .28, .35);
  const torso = box(rider, .72, .88, .42, jacket, 0, 2.0, -.05);
  box(rider, .26, .69, .28, jeans, -.22, 1.25, .32); box(rider, .26, .69, .28, jeans, .22, 1.25, .32);
  const arms = new THREE.Group(); rider.add(arms);
  const arm1 = box(arms, .18, .72, .19, jacket, -.44, 1.87, -.36); arm1.rotation.z = -.48;
  const arm2 = box(arms, .18, .72, .19, jacket, .44, 1.87, -.36); arm2.rotation.z = .48;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.29, 16, 12), skin); head.position.set(0, 2.66, -.13); rider.add(head);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 12), helmet); lid.scale.set(1, .8, 1.12); lid.position.set(0, 2.79, -.15); rider.add(lid);
  const visor = box(rider, .48, .1, .14, glass, 0, 2.67, -.39, false);
  g.userData.rider = rider; g.userData.torso = torso; g.userData.visor = visor;
  g.position.set(0, 0, 2.1); scene.add(g); return g;
}
const player = buildScooter();

function buildVehicle(type, color) {
  const g = new THREE.Group();
  const paint = mat(color, type === 'auto' ? .52 : .3, type === 'bus' ? .28 : .36);
  const dark = mat('#161d1e', .35, .25), tire = tireMat;
  const wheelX = type === 'bus' ? 2.15 : type === 'auto' ? 1.35 : 1.42;
  const length = type === 'bus' ? 10.4 : type === 'auto' ? 4.2 : 4.8;
  const width = type === 'bus' ? 4.7 : type === 'auto' ? 2.8 : 3.0;
  if (type === 'bus') {
    box(g, width, 3.8, length, paint, 0, 2.08, 0);
    box(g, width * .85, 1.28, .15, dark, 0, 3.3, length / 2 + .09, false);
    box(g, width * .72, .48, .12, mat('#b57a4f'), 0, 1.12, length / 2 + .09, false);
    for (let x of [-1.4, 0, 1.4]) box(g, 1.1, 1.44, .08, glass, x, 2.75, length / 2 + .1, false);
    box(g, 1.7, .16, .08, mat('#d6c9a9'), 0, 1.37, length / 2 + .15, false);
    for (let x of [-1.86, 1.86]) { wheel(g, x, .87, -3.35, .72, .34); wheel(g, x, .87, 3.05, .72, .34); }
    box(g, .4, .23, .1, mat('#ffd593', .3, 0, { emissive: '#ff9347', emissiveIntensity: 2 }), -1.75, .74, length / 2 + .16, false);
    box(g, .4, .23, .1, mat('#ffd593', .3, 0, { emissive: '#ff9347', emissiveIntensity: 2 }), 1.75, .74, length / 2 + .16, false);
  } else if (type === 'auto') {
    box(g, width, 1.55, length, mat('#242522'), 0, 1.05, 0);
    box(g, width * .95, 1.22, 3.15, paint, 0, 2.04, -.25);
    box(g, width * .78, .92, .12, glass, 0, 2.1, 1.38, false);
    box(g, width * .65, .78, .12, glass, 0, 2.1, -1.88, false);
    box(g, width + .2, .16, 1.35, paint, 0, 2.72, -.22);
    wheel(g, -1.28, .52, 1.45, .44, .25); wheel(g, 1.28, .52, 1.45, .44, .25); wheel(g, -1.28, .52, -1.4, .44, .25); wheel(g, 1.28, .52, -1.4, .44, .25);
    box(g, .42, .22, .08, mat('#fff0c5', .3, 0, { emissive: '#ffe6a4', emissiveIntensity: 2 }), -.82, .8, -2.1, false);
    box(g, .42, .22, .08, mat('#fff0c5', .3, 0, { emissive: '#ffe6a4', emissiveIntensity: 2 }), .82, .8, -2.1, false);
    box(g, .4, .22, .08, mat('#cb3935', .3, 0, { emissive: '#ef403b', emissiveIntensity: 2 }), -.85, .82, 2.12, false);
    box(g, .4, .22, .08, mat('#cb3935', .3, 0, { emissive: '#ef403b', emissiveIntensity: 2 }), .85, .82, 2.12, false);
  } else {
    box(g, width, 1.24, length, paint, 0, 1.0, 0);
    box(g, width * .78, .92, 2.5, paint, 0, 1.95, -.13);
    box(g, width * .7, .68, .12, glass, 0, 2.0, 1.14, false);
    box(g, width * .7, .68, .12, glass, 0, 2.0, -1.42, false);
    box(g, width * .55, .13, .06, mat('#778184', .25, .75), 0, 1.44, 2.39, false);
    for (let x of [-1.27, 1.27]) { wheel(g, x, .54, -1.5, .49, .28); wheel(g, x, .54, 1.46, .49, .28); }
    for (let x of [-.93, .93]) {
      box(g, .42, .19, .08, mat('#d9e3df', .25, 0, { emissive: '#dcecff', emissiveIntensity: 2.4 }), x, .79, -2.43, false);
      box(g, .38, .19, .08, mat('#c73636', .26, 0, { emissive: '#f03937', emissiveIntensity: 2 }), x, .79, 2.43, false);
    }
  }
  g.userData.type = type; g.userData.length = length; g.userData.lane = 1; scene.add(g); return g;
}

function marketCart(z, side) {
  const g = new THREE.Group(); g.position.set(side * 10.7, 0, z); scene.add(g); streetGroups.push(g);
  box(g, 2.6, .82, 1.8, mat('#855c36'), 0, .68, 0);
  box(g, 2.8, .12, 2.0, mat('#d6a847'), 0, 1.17, 0);
  for (let i = 0; i < 11; i++) {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), mat(['#c34c39', '#e0a941', '#678a46'][i % 3]));
    fruit.position.set((rand() - .5) * 2.2, 1.42, (rand() - .5) * 1.45); g.add(fruit);
  }
  for (let x of [-.9, .9]) { const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .12, 12), tireMat); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, .3, .73); g.add(wheel); }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3, .12, 2.6), mat('#c65340')); canopy.position.set(0, 2.55, 0); g.add(canopy);
  for (let x = -1.2; x <= 1.21; x += .6) box(g, .32, .11, 2.58, mat(Math.floor((x + 2) * 4) % 2 ? '#f1d6a2' : '#c65340'), x, 2.62, 0);
  return g;
}
for (let i = 0; i < 7; i++) for (let side of [-1, 1]) marketCart(-11 - i * 37, side);

// Lamp posts, warm pools of light and animated pedestrians animate each block.
const lamps = [];
const pedestrians = [];
for (let i = 0; i < 10; i++) for (const side of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(side * 10.7, 0, -9 - i * 23); scene.add(g); streetGroups.push(g); lamps.push(g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, 6, 7), mat('#262927', .42, .55)); pole.position.y = 3; g.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, 1.8, 6), mat('#262927', .42, .55)); arm.rotation.z = Math.PI / 2; arm.position.set(-side * .82, 5.75, 0); g.add(arm);
  const bulb = new THREE.PointLight('#ffc17f', 18, 16, 2); bulb.position.set(-side * 1.55, 5.62, 0); g.add(bulb);
  const cover = new THREE.Mesh(new THREE.SphereGeometry(.19, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffcf91' })); cover.position.copy(bulb.position); g.add(cover);
  const npc = human(g, -side * 1.2, 1.3, ['#537261', '#a96647', '#566c82', '#a58a53'][i % 4], .85 + rand() * .25); pedestrians.push(npc);
}
// A couple of distant, non-graphic arguments live on the footpath, outside the riding lanes.
const scuffles = [];
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); g.position.set(i % 2 ? -8.9 : 8.9, 0, -65 - i * 63); scene.add(g); streetGroups.push(g);
  const a = human(g, -.48, 0, '#497378', .9), b = human(g, .5, 0, '#9a5a44', .9); a.group.rotation.y = Math.PI / 2; b.group.rotation.y = -Math.PI / 2; scuffles.push([a, b]);
}

const vehicles = [];
const palette = ['#a64534', '#405a69', '#a18d64', '#45634e', '#666576', '#b16e48', '#3b4145'];
let coffeePickups = [];
function coffeeCup(lane, z) {
  const g = new THREE.Group(); g.position.set([-6.4, 0, 6.4][lane], .5, z); scene.add(g);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.25, .31, .55, 14), mat('#d2a56d')); cup.position.y = .42; g.add(cup);
  const drink = new THREE.Mesh(new THREE.CylinderGeometry(.225, .225, .035, 14), mat('#4c2414')); drink.position.y = .71; g.add(drink);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.255, .035, 7, 16), mat('#f1d9ad')); rim.rotation.x = Math.PI / 2; rim.position.y = .71; g.add(rim);
  const glow = new THREE.PointLight('#ffb85f', 4, 4); glow.position.y = 1.2; g.add(glow); scene.add(g); coffeePickups.push(g);
}
function spawnTraffic() {
  const roll = Math.random(), type = roll < .15 ? 'coffee' : roll < .31 ? 'bus' : roll < .57 ? 'auto' : 'car';
  const lane = Math.floor(Math.random() * 3), x = [-6.4, 0, 6.4][lane], z = -148;
  if (type === 'coffee') { coffeeCup(lane, z); return; }
  const v = buildVehicle(type, palette[Math.floor(Math.random() * palette.length)]); v.position.set(x, 0, z); v.userData.lane = lane; v.userData.speed = 10 + Math.random() * 10; vehicles.push(v);
}

let playing = false, last = 0, elapsed = 0, distance = 0, coffees = 0, lane = 1, playerX = 0, spawnIn = 1, trafficSpeed = 1, boostUntil = 0;
const districtKeys = ['KR MARKET', 'COMMERCIAL ST', 'RUSSELL MARKET', 'CHICKPET', 'MG ROAD', 'JAYANAGAR'];
function resize() { const r = canvas.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.fov = r.width < 620 ? 61 : 55; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(canvas); resize();
function setLocation() { const d = Math.floor(elapsed / 22) % districtNames.length; districtEl.textContent = `${districtKeys[d]} · BENGALURU`; }
function cleanObjects() {
  for (let i = vehicles.length - 1; i >= 0; i--) if (vehicles[i].position.z > 22) { scene.remove(vehicles[i]); vehicles.splice(i, 1); }
  for (let i = coffeePickups.length - 1; i >= 0; i--) if (coffeePickups[i].position.z > 22) { scene.remove(coffeePickups[i]); coffeePickups.splice(i, 1); }
}
function resetWorld() {
  for (const v of vehicles) scene.remove(v); vehicles.length = 0;
  for (const c of coffeePickups) scene.remove(c); coffeePickups.length = 0;
  for (let i = 0; i < streetGroups.length; i++) streetGroups[i].position.z = -20 - (i % 8) * 38;
  for (let i = 0; i < trees.length; i++) trees[i].position.z = -15 - (i % 11) * 23;
  for (let i = 0; i < laneDashes.length; i++) laneDashes[i].position.z = 12 - (i % 32) * 7.5;
}
function gameOver() {
  playing = false;
  const oldBest = Number(localStorage.getItem(bestKey) || 0), newBest = Math.max(oldBest, Math.floor(distance));
  localStorage.setItem(bestKey, newBest); bestEl.innerHTML = `${newBest} <em>m</em>`;
  document.querySelector('#face').textContent = '🫖';
  document.querySelector('#title').textContent = 'One more filter coffee?';
  document.querySelector('#message').textContent = `You rode ${Math.floor(distance)} metres and collected ${coffees} cup${coffees === 1 ? '' : 's'} of filter coffee. The city is still wide awake.`;
  startButton.textContent = 'Ride again  →'; overlay.classList.remove('hidden');
}
function frame(t) {
  const dt = Math.min((t - last) / 1000, .045); last = t;
  if (playing) {
    elapsed += dt; trafficSpeed = 1 + Math.min(elapsed / 100, 1.0);
    const boost = keys.ArrowUp || keys.w || keys.W;
    distance += dt * (18 + trafficSpeed * 4 + (boost ? 20 : 0)); scoreEl.textContent = Math.floor(distance);
    if (boost) boostUntil = t + 300;
    spawnIn -= dt; if (spawnIn <= 0) { spawnTraffic(); spawnIn = Math.max(.62, 1.38 - elapsed * .004) + Math.random() * .35; }
    if (keys.ArrowLeft || keys.a || keys.A) lane = Math.max(0, lane - dt * 2.7);
    if (keys.ArrowRight || keys.d || keys.D) lane = Math.min(2, lane + dt * 2.7);
    const targetX = [-6.4, 0, 6.4][lane]; playerX += (targetX - playerX) * Math.min(1, dt * 9);
    player.position.x = playerX; player.rotation.z = THREE.MathUtils.clamp((targetX - playerX) * -.055, -.17, .17);
    player.userData.rider.rotation.z = player.rotation.z * .48;
    const travel = dt * (17 + trafficSpeed * 5 + (boost ? 9 : 0));
    for (const group of streetGroups) { group.position.z += travel; if (group.position.z > 30) group.position.z -= 304; }
    for (const tree of trees) { tree.position.z += travel; if (tree.position.z > 24) tree.position.z -= 253; }
    for (const dash of laneDashes) { dash.position.z += travel; if (dash.position.z > 18) dash.position.z -= 240; }
    for (const v of vehicles) {
      v.position.z += dt * (v.userData.speed + trafficSpeed * 4 + (boost ? 6 : 0));
      if (Math.abs(v.position.z - player.position.z) < (v.userData.length * .46 + 1.2) && Math.abs(v.position.x - player.position.x) < (v.userData.type === 'bus' ? 2.75 : 2.05)) { gameOver(); break; }
    }
    for (let i = coffeePickups.length - 1; i >= 0; i--) {
      const c = coffeePickups[i]; c.position.z += dt * (23 + trafficSpeed * 4); c.rotation.y += dt * 1.1;
      if (Math.abs(c.position.z - player.position.z) < 2.5 && Math.abs(c.position.x - player.position.x) < 2) {
        scene.remove(c); coffeePickups.splice(i, 1); coffees++; coffeeEl.textContent = coffees; distance += 80;
      }
    }
    for (let i = 0; i < pedestrians.length; i++) { pedestrians[i].group.position.x += Math.sin(elapsed * 1.5 + i) * dt * .12; pedestrians[i].legA.rotation.x = Math.sin(elapsed * 3 + i) * .12; pedestrians[i].legB.rotation.x = -pedestrians[i].legA.rotation.x; }
    for (const [i, pair] of scuffles.entries()) { const swing = Math.sin(elapsed * 5 + i) * .62; pair[0].armB.rotation.z = swing; pair[1].armA.rotation.z = -swing; pair[0].group.position.x = -.55 + Math.sin(elapsed * 1.4 + i) * .08; pair[1].group.position.x = .55 - Math.sin(elapsed * 1.4 + i) * .08; }
    setLocation(); cleanObjects();
  }
  camera.position.x += (playerX * .34 - camera.position.x) * Math.min(1, dt * 2.2);
  camera.lookAt(playerX * .2, 1.15, -19);
  renderer.render(scene, camera); requestAnimationFrame(frame);
}
const keys = Object.create(null);
startButton.addEventListener('click', () => {
  lane = 1; playerX = 0; player.position.x = 0; distance = 0; coffees = 0; elapsed = 0; spawnIn = .6;
  scoreEl.textContent = '0'; coffeeEl.textContent = '0'; resetWorld(); playing = true; last = performance.now(); overlay.classList.add('hidden');
});
window.addEventListener('keydown', e => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) e.preventDefault(); keys[e.key] = true; if (!playing && (e.key === 'Enter' || e.key === ' ')) startButton.click(); });
window.addEventListener('keyup', e => { keys[e.key] = false; });
for (const [id, key] of [['left', 'ArrowLeft'], ['right', 'ArrowRight']]) {
  const button = document.querySelector(`#${id}`);
  button.addEventListener('pointerdown', e => { e.preventDefault(); button.setPointerCapture(e.pointerId); keys[key] = true; });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(event, () => { keys[key] = false; });
}
setLocation(); requestAnimationFrame(frame);
