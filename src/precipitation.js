import * as THREE from "three";
import { getCurrentDate } from "./calendar.js";
import { Weather } from "./weather.js";

/**
 * Falling snow and rain around the player, shown while the weather says it's snowing or raining.
 * Each kind is one InstancedMesh, so thousands of flakes or drops are drawn in a single draw call.
 * The particles fill a box that follows the player: a particle that reaches the ground goes back to the top,
 * and a particle the player walks away from wraps around to the far side of the box.
 * (assisted by Claude Code)
 * @author Jackson Higgins
 */

const BOX_HALF_WIDTH = 20; // Meters from the player to each side of the box
const BOX_HEIGHT = 15; // Meters above the ground where a particle starts falling
const FADE_SECONDS = 2; // Real seconds for a storm's particles to fade fully in or out

const SNOWFLAKE_RADIUS = 0.04; // Meters from a flake's center to its tips
const KOCH_ITERATIONS = 2; // Times each edge of the flake is split, so each flake has 48 edges

const RAINDROP_LENGTH = 0.45; // Meters; a streak, as a fast drop looks to the eye
const RAINDROP_WIDTH = 0.01;

const ORIGIN_2D = new THREE.Vector2(0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const UNIT_SCALE = new THREE.Vector3(1, 1, 1);

/**
 * How one kind of particle looks and moves.
 *
 * @typedef {Object} ParticleSettings
 * @property {THREE.BufferGeometry} geometry - The shape of one particle
 * @property {THREE.Material} material - What every particle is drawn with
 * @property {number} count - Most particles drawn at once, during a full storm
 * @property {number} fallSpeed - Meters per second straight down
 * @property {THREE.Vector3} wind - Constant sideways drift, in meters per second
 * @property {number} swaySpeed - Fastest side to side drift added to the wind, in meters per second
 * @property {number} swayFrequency - How quickly each particle sways back and forth, in radians per second
 * @property {number} maximumSpinSpeed - Fastest a particle tumbles, in radians per second; 0 keeps them all upright
 */

/**
 * Settings for the snowflakes: Koch snowflakes that drift slowly, sway and tumble.
 *
 * @returns {ParticleSettings} The snowfall's settings
 */
function createSnowSettings() {
  const material = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0x404040, // A little glow of their own, so lit flakes read as white instead of gray
    side: THREE.DoubleSide, // Tumbling flakes show both faces
  });

  return {
    geometry: createKochSnowflakeGeometry(SNOWFLAKE_RADIUS, KOCH_ITERATIONS),
    material,
    count: 5000,
    fallSpeed: 1.2,
    wind: new THREE.Vector3(0.5, 0, 0.3),
    swaySpeed: 0.4,
    swayFrequency: 1.5,
    maximumSpinSpeed: 3,
  };
}

/**
 * Settings for the raindrops: thin streaks that fall fast, slanted by the wind.
 *
 * @returns {ParticleSettings} The rainfall's settings
 */
function createRainSettings() {
  const material = new THREE.MeshLambertMaterial({
    color: 0xa8bccf, // Pale blue gray
    transparent: true,
    opacity: 0.45,
    depthWrite: false, // Overlapping see-through streaks don't hide each other
  });

  return {
    geometry: new THREE.BoxGeometry(RAINDROP_WIDTH, RAINDROP_LENGTH, RAINDROP_WIDTH),
    material,
    count: 6000,
    fallSpeed: 9,
    wind: new THREE.Vector3(1.2, 0, 0.6),
    swaySpeed: 0,
    swayFrequency: 0,
    maximumSpinSpeed: 0,
  };
}

/**
 * Builds a flat Koch snowflake: start with a triangle, then replace the middle third of every edge
 * with two sides of a smaller triangle pointing outward, once per iteration.
 *
 * @param {number} radius - Distance from the center to the first triangle's corners, in meters
 * @param {number} iterations - How many times every edge is split
 * @returns {THREE.ShapeGeometry} The flake, flat in the x-y plane and centered on the origin
 */
function createKochSnowflakeGeometry(radius, iterations) {
  // The triangle's corners go counterclockwise, so the outward side of each edge is to its right
  let corners = [];
  for (let cornerIndex = 0; cornerIndex < 3; cornerIndex++) {
    const angle = Math.PI / 2 + (cornerIndex * 2 * Math.PI) / 3;
    const corner = new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
    corners.push(corner);
  }

  for (let iteration = 0; iteration < iterations; iteration++) {
    corners = splitKochEdges(corners);
  }

  const outline = new THREE.Shape(corners);
  return new THREE.ShapeGeometry(outline);
}

/**
 * Runs one Koch iteration: every edge becomes four edges, with a bump in the middle pointing outward.
 *
 * @param {THREE.Vector2[]} corners - The outline's corners, counterclockwise
 * @returns {THREE.Vector2[]} The new outline's corners, four for every corner given, counterclockwise
 */
