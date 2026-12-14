import * as THREE from "three";
import { CAMPSITE } from "./config.js";
import { createTexturedMaterial } from "./materials.js";
import { createClothesline } from "./clothesline.js";
import { createRadio } from "./radio.js";

/**
 * Campsite seating and decorations
 *
 * @Author Laura Salamanca
 */

const BENCH_RADIUS = 0.3;
const BENCH_LENGTH = 2.8;

const STUMP_RADIUS = 0.32;
const STUMP_HEIGHT = 0.55;

const SEATING_DISTANCE = 3.2;

const TENT_WIDTH = 3;
const TENT_HEIGHT = 2.2;
const TENT_LENGTH = 4;

const FABRIC_REPEAT = 2;

const FIREWOOD_RADIUS = 0.18;
const FIREWOOD_LENGTH = 1.4;
const FIREWOOD_ROWS = 3;

const LANTERN_RADIUS = 0.18;
const LANTERN_HEIGHT = 0.65;

const LANTERN_LIGHT_COLOR = 0xffbb66;
const LANTERN_LIGHT_INTENSITY = 3;
const LANTERN_LIGHT_DISTANCE = 5;

/**
 * Creates a horizontal log for seating.
 *
 * @param {Array} materials - Bark and cut wood materials
 * @returns {THREE.Mesh} The log bench
 */
function createLogBench(materials) {
  const geometry = new THREE.CylinderGeometry(
    BENCH_RADIUS,
    BENCH_RADIUS,
    BENCH_LENGTH,
    24,
  );

  const bench = new THREE.Mesh(geometry, materials);

  // Rotate the cylinder horizontally
  bench.rotation.x = Math.PI / 2;

  bench.castShadow = true;
  bench.receiveShadow = true;

  bench.userData.collider = {
    type: "rectangle",
    halfWidth: BENCH_RADIUS,
    halfLength: BENCH_LENGTH / 2,
  };

  bench.userData.isSeat = true;
  bench.userData.seatHeight = BENCH_RADIUS;

  return bench;
}

/**
 * Creates a vertical tree stump for seating.
 *
 * @param {Array} materials - Bark and cut wood materials
 * @returns {THREE.Mesh} The stump seat
 */
function createStump(materials) {
  const geometry = new THREE.CylinderGeometry(
    STUMP_RADIUS,
    STUMP_RADIUS * 1.15,
    STUMP_HEIGHT,
    24,
  );

  const stump = new THREE.Mesh(geometry, materials);

  stump.castShadow = true;
  stump.receiveShadow = true;

  stump.userData.collider = {
    type: "circle",
    radius: STUMP_RADIUS * 1.15,
  };

  stump.userData.isSeat = true;
  stump.userData.seatHeight = STUMP_HEIGHT / 2;

  return stump;
}

/**
 * Creates an A-frame camping tent.
 *
 * @returns {THREE.Group} The tent and its components
 */
function createTent(color) {
  const tent = new THREE.Group();

  // Define the triangular cross-section
  const shape = new THREE.Shape();

  shape.moveTo(-TENT_WIDTH / 2, 0);
  shape.lineTo(TENT_WIDTH / 2, 0);
  shape.lineTo(0, TENT_HEIGHT);
  shape.closePath();

  // Extend the triangle into a 3D shape
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: TENT_LENGTH,
    bevelEnabled: false,
  });

  // Center the geometry along the z-axis
  geometry.translate(0, 0, -TENT_LENGTH / 2);

  // Load fabric material
  const fabricMaterial = createTexturedMaterial("tent-fabric");

  // Enable tiling for the color texture
  const texture = fabricMaterial.map;

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  texture.repeat.set(FABRIC_REPEAT, FABRIC_REPEAT);
  texture.needsUpdate = true;

  // Create the fabric material
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 1,
    metalness: 0,
    color: color,
  });

  // Create the tent body
  const tentBody = new THREE.Mesh(geometry, material);

  tentBody.castShadow = true;
  tentBody.receiveShadow = true;

  tent.add(tentBody);

  tentBody.castShadow = true;
  tentBody.receiveShadow = false;

  tent.add(tentBody);

  // Create the triangular entrance
  const entranceShape = new THREE.Shape();

  entranceShape.moveTo(-0.85, 0);
  entranceShape.lineTo(0.85, 0);
  entranceShape.lineTo(0, 1.5);
  entranceShape.closePath();

  const entranceGeometry = new THREE.ShapeGeometry(entranceShape);

  const entranceMaterial = new THREE.MeshStandardMaterial({
    color: 0x000000,
    roughness: 1,
  });

  const entrance = new THREE.Mesh(entranceGeometry, entranceMaterial);

  // Place entrance slightly in front of the tent
  entrance.position.set(0, 0.02, TENT_LENGTH / 2 + 0.01);

  tent.add(entrance);

  // Rectangular collision boundary
  tent.userData.collider = {
    type: "rectangle",
    halfWidth: TENT_WIDTH / 2,
    halfLength: TENT_LENGTH / 2,
  };

  return tent;
}

