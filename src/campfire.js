import * as THREE from "three";
import { CAMPSITE } from "./config.js";
import { createTexturedMaterial } from "./materials.js";
import { worldNoise } from "./noise.js";

/**
 * Creates a campfire
 *
 * @Author Laura Salamanca
 */

const STONE_COUNT = 12;
export const RING_RADIUS = 1.2;
const STONE_RADIUS = 0.32;

const LOG_RADIUS = 0.15;
const LOG_LENGTH = 1.6;
const LOG_SPACING = 0.35;

const FIRE_LIGHT_COLOR = 0xffaa44;
const FIRE_LIGHT_INTENSITY = 25;
const FIRE_LIGHT_DISTANCE = 18;
const FIRE_LIGHT_HEIGHT = 0.8;

const FIRE_FLICKER_SPEED = 3;
const FIRE_FLICKER_AMOUNT = 0.35;
const FIRE_MOVEMENT_AMOUNT = 0.15;

const FLAME_COUNT = 9;
const FLAME_HEIGHT = 1.4;
const FLAME_RADIUS = 0.25;
const FLAME_BASE_HEIGHT = 0.55;
const FLAME_SPEED = 3;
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
  }
  campfire.add(createLogs());

  // Create and add the campfire light
  const fireLight = createFireLight();

  campfire.add(fireLight);

  // Create and add the flames
  const flames = createFlames();

  campfire.add(flames);

  // Store a reference for animation
  campfire.userData.flames = flames;

  // Store a reference for future flicker animation
  campfire.userData.fireLight = fireLight;

  // Position the campfire at the campsite center
  campfire.position.set(
    CAMPSITE.x,
    terrain.heightAt(CAMPSITE.x, CAMPSITE.z),
    CAMPSITE.z,
  );

  // Circular collision boundary for the entire campfire
  campfire.userData.collider = {
    type: "circle",
    radius: RING_RADIUS + STONE_RADIUS * 1.1,
  };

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

  /*
   * Copies of the camp's shared bark and wood, so the snow that settles on the camp's
   * wood doesn't reach the burning logs. The copies share the same textures.
   * (assisted by Claude Code)
   */
  const sharedBarkMaterial = createTexturedMaterial("bark");
  const sharedWoodMaterial = createTexturedMaterial("wood");
  const logBarkMaterial = sharedBarkMaterial.clone();
  const logWoodMaterial = sharedWoodMaterial.clone();

  const logMaterial = [
    logBarkMaterial, // Curved cylinder surface
    logWoodMaterial, // Top circular face
    logWoodMaterial, // Bottom circular face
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

/**
 * Creates a warm point light for the campfire.
 *
 * @returns {THREE.PointLight} Campfire light
 */
function createFireLight() {
  const light = new THREE.PointLight(
    FIRE_LIGHT_COLOR,
    FIRE_LIGHT_INTENSITY,
    FIRE_LIGHT_DISTANCE,
    2,
  );

  // Position the light above the firewood
  light.position.set(0, FIRE_LIGHT_HEIGHT, 0);

  // Enable shadows
  light.castShadow = true;

  // Configure shadow quality
  light.shadow.mapSize.width = 1024;
  light.shadow.mapSize.height = 1024;

  light.shadow.camera.near = 0.1;
  light.shadow.camera.far = FIRE_LIGHT_DISTANCE;

  light.shadow.bias = -0.001;

  return light;
}

/**
 * Creates glowing flames above the campfire logs.
 *
 * @returns {THREE.Group} The campfire flames
 */
function createFlames() {
  const flames = new THREE.Group();

  const flameColors = [0xff4400, 0xff8800, 0xffdd44];

  // Create a tapered, rounded flame shape
  const geometry = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(FLAME_RADIUS, 0.15),
      new THREE.Vector2(FLAME_RADIUS * 0.8, 0.5),
      new THREE.Vector2(FLAME_RADIUS * 0.4, 1.0),
      new THREE.Vector2(0, FLAME_HEIGHT),
    ],
    16,
  );

  for (let i = 0; i < FLAME_COUNT; i++) {
    const color = flameColors[i % flameColors.length];

    const material = new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 2,
      roughness: 1,
      metalness: 0,
      fog: false,
    });

    const flame = new THREE.Mesh(geometry, material);

    const angle = (i / FLAME_COUNT) * Math.PI * 2;
    const radius = i === 0 ? 0 : 0.32;

    flame.position.set(
      Math.cos(angle) * radius,
      FLAME_BASE_HEIGHT,
      Math.sin(angle) * radius,
    );

    // Store original properties for animation
    flame.userData.baseX = flame.position.x;
    flame.userData.baseZ = flame.position.z;
    flame.userData.baseHeight = 0.6 + Math.random() * 0.6;
    flame.userData.offset = i * 7.3;

    flame.scale.y = flame.userData.baseHeight;

    // Flames should not obstruct the fire light
    flame.castShadow = false;
    flame.receiveShadow = false;

    flames.add(flame);
  }

  return flames;
}

/**
 * Animates the campfire light using Perlin noise.
 *
 * @param {THREE.Group} campfire - The campfire group
 * @param {number} deltaTime - Seconds since the previous frame
 */
export function updateCampfire(campfire, deltaTime) {
  const light = campfire.userData.fireLight;

  if (!light) return;

  // Track elapsed animation time
  campfire.userData.fireTime = (campfire.userData.fireTime || 0) + deltaTime;

  const time = campfire.userData.fireTime;

  // Calculate smooth brightness variation
  const flicker = worldNoise.noise(time * FIRE_FLICKER_SPEED, 10);

  // Update light intensity
  light.intensity = FIRE_LIGHT_INTENSITY * (1 + flicker * FIRE_FLICKER_AMOUNT);

  // Calculate smooth position changes
  const offsetX = worldNoise.noise(time * 2, 20);
  const offsetY = worldNoise.noise(time * 2, 30);
  const offsetZ = worldNoise.noise(time * 2, 40);

  // Move the light slightly to create moving shadows
  light.position.set(
    offsetX * FIRE_MOVEMENT_AMOUNT,
    FIRE_LIGHT_HEIGHT + offsetY * FIRE_MOVEMENT_AMOUNT,
    offsetZ * FIRE_MOVEMENT_AMOUNT,
  );

  // Animate the flames
  const flames = campfire.userData.flames;

  if (flames) {
    for (const flame of flames.children) {
      const offset = flame.userData.offset;
      const flameTime = time * FLAME_SPEED;

      // Smooth noise values for flame animation
      const heightNoise = worldNoise.noise(flameTime, offset);
      const widthNoise = worldNoise.noise(flameTime, offset + 10);
      const swayNoise = worldNoise.noise(flameTime, offset + 20);

      // Change flame height
      flame.scale.y = flame.userData.baseHeight * (1 + heightNoise * 0.45);

      // Change flame width
      flame.scale.x = 1 + widthNoise * 0.25;
      flame.scale.z = 1 + widthNoise * 0.25;

      // Make the flames sway
      flame.rotation.x = swayNoise * 0.25;
      flame.rotation.z = widthNoise * 0.25;

      // Slight horizontal movement
      flame.position.x = flame.userData.baseX + swayNoise * 0.1;

      flame.position.z = flame.userData.baseZ + widthNoise * 0.1;

      // Animate the glowing brightness
      flame.material.emissiveIntensity = 2 + heightNoise * 0.8;
    }
  }
}
