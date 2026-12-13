import * as THREE from "three";

/**
 * A clothesline made of sticks: each end is two sticks crossed in an X,
 * and a third stick rests in the V above both crossings to form the line.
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

  return clothesline;
}