/**
 * Creates a pyramid-shaped stack of firewood.
 *
 * @param {Array} materials - Bark and cut wood materials
 * @returns {THREE.Group} The stacked firewood
 */
function createFirewoodPile(materials) {
  const pile = new THREE.Group();

  const geometry = new THREE.CylinderGeometry(
    FIREWOOD_RADIUS,
    FIREWOOD_RADIUS,
    FIREWOOD_LENGTH,
    24,
  );

  const diameter = FIREWOOD_RADIUS * 2;

  // Vertical distance between stacked rows
  const rowHeight = Math.sqrt(3) * FIREWOOD_RADIUS;

  for (let row = 0; row < FIREWOOD_ROWS; row++) {
    const logsInRow = FIREWOOD_ROWS - row;

    for (let i = 0; i < logsInRow; i++) {
      const log = new THREE.Mesh(geometry, materials);

      // Rotate the log horizontally
      log.rotation.x = Math.PI / 2;

      // Center each row of logs
      log.position.set(
        (i - (logsInRow - 1) / 2) * diameter,
        FIREWOOD_RADIUS + row * rowHeight,
        0,
      );

      log.castShadow = true;
      log.receiveShadow = true;

      pile.add(log);
    }
  }

  // Collision boundary around the entire pile
  pile.userData.collider = {
    type: "rectangle",
    halfWidth: FIREWOOD_ROWS * FIREWOOD_RADIUS,
    halfLength: FIREWOOD_LENGTH / 2,
  };

  return pile;
}

/**
 * Creates a camping lantern with a warm point light.
 *
 * @returns {THREE.Group} The camping lantern
 */
function createLantern() {
  const lantern = new THREE.Group();

  // Dark green metal material
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0x354b3c,
    metalness: 0.6,
    roughness: 0.4,
  });

  // Glowing center material
  const glowMaterial = new THREE.MeshStandardMaterial({
    color: 0xffdd99,
    emissive: LANTERN_LIGHT_COLOR,
    emissiveIntensity: 2,
    roughness: 0.3,
  });

  // Lantern base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(LANTERN_RADIUS, LANTERN_RADIUS, 0.12, 24),
    metalMaterial,
  );

  base.position.y = 0.06;
  lantern.add(base);

  // Glowing center
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(
      LANTERN_RADIUS * 0.7,
      LANTERN_RADIUS * 0.7,
      0.4,
      24,
    ),
    glowMaterial,
  );

  glow.position.y = 0.32;
  lantern.add(glow);

  // Metal top
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(LANTERN_RADIUS * 0.6, LANTERN_RADIUS, 0.12, 24),
    metalMaterial,
  );

  top.position.y = 0.58;
  lantern.add(top);

  // Four metal support rods
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8),
      metalMaterial,
    );

    rod.position.set(
      Math.cos(angle) * LANTERN_RADIUS * 0.85,
      0.32,
      Math.sin(angle) * LANTERN_RADIUS * 0.85,
    );

    lantern.add(rod);
  }

  // Carrying handle
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.015, 8, 24, Math.PI),
    metalMaterial,
  );

  handle.position.y = LANTERN_HEIGHT;
  lantern.add(handle);

  // Warm lantern light
  const light = new THREE.PointLight(
    LANTERN_LIGHT_COLOR,
    LANTERN_LIGHT_INTENSITY,
    LANTERN_LIGHT_DISTANCE,
    2,
  );

  light.position.y = 0.32;
  lantern.add(light);

  // Store references for future interactions
  lantern.userData.light = light;
  lantern.userData.glowMaterial = glowMaterial;
  lantern.userData.isOn = true;

  // Lantern interaction
  lantern.userData.interactable = true;
  lantern.userData.interactionText = "Turn off lantern";

  lantern.userData.interact = () => {
    // Toggle the lantern's state
    lantern.userData.isOn = !lantern.userData.isOn;

    const isOn = lantern.userData.isOn;

    // Toggle the point light
    light.visible = isOn;

    // Toggle the glowing material
    glowMaterial.emissiveIntensity = isOn ? 2 : 0;
    glowMaterial.color.setHex(isOn ? 0xffdd99 : 0x777777);

    // Update the interaction prompt
    lantern.userData.interactionText = isOn
      ? "Turn off lantern"
      : "Turn on lantern";
  };

  // Enable shadows on the metal components
  lantern.traverse((child) => {
    if (child.isMesh && child !== glow) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return lantern;
}

function createMarshmallowTable(woodMaterial) {
  const table = new THREE.Group();

  const TABLE_WIDTH = 1.6;
  const TABLE_DEPTH = 0.9;
  const TABLE_HEIGHT = 0.85;

  // Tabletop
  const tabletop = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_WIDTH, 0.12, TABLE_DEPTH),
    woodMaterial,
  );

  tabletop.position.y = TABLE_HEIGHT - 0.06;
  table.add(tabletop);

  // Four table legs
  for (const x of [-0.65, 0.65]) {
    for (const z of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.73, 0.12),
        woodMaterial,
      );

      leg.position.set(x, 0.365, z);
      table.add(leg);
    }
  }

  table.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  // Collision
  table.userData.collider = {
    type: "rectangle",
    halfWidth: TABLE_WIDTH / 2,
    halfLength: TABLE_DEPTH / 2,
  };

  return table;
}

