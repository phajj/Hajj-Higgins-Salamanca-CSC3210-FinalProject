import * as THREE from "three";
import { CAMPSITE } from "./config.js";
import { createTexturedMaterial } from "./materials.js";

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

  // Position the campsite group at the clearing center
  campsite.position.set(
    CAMPSITE.x,
    terrain.heightAt(CAMPSITE.x, CAMPSITE.z),
    CAMPSITE.z,
  );

  return campsite;
}
