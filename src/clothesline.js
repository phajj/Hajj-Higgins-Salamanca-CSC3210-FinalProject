import * as THREE from "three";
import { Cloth, ClothSimulation } from "./cloth.js";

/**
 * A clothesline made of sticks: each end is two sticks crossed in an X,
 * and a third stick rests in the V above both crossings to form the line.
 * Three towels are folded over the line and move as simulated cloth, bumping
 * into each other and getting pushed aside by the player.
 *
 * @Author Jackson Higgins (assisted by Claude Code)
 */

const STICK_LENGTH = 3;
const STICK_RADIUS = 0.045;

const LINE_LENGTH = 4.6;
const LINE_RADIUS = 0.05;
const LINE_HEIGHT = 2.62;

// Distance of each crossed end from the middle of the line
const END_OFFSET = 2;

const TOWEL_WIDTH = 1;

// Full towel length before folding, so each half hangs about 1.4 meters
const TOWEL_LENGTH = 3;
const TOWEL_COLUMNS = 12;
const TOWEL_ROWS = 38;

// Where each towel hangs along the line, and its color
const TOWELS = [
  { x: -1.3, color: 0xc0392b },
  { x: 0, color: 0x2e86ab },
  { x: 1.3, color: 0xf1c40f },
];

// The player's body, as an upright capsule that pushes the towels aside
const PLAYER_RADIUS = 0.35;
const PLAYER_HEIGHT = 1.9;

/**
 * Creates one stick of a crossed end, leaning across the line.
 *
 * @param {Array} materials - Bark for the side and cut wood for both ends
 * @param {number} lean - Lean from vertical in radians; positive leans toward +z
 * @param {number} offsetZ - Where the stick's middle sits across the line
 * @returns {THREE.Mesh} The leaning stick
 */
function createLeaningStick(materials, lean, offsetZ) {
  const geometry = new THREE.CylinderGeometry(
    STICK_RADIUS,
    STICK_RADIUS,
    STICK_LENGTH,
    12,
  );

  const stick = new THREE.Mesh(geometry, materials);

  stick.position.set(0, 1.433, offsetZ);
  stick.rotation.x = lean;

  stick.castShadow = true;
  stick.receiveShadow = true;

  return stick;
}

/**
 * Creates one end of the clothesline: two sticks crossed in an X.
 *
 * @param {Array} materials - Bark for the side and cut wood for both ends
 * @returns {THREE.Group} The crossed pair of sticks
 */
function createCrossedEnd(materials) {
  const end = new THREE.Group();

  // These positions put each foot on the ground and cross the sticks at 2.3
  const forwardStick = createLeaningStick(materials, 0.3, -0.268);
  const backStick = createLeaningStick(materials, -0.3, 0.268);

  end.add(forwardStick);
  end.add(backStick);

  return end;
}

/**
 * Creates the top stick that lies across both crossed ends.
 *
 * @param {Array} materials - Bark for the side and cut wood for both ends
 * @returns {THREE.Mesh} The horizontal line stick
 */
function createLineStick(materials) {
  const geometry = new THREE.CylinderGeometry(
    LINE_RADIUS,
    LINE_RADIUS,
    LINE_LENGTH,
    12,
  );

  const lineStick = new THREE.Mesh(geometry, materials);

  // Lay the cylinder along the x axis, resting in the V above the crossings
  lineStick.rotation.z = Math.PI / 2;
  lineStick.position.y = LINE_HEIGHT;

  lineStick.castShadow = true;
  lineStick.receiveShadow = true;

  return lineStick;
}

/**
 * Creates the clothesline, centered on its origin with the line along the x axis.
 *
 * @param {Array} materials - Bark for the side and cut wood for both ends
 * @returns {THREE.Group} The two crossed ends and the line stick resting on them
 */
export function createClothesline(materials) {
  const clothesline = new THREE.Group();

  const leftEnd = createCrossedEnd(materials);
  leftEnd.position.x = -END_OFFSET;
  clothesline.add(leftEnd);

  const rightEnd = createCrossedEnd(materials);
  rightEnd.position.x = END_OFFSET;
  clothesline.add(rightEnd);

  const lineStick = createLineStick(materials);
  clothesline.add(lineStick);

  const towels = [];
  for (let towelIndex = 0; towelIndex < TOWELS.length; towelIndex++) {
    const towelPlacement = TOWELS[towelIndex];

    // Each towel gets its own wind seed so the three don't flap in step
    const windSeed = 100 + towelIndex * 37;
    // Fold the towel over the line stick's axis, where it should hang along the line
    const foldCenter = new THREE.Vector3(towelPlacement.x, LINE_HEIGHT, 0);
    const towel = createTowel(towelPlacement.color, windSeed, foldCenter);
    // The towels flap in the wind, so snow doesn't settle on them
    towel.mesh.userData.holdsSnow = false;

    clothesline.add(towel.mesh);
    towels.push(towel);
  }

  // One simulation for all the towels, so they can collide with each other
  clothesline.userData.towelSimulation = new ClothSimulation(towels);

  return clothesline;
}

/**
 * Creates one towel as a piece of simulated cloth.
 *
 * @param {number} color - The towel's color, as a hex number
 * @param {number} windSeed - Offsets this towel's turbulence from the others'
 * @param {THREE.Vector3} foldCenter - Point on the line stick's axis where the towel's fold sits
 * @returns {Cloth} The towel, folded over the line stick
 */
function createTowel(color, windSeed, foldCenter) {
  // Both sides are drawn, since the wind turns the towel to show its back
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  return new Cloth(
    TOWEL_WIDTH,
    TOWEL_LENGTH,
    TOWEL_COLUMNS,
    TOWEL_ROWS,
    material,
    windSeed,
    foldCenter,
    LINE_RADIUS,
  );
}

/**
 * Advances the towels' cloth simulation, with the player pushing them aside.
 *
 * @param {THREE.Group} clothesline - A clothesline from createClothesline
 * @param {number} deltaTime - Seconds since the last frame
 * @param {THREE.Vector3} playerFeet - Where the player stands, on the ground, in world space
 */
export function updateClothesline(clothesline, deltaTime, playerFeet) {
  /*
   * The towels are simulated in the clothesline's own space. Refresh its world
   * matrix first: the renderer only does that while drawing, so on the very
   * first frame it hasn't happened yet.
   */
  clothesline.updateWorldMatrix(true, false);
  const localFeet = clothesline.worldToLocal(playerFeet.clone());

  const playerBody = {
    x: localFeet.x,
    z: localFeet.z,
    radius: PLAYER_RADIUS,
    top: localFeet.y + PLAYER_HEIGHT,
  };

  clothesline.userData.towelSimulation.update(deltaTime, playerBody);
}