/**
 * Creates and positions seating around the campfire.
 *
 * @param {Terrain} terrain - The ground to place seating on
 * @param {THREE.AudioListener} listener - Audio listener for sounds
 * @returns {THREE.Group} A group containing campsite objects
 */
export function createCampsite(terrain, listener) {
  const campsite = new THREE.Group();

  // Reuse existing textures
  const barkMaterial = createTexturedMaterial("bark");
  const woodMaterial = createTexturedMaterial("wood");

  const materials = [barkMaterial, woodMaterial, woodMaterial];

  // Left log bench
  const leftBench = createLogBench(materials);

  leftBench.position.set(-SEATING_DISTANCE, BENCH_RADIUS, 0);

  campsite.add(leftBench);

  // Right log bench
  const rightBench = createLogBench(materials);

  rightBench.position.set(SEATING_DISTANCE, BENCH_RADIUS, 0);

  campsite.add(rightBench);

  // Angles for the three stump seats
  const stumpAngles = [-Math.PI / 4, -Math.PI / 2, (-3 * Math.PI) / 4];

  // Generate stump seats
  for (const angle of stumpAngles) {
    const stump = createStump(materials);

    stump.position.set(
      SEATING_DISTANCE * Math.cos(angle),
      STUMP_HEIGHT / 2,
      SEATING_DISTANCE * Math.sin(angle),
    );

    stump.rotation.y = Math.random() * Math.PI * 2;

    campsite.add(stump);
  }

  // Create and positions the tents

  // Red tent
  const tent1 = createTent(0xc94c4c);

  tent1.position.set(4.5, 0, -6.5);
  tent1.rotation.y = -Math.PI / 4;

  campsite.add(tent1);

  // Blue tent
  const tent2 = createTent(0x4c78b8);

  tent2.position.set(-4.5, 0, -6.5);
  tent2.rotation.y = Math.PI / 4;

  campsite.add(tent2);

  // Firewood pile
  const firewoodPile = createFirewoodPile(materials);

  firewoodPile.position.set(5.5, 0, 0);

  campsite.add(firewoodPile);

  // Lantern outside the red tent
  const lantern1 = createLantern();

  lantern1.position.set(1.5, 0, -5.75);

  campsite.add(lantern1);

  // Lantern outside the blue tent
  const lantern2 = createLantern();

  lantern2.position.set(-1.5, 0, -5.75);

  campsite.add(lantern2);
  // Clothesline behind the tents, its front facing the campfire
  const clothesline = createClothesline(materials);

  clothesline.position.set(0, 0, -9);

  campsite.add(clothesline);

  // Kept so the render loop can advance the towels' cloth simulation
  campsite.userData.clothesline = clothesline;

  // Tree stump for the radio
  const radioStump = createStump(materials);
  radioStump.userData.isSeat = false;

  radioStump.position.set(-6.5, STUMP_HEIGHT / 2, -2);

  // Make the stump slightly wider to support the radio
  radioStump.scale.set(1.4, 1, 1.4);

  // Adjust the collision radius to match the new size
  radioStump.userData.collider.radius = STUMP_RADIUS * 1.15 * 1.4;

  campsite.add(radioStump);

  // Camping radio on tree stump
  const radio = createRadio(listener);

  radio.position.set(-6.5, STUMP_HEIGHT, -2);

  // Rotate the radio to face the campfire
  radio.rotation.y = Math.PI / 2;

  campsite.add(radio);

  // Marshmallow supply table
  const marshmallowTable = createMarshmallowTable(woodMaterial);

  marshmallowTable.position.set(4.5, 0, 3);

  campsite.add(marshmallowTable);

  campsite.userData.marshmallowTable = marshmallowTable;

  // Position the campsite group at the clearing center
  campsite.position.set(
    CAMPSITE.x,
    terrain.heightAt(CAMPSITE.x, CAMPSITE.z),
    CAMPSITE.z,
  );

  return campsite;
}