function splitKochEdges(corners) {
  const bumpTurn = -Math.PI / 3; // 60 degrees clockwise, which faces outward on a counterclockwise outline
  const newCorners = [];

  for (let cornerIndex = 0; cornerIndex < corners.length; cornerIndex++) {
    const edgeStart = corners[cornerIndex];
    const edgeEnd = corners[(cornerIndex + 1) % corners.length];

    const edge = new THREE.Vector2().subVectors(edgeEnd, edgeStart);
    const edgeThird = edge.clone().divideScalar(3);
    const firstThird = new THREE.Vector2().addVectors(edgeStart, edgeThird);
    const secondThird = new THREE.Vector2().addVectors(firstThird, edgeThird);
    const bumpSide = edgeThird.clone();
    bumpSide.rotateAround(ORIGIN_2D, bumpTurn);
    const bumpTip = new THREE.Vector2().addVectors(firstThird, bumpSide);

    newCorners.push(edgeStart, firstThird, bumpTip, secondThird);
  }

  return newCorners;
}

/**
 * Moves an offset from the player back inside the box, coming in from the opposite side if it left.
 *
 * @param {number} offset - Distance from the player along x or z, in meters
 * @returns {number} The same spot wrapped into -BOX_HALF_WIDTH up to BOX_HALF_WIDTH
 */
function wrapIntoBox(offset) {
  const boxWidth = 2 * BOX_HALF_WIDTH;
  const offsetFromBoxEdge = offset + BOX_HALF_WIDTH;
  // JavaScript's % keeps the sign of a negative number, so add the width once more before the last %
  const wrappedFromBoxEdge = ((offsetFromBoxEdge % boxWidth) + boxWidth) % boxWidth;
  return wrappedFromBoxEdge - BOX_HALF_WIDTH;
}

/**
 * One kind of falling particle, such as snow or rain, in a box that follows the player.
 */
class ParticleField {
  /**
   * Creates the particles. None are drawn until the first storm.
   *
   * @param {ParticleSettings} settings - How the particles look and move
   * @param {Terrain} terrain - The ground the particles land on (uses its heightAt)
   */
  constructor(settings, terrain) {
    this.settings = settings;
    this.terrain = terrain;

    this.mesh = new THREE.InstancedMesh(settings.geometry, settings.material, settings.count);
    this.mesh.count = 0; // Only the first `count` particles are drawn, so this hides them all
    this.mesh.frustumCulled = false; // The particles move every frame, so the mesh's bounds never fit them
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // Rewritten every frame

    this.positions = new Float32Array(settings.count * 3);
    this.swayPhases = new Float32Array(settings.count); // So the particles don't sway in step
    this.spinSpeeds = new Float32Array(settings.count);
    this.spinAxes = [];
    for (let particleIndex = 0; particleIndex < settings.count; particleIndex++) {
      this.swayPhases[particleIndex] = Math.random() * 2 * Math.PI;
      this.spinSpeeds[particleIndex] = Math.random() * settings.maximumSpinSpeed;
      const spinAxis = new THREE.Vector3().randomDirection();
      this.spinAxes.push(spinAxis);
    }

    // Particles that don't spin all point along the way they fall, slanted by the wind
    const fallDirection = new THREE.Vector3(settings.wind.x, -settings.fallSpeed, settings.wind.z);
    fallDirection.normalize();
    this.fallOrientation = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, fallDirection);

    this.intensity = 0; // 0 is no particles, 1 is a full storm
    this.elapsedSeconds = 0;

