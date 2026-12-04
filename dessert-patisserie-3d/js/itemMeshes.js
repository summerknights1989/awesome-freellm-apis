import * as THREE from '../vendor/three.module.js';
import { INGREDIENTS, DISHES } from './recipes.js';

// Shared aesthetic materials
const plateMat = new THREE.MeshStandardMaterial({
  color: 0xfdfbf7,
  roughness: 0.18,
  metalness: 0.04,
});
const goldRimMat = new THREE.MeshStandardMaterial({
  color: 0xd4af37,
  roughness: 0.25,
  metalness: 0.85,
});
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0.08,
  metalness: 0.0,
  transmission: 0.72,
  transparent: true,
  opacity: 0.78,
});
const darkCeramicMat = new THREE.MeshStandardMaterial({
  color: 0x2c2523,
  roughness: 0.35,
  metalness: 0.1,
});
const copperMat = new THREE.MeshStandardMaterial({
  color: 0xc87544,
  roughness: 0.28,
  metalness: 0.78,
});

function createPorcelainPlate(radius = 0.22) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.75, 0.024, 28),
    plateMat
  );
  base.position.y = 0.012;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, 0.007, 10, 32),
    goldRimMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.024;
  g.add(rim);
  return g;
}

function addStrawberry(parent, x, y, z, scale = 1) {
  const sg = new THREE.Group();
  const berry = new THREE.Mesh(
    new THREE.ConeGeometry(0.032 * scale, 0.055 * scale, 12),
    new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.32 })
  );
  berry.rotation.x = Math.PI;
  berry.position.y = 0.025 * scale;
  sg.add(berry);

  const leaf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022 * scale, 0.005 * scale, 0.008 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b7a2a, roughness: 0.5 })
  );
  leaf.position.y = 0.052 * scale;
  sg.add(leaf);
  sg.position.set(x, y, z);
  parent.add(sg);
}

function addWhippedSwirl(parent, x, y, z, scale = 1, color = 0xfffdf8) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.38 });
  const g = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.038 * scale, 14, 10), mat);
  b1.scale.y = 0.65;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 12, 10), mat);
  b2.position.y = 0.024 * scale;
  b2.scale.y = 0.75;
  g.add(b2);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018 * scale, 0.028 * scale, 10), mat);
  tip.position.y = 0.046 * scale;
  g.add(tip);
  g.position.set(x, y, z);
  parent.add(g);
}

