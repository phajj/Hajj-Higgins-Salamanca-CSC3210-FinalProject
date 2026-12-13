import * as THREE from "three";
import { CAMPSITE } from "./config.js";
import { createTexturedMaterial } from "./materials.js";
import { createClothesline } from "./clothesline.js";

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
 * Creates and positions seating around the campfire.
 *
 * @param {Terrain} terrain - The ground to place seating on
 * @returns {THREE.Group} A group containing campsite objects
 */
export function createCampsite(terrain) {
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

  // Clothesline behind the tents, its front facing the campfire
  const clothesline = createClothesline(materials);

  clothesline.position.set(0, 0, -9);

  campsite.add(clothesline);

  // Kept so the render loop can advance the towels' cloth simulation
  campsite.userData.clothesline = clothesline;

  // Position the campsite group at the clearing center
  campsite.position.set(
    CAMPSITE.x,
    terrain.heightAt(CAMPSITE.x, CAMPSITE.z),
    CAMPSITE.z,
  );

  return campsite;
}