    // Reused every frame
    this.position = new THREE.Vector3();
    this.orientation = new THREE.Quaternion();
    this.matrix = new THREE.Matrix4();
  }

  /**
   * Fades the particles in or out, then moves every drawn particle and updates its place in the mesh.
   *
   * @param {number} deltaTime - Real seconds since the last frame
   * @param {boolean} isFalling - Whether the weather calls for this kind of particle right now
   * @param {THREE.Vector3} playerPosition - Where the player is, in world space
   */
  update(deltaTime, isFalling, playerPosition) {
    this.elapsedSeconds += deltaTime;

    const fadeAmount = deltaTime / FADE_SECONDS;
    if (isFalling) {
      this.intensity = Math.min(1, this.intensity + fadeAmount);
    } else {
      this.intensity = Math.max(0, this.intensity - fadeAmount);
    }

    // Particles that start being drawn this frame appear all through the box, not in one sheet at the top
    const previousCount = this.mesh.count;
    const drawnCount = Math.floor(this.intensity * this.settings.count);
    for (let particleIndex = previousCount; particleIndex < drawnCount; particleIndex++) {
      const heightAboveGround = Math.random() * BOX_HEIGHT;
      this.placeInBox(particleIndex, playerPosition, heightAboveGround);
    }
    this.mesh.count = drawnCount;

    for (let particleIndex = 0; particleIndex < drawnCount; particleIndex++) {
      this.moveParticle(particleIndex, deltaTime, playerPosition);
      this.writeMatrix(particleIndex);
    }

    if (drawnCount > 0) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /**
   * Moves one particle by the fall speed, the wind and its sway. A particle that left the box
   * wraps to the far side, and one that reached the ground starts over at the top.
   *
   * @param {number} particleIndex - Index of the particle
   * @param {number} deltaTime - Real seconds since the last frame
   * @param {THREE.Vector3} playerPosition - Where the player is, in world space
   */
  moveParticle(particleIndex, deltaTime, playerPosition) {
    const xIndex = particleIndex * 3;
    const yIndex = xIndex + 1;
    const zIndex = xIndex + 2;

    const swayAngle = this.elapsedSeconds * this.settings.swayFrequency + this.swayPhases[particleIndex];
    const swayX = this.settings.swaySpeed * Math.sin(swayAngle);
    const swayZ = this.settings.swaySpeed * Math.cos(swayAngle);

    const movedX = this.positions[xIndex] + (this.settings.wind.x + swayX) * deltaTime;
    const movedZ = this.positions[zIndex] + (this.settings.wind.z + swayZ) * deltaTime;
    this.positions[xIndex] = playerPosition.x + wrapIntoBox(movedX - playerPosition.x);
    this.positions[yIndex] -= this.settings.fallSpeed * deltaTime;
    this.positions[zIndex] = playerPosition.z + wrapIntoBox(movedZ - playerPosition.z);

    const groundHeight = this.terrain.heightAt(this.positions[xIndex], this.positions[zIndex]);
    if (this.positions[yIndex] < groundHeight) {
      this.placeInBox(particleIndex, playerPosition, BOX_HEIGHT);
    }
  }

  /**
   * Puts a particle at a random spot across the box, at a given height above the ground under it.
   *
   * @param {number} particleIndex - Index of the particle
   * @param {THREE.Vector3} playerPosition - Where the player is, in world space
   * @param {number} heightAboveGround - Meters above the ground, from 0 up to BOX_HEIGHT at the top of the box
   */
  placeInBox(particleIndex, playerPosition, heightAboveGround) {
    const x = playerPosition.x + (Math.random() * 2 - 1) * BOX_HALF_WIDTH;
    const z = playerPosition.z + (Math.random() * 2 - 1) * BOX_HALF_WIDTH;
    const groundHeight = this.terrain.heightAt(x, z);

    this.positions[particleIndex * 3] = x;
    this.positions[particleIndex * 3 + 1] = groundHeight + heightAboveGround;
    this.positions[particleIndex * 3 + 2] = z;
  }

  /**
   * Copies a particle's position, and its tumble or its slant, into the instanced mesh.
   *
   * @param {number} particleIndex - Index of the particle
   */
  writeMatrix(particleIndex) {
    this.position.fromArray(this.positions, particleIndex * 3);

    if (this.settings.maximumSpinSpeed > 0) {
      const spinAngle = this.elapsedSeconds * this.spinSpeeds[particleIndex];
      this.orientation.setFromAxisAngle(this.spinAxes[particleIndex], spinAngle);
    } else {
      this.orientation.copy(this.fallOrientation);
    }

    this.matrix.compose(this.position, this.orientation, UNIT_SCALE);
    this.mesh.setMatrixAt(particleIndex, this.matrix);
  }
}

/**
 * The scene's falling snow and rain: one particle field of each, switched on and off by the weather.
 */
export class Precipitation {
  /**
   * Creates the snowfall and rainfall. Add `group` to the scene and call update once per frame.
   *
   * @param {Terrain} terrain - The ground the particles land on (uses its heightAt)
   * @param {Weather} weather - The weather that decides when it snows or rains
   */
  constructor(terrain, weather = new Weather()) {
    this.weather = weather;
    this.snowfall = new ParticleField(createSnowSettings(), terrain);
    this.rainfall = new ParticleField(createRainSettings(), terrain);

    this.group = new THREE.Group();
    this.group.add(this.snowfall.mesh, this.rainfall.mesh);
  }

  /**
   * Matches the snow and rain to the weather at the in game date, and moves them around the player.
   *
   * @param {number} deltaTime - Real seconds since the last frame
   * @param {THREE.Vector3} playerPosition - Where the player is, in world space
   */
  update(deltaTime, playerPosition) {
    const currentDate = getCurrentDate();
    const isSnowing = this.weather.isSnowingAt(currentDate);
    const isRaining = this.weather.isRainingAt(currentDate);

    this.snowfall.update(deltaTime, isSnowing, playerPosition);
    this.rainfall.update(deltaTime, isRaining, playerPosition);
  }
}