export function createItemMesh(itemId) {
  const root = new THREE.Group();
  root.userData.itemId = itemId;

  // Check if it is one of the 10 signature dishes
  if (DISHES[itemId]) {
    switch (itemId) {
      case 'strawberry_shortcake': {
        root.add(createPorcelainPlate(0.23));
        const spongeMat = new THREE.MeshStandardMaterial({ color: 0xf3ca7e, roughness: 0.68 });
        const creamLayerMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.35 });

        const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 24), spongeMat);
        s1.position.y = 0.046;
        s1.castShadow = true;
        root.add(s1);

        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.028, 24), creamLayerMat);
        c1.position.y = 0.082;
        root.add(c1);

        const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 24), spongeMat);
        s2.position.y = 0.118;
        s2.castShadow = true;
        root.add(s2);

        const frostTop = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.134, 0.018, 24), creamLayerMat);
        frostTop.position.y = 0.148;
        root.add(frostTop);

        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          addWhippedSwirl(root, Math.cos(ang) * 0.088, 0.165, Math.sin(ang) * 0.088, 0.65);
          addStrawberry(root, Math.cos(ang + 0.5) * 0.085, 0.158, Math.sin(ang + 0.5) * 0.085, 0.72);
        }
        addStrawberry(root, 0, 0.162, 0, 1.05);
        break;
      }

      case 'creme_brulee': {
        root.add(createPorcelainPlate(0.21));
        const ramekin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.135, 0.115, 0.068, 26),
          new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.25 })
        );
        ramekin.position.y = 0.056;
        ramekin.castShadow = true;
        root.add(ramekin);

        const caramelized = new THREE.Mesh(
          new THREE.CylinderGeometry(0.123, 0.123, 0.012, 24),
          new THREE.MeshStandardMaterial({
            color: 0xc26c1d,
            roughness: 0.14,
            metalness: 0.15,
          })
        );
        caramelized.position.y = 0.088;
        root.add(caramelized);

        // Dark amber brulee spots
        for (let i = 0; i < 5; i++) {
          const spot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.028, 0.014, 12),
            new THREE.MeshStandardMaterial({ color: 0x6b2e09, roughness: 0.12 })
          );
          spot.position.set(Math.cos(i * 1.3) * 0.055, 0.089, Math.sin(i * 1.3) * 0.055);
          root.add(spot);
        }
        addStrawberry(root, 0.02, 0.095, 0, 0.75);
        break;
      }

      case 'molten_lava_cake': {
        const slate = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.02, 0.32),
          darkCeramicMat
        );
        slate.position.y = 0.01;
        slate.castShadow = true;
        root.add(slate);

        const cake = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.11, 0.095, 22),
          new THREE.MeshStandardMaterial({ color: 0x2e1710, roughness: 0.72 })
        );
        cake.position.set(-0.065, 0.068, 0);
        cake.castShadow = true;
        root.add(cake);

        // Glossy molten chocolate center + pool
        const lavaTop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.062, 0.062, 0.012, 18),
          new THREE.MeshStandardMaterial({ color: 0x1e0c06, roughness: 0.12, metalness: 0.12 })
        );
        lavaTop.position.set(-0.065, 0.115, 0);
        root.add(lavaTop);

        const lavaSpill = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.09, 0.008, 18),
          new THREE.MeshStandardMaterial({ color: 0x230e07, roughness: 0.1 })
        );
        lavaSpill.position.set(0.01, 0.022, 0.03);
        root.add(lavaSpill);

        // Vanilla gelato scoop next to it
        const gelato = new THREE.Mesh(
          new THREE.SphereGeometry(0.062, 18, 14),
          new THREE.MeshStandardMaterial({ color: 0xfff8dc, roughness: 0.42 })
        );
        gelato.position.set(0.09, 0.062, -0.01);
        gelato.castShadow = true;
        root.add(gelato);
        break;
      }

      case 'classic_tiramisu': {
        root.add(createPorcelainPlate(0.22));
        const spongeMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.65 });
        const creamMat = new THREE.MeshStandardMaterial({ color: 0xfbf2dc, roughness: 0.42 });
        const cocoaMat = new THREE.MeshStandardMaterial({ color: 0x4a2616, roughness: 0.88 });

        const layers = [
          { h: 0.026, mat: spongeMat },
          { h: 0.026, mat: creamMat },
          { h: 0.024, mat: spongeMat },
          { h: 0.028, mat: creamMat },
          { h: 0.01, mat: cocoaMat },
        ];
        let y = 0.024;
        layers.forEach((l) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.19, l.h, 0.15), l.mat);
          box.position.y = y + l.h / 2;
          box.castShadow = true;
          root.add(box);
          y += l.h;
        });

        // Piped mascarpone dollops dusted with cocoa
        for (let x = -0.06; x <= 0.061; x += 0.06) {
          for (let z = -0.04; z <= 0.041; z += 0.08) {
            const d = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), cocoaMat);
            d.position.set(x, y + 0.012, z);
            root.add(d);
          }
        }
        break;
      }

      case 'lemon_meringue_tart': {
        root.add(createPorcelainPlate(0.22));
        const crust = new THREE.Mesh(
          new THREE.CylinderGeometry(0.145, 0.125, 0.042, 24),
          new THREE.MeshStandardMaterial({ color: 0xdba55e, roughness: 0.65 })
        );
        crust.position.y = 0.043;
        crust.castShadow = true;
        root.add(crust);

        const curd = new THREE.Mesh(
          new THREE.CylinderGeometry(0.132, 0.132, 0.014, 24),
          new THREE.MeshStandardMaterial({ color: 0xfbe122, roughness: 0.22 })
        );
        curd.position.y = 0.064;
        root.add(curd);

        // Toasted meringue peaks
        const peakPositions = [
          [0, 0], [0.065, 0], [-0.065, 0], [0, 0.065], [0, -0.065],
          [0.046, 0.046], [-0.046, 0.046], [0.046, -0.046], [-0.046, -0.046]
        ];
        peakPositions.forEach(([px, pz], idx) => {
          addWhippedSwirl(root, px, 0.075, pz, idx === 0 ? 0.95 : 0.72, 0xfff6e5);
          const toastTip = new THREE.Mesh(
            new THREE.SphereGeometry(0.013, 8, 8),
            new THREE.MeshStandardMaterial({ color: 0xc97a2b, roughness: 0.4 })
          );
          toastTip.position.set(px, idx === 0 ? 0.125 : 0.11, pz);
          root.add(toastTip);
        });
        break;
      }

      case 'raspberry_macaron_tower': {
        root.add(createPorcelainPlate(0.22));
        const shellMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.28 });
        const roseAltMat = new THREE.MeshStandardMaterial({ color: 0xe95d8c, roughness: 0.28 });
        const fillMat = new THREE.MeshStandardMaterial({ color: 0xfff5f8, roughness: 0.4 });

        const makeMacaron = (x, y, z, mat, tilt = 0) => {
          const mg = new THREE.Group();
          const top = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.047, 0.018, 18), mat);
          top.position.y = 0.016;
          const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.012, 18), fillMat);
          const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.044, 0.018, 18), mat);
          bot.position.y = -0.016;
          mg.add(top, mid, bot);
          mg.position.set(x, y, z);
          mg.rotation.z = tilt;
          root.add(mg);
        };

        makeMacaron(-0.06, 0.05, 0.04, shellMat, 0.08);
        makeMacaron(0.06, 0.05, 0.04, roseAltMat, -0.08);
        makeMacaron(0, 0.05, -0.055, shellMat, 0.05);
        makeMacaron(-0.03, 0.098, -0.005, roseAltMat, 0.12);
        makeMacaron(0.04, 0.102, 0.005, shellMat, -0.18);
        // Gold leaf accent
        const gold = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), goldRimMat);
        gold.position.set(0.04, 0.132, 0.005);
        root.add(gold);
        break;
      }

      case 'belgian_berry_waffle': {
        root.add(createPorcelainPlate(0.23));
        const waffleMat = new THREE.MeshStandardMaterial({ color: 0xd9923b, roughness: 0.58 });
        const waffle = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.038, 0.18), waffleMat);
        waffle.position.y = 0.043;
        waffle.rotation.y = 0.22;
        waffle.castShadow = true;
        root.add(waffle);

        // Grid ridges
        for (let i = -2; i <= 2; i++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.212, 0.008, 0.01), waffleMat);
          bar.position.set(0, 0.064, i * 0.034);
          bar.rotation.y = 0.22;
          root.add(bar);
        }

        // Ruby berry compote glaze
        const compote = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.085, 0.015, 16),
          new THREE.MeshStandardMaterial({ color: 0x7c163e, roughness: 0.16 })
        );
        compote.position.set(0, 0.068, 0);
        root.add(compote);

        addWhippedSwirl(root, -0.02, 0.078, -0.01, 0.85);
        // Blueberries
        const blueMat = new THREE.MeshStandardMaterial({ color: 0x2d3a8c, roughness: 0.3 });
        [[0.04, 0.03], [0.05, -0.02], [-0.05, 0.04], [0.01, 0.05]].forEach(([bx, bz]) => {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), blueMat);
          b.position.set(bx, 0.08, bz);
          root.add(b);
        });
        break;
      }

      case 'matcha_basque_cheesecake': {
        root.add(createPorcelainPlate(0.22));
        // Caramelized basque exterior ring + vibrant ceremonial matcha interior
        const burntSide = new THREE.Mesh(
          new THREE.CylinderGeometry(0.125, 0.12, 0.088, 26),
          new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65 })
        );
        burntSide.position.y = 0.068;
        burntSide.castShadow = true;
        root.add(burntSide);

        const sunkenCenter = new THREE.Mesh(
          new THREE.CylinderGeometry(0.106, 0.106, 0.014, 24),
          new THREE.MeshStandardMaterial({ color: 0x6ea14b, roughness: 0.35 })
        );
        sunkenCenter.position.y = 0.109;
        root.add(sunkenCenter);

        addWhippedSwirl(root, 0.04, 0.118, 0.02, 0.72);
        break;
      }

      case 'chocolate_eclair': {
        root.add(createPorcelainPlate(0.23));
        const chouxMat = new THREE.MeshStandardMaterial({ color: 0xdca157, roughness: 0.52 });
        const ganacheMat = new THREE.MeshStandardMaterial({
          color: 0x241008,
          roughness: 0.12,
          metalness: 0.1,
        });

        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.17, 12, 18), chouxMat);
        body.rotation.z = Math.PI / 2;
        body.position.y = 0.068;
        body.castShadow = true;
        root.add(body);

        const glaze = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.165, 12, 18), ganacheMat);
        glaze.rotation.z = Math.PI / 2;
        glaze.scale.set(1, 1, 0.55);
        glaze.position.y = 0.095;
        root.add(glaze);

        // Gold leaf + chocolate pearls
        for (let i = -2; i <= 2; i++) {
          const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), goldRimMat);
          pearl.position.set(i * 0.036, 0.12, 0);
          root.add(pearl);
        }
        break;
      }

      case 'affogato_al_caffe': {
        root.add(createPorcelainPlate(0.2));
        // Double-wall coupe glass
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.065, 0.12, 22),
          glassMat
        );
        cup.position.y = 0.084;
        root.add(cup);

        const espressoPool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.082, 0.062, 0.058, 20),
          new THREE.MeshStandardMaterial({ color: 0x2c160c, roughness: 0.15 })
        );
        espressoPool.position.y = 0.056;
        root.add(espressoPool);

        const crema = new THREE.Mesh(
          new THREE.CylinderGeometry(0.083, 0.083, 0.008, 20),
          new THREE.MeshStandardMaterial({ color: 0xb97b45, roughness: 0.35 })
        );
        crema.position.y = 0.086;
        root.add(crema);

        const scoop = new THREE.Mesh(
          new THREE.SphereGeometry(0.052, 18, 14),
          new THREE.MeshStandardMaterial({ color: 0xfff8e3, roughness: 0.4 })
        );
        scoop.position.y = 0.112;
        scoop.castShadow = true;
        root.add(scoop);

        // Crushed toasted almonds on top
        const almMat = new THREE.MeshStandardMaterial({ color: 0xc99c67, roughness: 0.6 });
        for (let i = 0; i < 6; i++) {
          const bit = new THREE.Mesh(new THREE.DodecahedronGeometry(0.009), almMat);
          bit.position.set(Math.cos(i) * 0.025, 0.158, Math.sin(i) * 0.025);
          root.add(bit);
        }
        break;
      }
    }
    return root;
  }

  // Raw & Intermediate Ingredients
  const info = INGREDIENTS[itemId] || { color: 0xffffff, category: 'prep' };

  if (info.category === 'raw') {
    // Stylized artisan ingredient container / fresh produce
    if (itemId === 'strawberries') {
      const punnet = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.075, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xd9b991, roughness: 0.7 })
      );
      punnet.position.y = 0.038;
      root.add(punnet);
      for (let x = -0.05; x <= 0.051; x += 0.05) {
        for (let z = -0.035; z <= 0.036; z += 0.07) {
          addStrawberry(root, x, 0.068, z, 0.85);
        }
      }
    } else if (itemId === 'lemon') {
      const tray = createPorcelainPlate(0.14);
      root.add(tray);
      for (let i = 0; i < 3; i++) {
        const lem = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0xfbe134, roughness: 0.35 })
        );
        lem.scale.set(1.28, 0.95, 0.95);
        lem.position.set((i - 1) * 0.055, 0.055, (i % 2) * 0.03 - 0.015);
        root.add(lem);
      }
    } else if (itemId === 'butter') {
      root.add(createPorcelainPlate(0.15));
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.065, 0.095),
        new THREE.MeshStandardMaterial({ color: 0xf9e076, roughness: 0.35 })
      );
      block.position.y = 0.056;
      root.add(block);
    } else if (itemId === 'chocolate') {
      root.add(createPorcelainPlate(0.15));
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.17, 0.032, 0.11),
        new THREE.MeshStandardMaterial({ color: 0x3b1e12, roughness: 0.28 })
      );
      bar.position.y = 0.04;
      root.add(bar);
    } else if (itemId === 'eggs') {
      const carton = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.045, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xcab596, roughness: 0.85 })
      );
      carton.position.y = 0.022;
      root.add(carton);
      for (let i = 0; i < 4; i++) {
        const egg = new THREE.Mesh(
          new THREE.SphereGeometry(0.032, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0xf7dec0, roughness: 0.4 })
        );
        egg.scale.y = 1.28;
        egg.position.set((i % 2 === 0 ? -0.045 : 0.045), 0.065, i < 2 ? -0.03 : 0.03);
        root.add(egg);
      }
    } else if (itemId === 'cream') {
      const pitcher = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.082, 0.16, 18),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      pitcher.position.y = 0.08;
      root.add(pitcher);
      const milkTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.064, 0.01, 16),
        new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.25 })
      );
      milkTop.position.y = 0.158;
      root.add(milkTop);
    } else {
      // Ceramic jar / canister with colored contents
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.08, 0.125, 20),
        new THREE.MeshStandardMaterial({ color: 0xf7f2eb, roughness: 0.3 })
      );
      jar.position.y = 0.063;
      jar.castShadow = true;
      root.add(jar);

      const content = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.076, 0.025, 18),
        new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.55 })
      );
      content.position.y = 0.12;
      root.add(content);
    }
    return root;
  }

  // Espresso shot
  if (itemId === 'espresso_shot') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.042, 0.075, 18),
      plateMat
    );
    cup.position.y = 0.038;
    root.add(cup);
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.049, 0.049, 0.01, 16),
      new THREE.MeshStandardMaterial({ color: 0x381c0e, roughness: 0.18 })
    );
    liq.position.y = 0.072;
    root.add(liq);
    return root;
  }

  // Whipped cream piping bowl
  if (itemId === 'whipped_cream') {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.07, 0.07, 20),
      plateMat
    );
    bowl.position.y = 0.035;
    root.add(bowl);
    addWhippedSwirl(root, 0, 0.07, 0, 1.35);
    return root;
  }

  // Cooked stovetop saucepan / glaze bowl
  if (info.category === 'cooked') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.072, 20),
      copperMat
    );
    pot.position.y = 0.036;
    pot.castShadow = true;
    root.add(pot);
    const sauce = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.014, 18),
      new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.16 })
    );
    sauce.position.y = 0.068;
    root.add(sauce);
    return root;
  }

  // Baked / Chilled intermediates
  if (info.category === 'baked' || info.category === 'chilled') {
    root.add(createPorcelainPlate(0.18));
    const item = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, 0.065, 22),
      new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.48 })
    );
    item.position.y = 0.055;
    item.castShadow = true;
    root.add(item);
    return root;
  }

  // Default: Stainless / Copper mixing bowl with colored batter
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.078, 0.088, 22),
    new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.25, metalness: 0.72 })
  );
  bowl.position.y = 0.044;
  bowl.castShadow = true;
  root.add(bowl);

  const batter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.112, 0.015, 20),
    new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.32 })
  );
  batter.position.y = 0.082;
  root.add(batter);

  return root;
}
