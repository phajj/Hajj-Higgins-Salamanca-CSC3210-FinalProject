import * as THREE from "three";
import { CAMPSITE } from "./config.js";

/**
 * The campfire
 *
 * @Author Laura Salamanca
 */

const STONE_COUNT = 12;
const RING_RADIUS = 1.2;
const STONE_RADIUS = 0.32;

const LOG_RADIUS = 0.15;
const LOG_LENGTH = 1.6;
const LOG_SPACING = 0.35;

/**
 * Creates a simple campfire with a ring of stones around it.
 * The fire itself is not implemented yet.
 *
 * @param {Terrain} terrain: the ground to place on (uses its heightAt)
 * @returns {THREE.Group} a group containing the campfire stones
 */
export function createCampfire(terrain) {
  const campfire = new THREE.Group();

  const stoneGeometry = new THREE.IcosahedronGeometry(STONE_RADIUS, 1);

  const stoneMaterial = createTexturedMaterial("stone");

  for (let i = 0; i < STONE_COUNT; i++) {
    const angle = (i / STONE_COUNT) * Math.PI * 2;

    const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);

    stone.position.set(
      RING_RADIUS * Math.cos(angle),
      STONE_RADIUS * 0.6,
      RING_RADIUS * Math.sin(angle),
    );

    stone.scale.set(1.1, 0.75, 1);

    stone.rotation.y = Math.random() * Math.PI * 2;

    stone.castShadow = true;
    stone.receiveShadow = true;

    campfire.add(stone);
    campfire.add(createLogs());
  }

  // Position the campfire at the campsite center
  campfire.position.set(
    CAMPSITE.x,
    terrain.heightAt(CAMPSITE.x, CAMPSITE.z),
    CAMPSITE.z,
  );

  return campfire;
}

/**
 * Creates the logs
 * @returns
 */
function createLogs() {
  const logs = new THREE.Group();

  const logGeometry = new THREE.CylinderGeometry(
    LOG_RADIUS,
    LOG_RADIUS,
    LOG_LENGTH,
    16,
  );

  const barkMaterial = createTexturedMaterial("bark");
  const woodMaterial = createTexturedMaterial("wood");

  const logMaterial = [
    barkMaterial, // Curved cylinder surface
    woodMaterial, // Top circular face
    woodMaterial, // Bottom circular face
  ];

  // Create bottom layer
  for (let i = 0; i < 2; i++) {
    const log = new THREE.Mesh(logGeometry, logMaterial);

    log.rotation.z = Math.PI / 2;

    log.position.set(0, LOG_RADIUS, i === 0 ? -LOG_SPACING : LOG_SPACING);

    log.castShadow = true;
    log.receiveShadow = true;

    logs.add(log);
  }

  // Create top layer
  for (let i = 0; i < 2; i++) {
    const log = new THREE.Mesh(logGeometry, logMaterial);

    log.rotation.x = Math.PI / 2;

    log.position.set(i === 0 ? -LOG_SPACING : LOG_SPACING, LOG_RADIUS * 3, 0);

    log.castShadow = true;
    log.receiveShadow = true;

    logs.add(log);
  }

  return logs;
}

const textureLoader = new THREE.TextureLoader();

function createTexturedMaterial(folder) {
  const colorTexture = textureLoader.load(`src/textures/${folder}/color.jpg`);

  const normalTexture = textureLoader.load(`src/textures/${folder}/normal.jpg`);

  const roughnessTexture = textureLoader.load(
    `src/textures/${folder}/roughness.jpg`,
  );

  colorTexture.colorSpace = THREE.SRGBColorSpace;

  return new THREE.MeshStandardMaterial({
    map: colorTexture,
    normalMap: normalTexture,
    roughnessMap: roughnessTexture,
    roughness: 1,
    metalness: 0,
  });
}
