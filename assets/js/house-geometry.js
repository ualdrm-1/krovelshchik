"use strict";

const houseColors = {
  concrete: 0xc0bab0,
  concreteDark: 0x776d63,
  plaster: 0xe7dfce,
  timber: 0x9c663f,
  timberLight: 0xc68b56,
  timberDark: 0x6b422e,
  roof: 0x2c3540,
  roofEdge: 0x51535a,
  glass: 0x577681,
  glassWarm: 0xd7a477,
  metal: 0x242d34,
  ground: 0x69784c,
  groundEdge: 0x4c503e,
  soil: 0x5a4938,
  trees: 0x365840,
  treesLight: 0x54734f,
  treesDark: 0x294735,
  textiles: 0xabac9e,
  lamp: 0xffe5b8,
};

const houseLayers = (() => {
  const base = [];
  const walls = [];
  const roof = [];

  function box(layer, finish, width, height, depth, x, y, z) {
    layer.push({ kind: "box", finish, width, height, depth, x, y, z });
  }

  function cylinder(top, bottom, height, x, y, z, sides, finish, yaw = 0) {
    base.push({ kind: "cylinder", finish, top, bottom, height, x, y, z, sides, yaw });
  }

  box(base, "groundEdge", 13.8, .34, 9.3, 0, -.34, 0);
  box(base, "ground", 13.85, .16, 9.35, 0, -.12, 0);
  box(base, "concreteDark", 10.8, .34, 6.15, 0, .13, -.12);
  box(base, "concrete", 10.98, .15, 6.3, 0, .34, -.12);
  box(base, "timberDark", 8.45, .08, 1.85, .48, .44, 2.21);
  for (let index = 0; index < 38; index++) {
    const x = -3.62 + index * .221;
    box(base, index % 3 === 0 ? "timber" : "timberLight", .212, .045, 1.9, x, .5, 2.2);
  }
  box(base, "concrete", 4.6, .1, .48, .47, .29, 3.26);
  box(base, "concreteDark", 3.8, .07, .47, .47, .16, 3.68);
  for (const [x, z, width] of [[.53, 4.1, 2.5], [.53, 4.48, 2.5], [-5.83, 1.55, .74], [-5.83, 2.12, .74], [-5.67, 2.69, .82], [-5.43, 3.25, .98]]) {
    box(base, "concrete", width, .065, .31, x, .008, z);
  }
  for (const x of [-1.06, 2.29]) {
    box(base, "metal", .11, .37, .11, x, .15, 4.23);
    box(base, "lamp", .087, .095, .116, x, .27, 4.23);
    box(base, "metal", .14, .033, .14, x, .365, 4.23);
  }
  for (const x of [3.18, 4.2]) {
    box(base, "metal", .63, .19, .61, x, .62, 2.35);
    box(base, "textiles", .62, .11, .59, x, .76, 2.35);
    box(base, "textiles", .62, .34, .12, x, .92, 2.05);
  }
  box(base, "timberLight", .55, .085, .46, 3.7, .91, 2.83);
  box(base, "metal", .07, .34, .07, 3.7, .69, 2.83);

  box(walls, "plaster", 7.75, 2.9, .22, .97, 1.91, -2.63);
  box(walls, "plaster", .22, 2.9, 3.87, 4.87, 1.91, -.64);
  box(walls, "plaster", .2, 2.86, 3.87, -2.89, 1.89, -.64);
  box(walls, "timberDark", 2.58, 2.43, 4.65, -4.13, 1.68, -.23);
  for (let index = 0; index < 25; index++) {
    const z = -2.49 + index * .189;
    box(walls, index % 4 === 0 ? "timberLight" : "timber", .08, 2.4, .177, -5.45, 1.68, z);
  }
  for (let index = 0; index < 13; index++) {
    const x = -5.35 + index * .2;
    box(walls, index % 4 === 0 ? "timberLight" : "timber", .185, 2.42, .08, x, 1.68, 2.15);
  }
  box(walls, "metal", 1.26, 2.17, .085, -4.15, 1.57, 2.2);
  box(walls, "timberDark", 1.07, 2.02, .09, -4.15, 1.54, 2.24);
  box(walls, "roofEdge", .035, .25, .09, -3.76, 1.46, 2.31);

  box(walls, "plaster", 7.78, .43, .25, .99, 3.09, 1.3);
  for (const x of [-2.76, .12, 4.76]) {
    box(walls, "plaster", .3, 2.5, .24, x, 1.71, 1.31);
  }
  for (const [x, width, material] of [[-1.31, 2.54, "glass"], [2.45, 4.35, "glassWarm"]]) {
    box(walls, "metal", width, 2.37, .09, x, 1.63, 1.36);
    box(walls, material, width - .13, 2.22, .08, x, 1.63, 1.42);
    for (const part of [-.25, 0, .25]) {
      box(walls, "metal", .048, 2.27, .12, x + part * width, 1.63, 1.46);
    }
    box(walls, "metal", width, .05, .12, x, 2.48, 1.47);
  }
  box(walls, "metal", .09, 1.64, 1.72, 4.99, 1.97, -.8);
  box(walls, "glass", .092, 1.51, 1.58, 5.04, 1.97, -.8);
  box(walls, "metal", .12, 1.57, .05, 5.09, 1.97, -.8);
  for (const [x, width] of [[-.78, 1.66], [2.76, 2.3]]) {
    box(walls, "metal", width, 1.32, .095, x, 2.03, -2.78);
    box(walls, "glass", width - .13, 1.2, .088, x, 2.03, -2.82);
    box(walls, "metal", .048, 1.19, .095, x, 2.03, -2.86);
  }
  for (const x of [.53, 4.69]) box(walls, "metal", .12, 2.51, .12, x, 1.74, 2.76);
  for (const x of [-2.73, 4.76]) {
    box(walls, "metal", .13, .29, .105, x, 2.34, 1.5);
    box(walls, "lamp", .1, .079, .11, x, 2.31, 1.52);
  }

  box(walls, "concrete", 7.44, .1, 3.63, 1.02, .51, -.68);
  box(walls, "textiles", 2.45, .42, 1.05, 1.44, .82, -1.61);
  box(walls, "textiles", 2.45, .41, .24, 1.44, 1.07, -2.05);
  box(walls, "timberLight", 1.52, .13, .87, 1.37, .78, -.31);
  box(walls, "metal", .96, .22, .5, 1.37, .62, -.31);

  box(roof, "timberLight", 8.14, .11, 4.55, 1.03, 3.39, -.72);
  box(roof, "roof", 8.35, .28, 4.72, 1.03, 3.56, -.72);
  box(roof, "roofEdge", 8.38, .055, 4.75, 1.03, 3.71, -.72);
  box(roof, "roof", 2.98, .23, 5.02, -4.22, 2.97, -.25);
  box(roof, "roofEdge", 3.03, .047, 5.08, -4.22, 3.105, -.25);
  box(roof, "timberLight", 4.75, .10, 2.02, 2.59, 2.98, 2.28);
  box(roof, "roof", 4.9, .23, 2.12, 2.59, 3.12, 2.28);
  box(roof, "roofEdge", 4.93, .046, 2.15, 2.59, 3.25, 2.28);
  for (let index = 0; index < 12; index++) {
    box(roof, "roof", .023, .019, 4.61, -2.8 + index * .69, 3.746, -.72);
  }

  function pine(x, z, height) {
    cylinder(.04, .095, height * .75, x, height * .355, z, 9, "timberDark");
    const crowns = [
      [.42, .226, .41, -.025, "treesDark"], [.54, .203, .43, .022, "trees"],
      [.65, .169, .39, -.012, "trees"], [.75, .138, .35, .014, "treesLight"],
      [.85, .099, .29, 0, "trees"],
    ];
    for (const [y, radius, size, shift, finish] of crowns) {
      cylinder(height * .014, height * radius, height * size,
        x + shift * height, height * y, z + shift * height, 10, finish, x * .41 + y);
    }
  }
  pine(-5.94, -3.51, 3.79);
  pine(-4.64, -3.79, 2.78);
  pine(5.94, -3.52, 3.44);
  pine(5.8, -.65, 2.31);

  for (const [x, z] of [[-5.59, 3.91], [4.83, 3.81], [6.15, 2.26]]) {
    cylinder(.43, .46, .065, x, .004, z, 12, "soil");
    for (let i = 0; i < 5; i++) {
      const phase = i * 2.4 + x;
      const length = .18 + (i % 3) * .075;
      cylinder(.025, .101, length, x + Math.cos(phase) * .21, length / 2, z + Math.sin(phase) * .21,
        6, i % 2 === 0 ? "treesLight" : "trees", phase);
    }
  }
  return [base, walls, roof];
})();
