import * as THREE from "three";
import { worldNoise } from "./noise.js";

/**
 * Cloth simulation: each cloth is a grid of particles moved with Verlet
 * integration and held together by distance constraints, folded in half over
 * a round bar.
 *
 * Each particle remembers where it was last step, so its velocity is the
 * difference between its current and previous positions. Gravity and wind move
 * the particles, then the constraints pull every pair of neighbors back to its
 * rest distance a few times per step, which makes the grid behave like fabric.
 * Nothing is pinned: the bar pushes the cloth out of itself, and cloth touching
 * the bar grips it, so the cloth can lift off the bar but not slide around it.
 *
 * Particles keep a small distance from every other particle, in the same cloth
 * or another, so cloths can't pass through themselves or each other. A player
 * walking through pushes the cloth out of their way.
 *
 * @Author Jackson Higgins (assisted by Claude Code)
 */

// The simulation runs in fixed steps so the cloth behaves the same at any frame rate
const STEP_SECONDS = 1 / 60;

// Most steps to run in one frame, so a slow frame can't snowball into more work
const MAX_STEPS_PER_FRAME = 4;

// More passes make the cloth stretch less, at the cost of more work per step
const CONSTRAINT_PASSES = 20;

// Run the particle collision check on every this many constraint passes
const COLLISION_EVERY = 5;

// Share of each particle's velocity kept from one step to the next
const VELOCITY_KEPT = 0.985;

// How far the cloth stays off the bar's surface, so it doesn't flicker into it
const CLOTH_THICKNESS = 0.01;

/*
 * Closest two particles may get, as a share of the cloth's particle spacing.
 * Under 1, so neighbors at rest never trigger it, but large enough that no
 * particle fits through the gap in the middle of a grid square (which is
 * about 0.7 of the spacing from each corner).
 */
const PARTICLE_GAP_SHARE = 0.85;

// Hash buckets for sorting particles by grid cell; a power of two, well above the particle count
const HASH_BUCKETS = 4096;

// Earth's gravity, in meters per second squared, pulling down along y
const GRAVITY = -9.8;

// Wind acceleration on cloth facing straight into it, in meters per second squared
const CALM_WIND = 1;
const GUST_WIND = 7;

// How quickly the wind's strength and direction drift
const GUST_SPEED = 0.35;
const TURBULENCE_SPEED = 2.5;

/**
 * An upright capsule that pushes cloth aside, such as a player: every point
 * within the radius of a vertical center line, with a rounded top.
 *
 * @typedef {Object} Capsule
 * @property {number} x - Center of the capsule along x, in the cloth's space
 * @property {number} z - Center of the capsule along z, in the cloth's space
 * @property {number} radius - Radius of the capsule, in meters
 * @property {number} top - Height of the capsule's highest point, in the cloth's space
 */

export class Cloth {
  /**
   * Creates a rectangle of cloth folded in half over a bar that runs along the
   * x axis, so both halves hang straight down. Positions are in the space of
   * the object the mesh is added to.
   *
   * @param {number} width - Width of the cloth along the bar, in meters
   * @param {number} length - Full length of the cloth before folding, in meters
   * @param {number} columns - Particles across the cloth
   * @param {number} rows - Particles along the cloth's length
   * @param {THREE.Material} material - What the cloth is drawn with
   * @param {number} windSeed - Offsets this cloth's turbulence, so cloths beside each other don't move in step
   * @param {THREE.Vector3} foldCenter - Point on the bar's axis where the middle of the fold sits
   * @param {number} barRadius - Radius of the bar the cloth hangs over, in meters
   */
  constructor(
    width,
    length,
    columns,
    rows,
    material,
    windSeed,
    foldCenter,
    barRadius,
  ) {
    this.columns = columns;
    this.rows = rows;
    this.particleCount = columns * rows;
    this.windSeed = windSeed;
    this.barY = foldCenter.y;
    this.barZ = foldCenter.z;
    this.restingRadius = barRadius + CLOTH_THICKNESS;

    // PlaneGeometry lays its vertices out row by row, matching the particle grid
    const geometry = new THREE.PlaneGeometry(
      width,
      length,
      columns - 1,
      rows - 1,
    );

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;

    // The particles are the geometry's own vertex positions, so drawing needs no copy
    this.positions = geometry.attributes.position.array;
    this.normals = geometry.attributes.normal.array;

    // Measure the rest lengths while the cloth is still flat, so folding doesn't bend them
    this.constraints = this.createConstraints();

    const columnSpacing = width / (columns - 1);
    const rowSpacing = length / (rows - 1);
    this.minimumGap = Math.min(columnSpacing, rowSpacing) * PARTICLE_GAP_SHARE;

    this.foldOverBar(length, foldCenter);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();

    // Starting with no velocity: the previous positions match the folded ones
    this.previousPositions = new Float32Array(this.positions);

    // Reused every collision pass, so sorting particles into cells allocates nothing
    this.bucketStarts = new Int32Array(HASH_BUCKETS + 1);
    this.bucketFill = new Int32Array(HASH_BUCKETS);
    this.bucketParticles = new Int32Array(this.particleCount);
    this.particleBuckets = new Int32Array(this.particleCount);

    // The box around every particle, grown by the gap, refreshed when the particles are sorted into cells
    this.reach = new THREE.Box3();
  }

  /**
   * Links each particle to its neighbors at their starting distance: across and
   * down keep the cloth from stretching, and the diagonals keep it from shearing.
   *
   * @returns {Array<{first: number, second: number, restLength: number}>} The particle pairs to hold apart
   */
  createConstraints() {
    const constraints = [];

    for (let row = 0; row < this.rows; row++) {
      for (let column = 0; column < this.columns; column++) {
        const particle = row * this.columns + column;
        const hasRight = column < this.columns - 1;
        const hasBelow = row < this.rows - 1;

        if (hasRight) {
          constraints.push(this.createConstraint(particle, particle + 1));
        }

        if (hasBelow) {
          constraints.push(
            this.createConstraint(particle, particle + this.columns),
          );
        }

        if (hasRight && hasBelow) {
          const belowRight = particle + this.columns + 1;
          const belowLeftOfRight = particle + this.columns;

          constraints.push(this.createConstraint(particle, belowRight));
          constraints.push(
            this.createConstraint(particle + 1, belowLeftOfRight),
          );
        }
      }
    }

    return constraints;
  }

  /**
   * Creates a constraint that holds two particles at their current distance apart.
   *
   * @param {number} first - Index of the first particle
   * @param {number} second - Index of the second particle
   * @returns {{first: number, second: number, restLength: number}} The constraint
   */
  createConstraint(first, second) {
    const restLength = this.distanceBetween(first, second);

    return { first, second, restLength };
  }

  /**
   * Measures the distance between two particles.
   *
   * @param {number} first - Index of the first particle
   * @param {number} second - Index of the second particle
   * @returns {number} The distance between them, in meters
   */
  distanceBetween(first, second) {
    const offsetX = this.positions[second * 3] - this.positions[first * 3];
    const offsetY =
      this.positions[second * 3 + 1] - this.positions[first * 3 + 1];
    const offsetZ =
      this.positions[second * 3 + 2] - this.positions[first * 3 + 2];

    return Math.hypot(offsetX, offsetY, offsetZ);
  }

  /**
   * Moves the flat particles so the middle of the cloth wraps over the top of
   * the bar and the two halves hang straight down in front of and behind it.
   *
   * @param {number} length - Full length of the cloth before folding, in meters
   * @param {THREE.Vector3} foldCenter - Point on the bar's axis where the middle of the fold sits
   */
  foldOverBar(length, foldCenter) {
    const radius = this.restingRadius;
    const wrapLength = Math.PI * radius;
    const rowSpacing = length / (this.rows - 1);

    for (let row = 0; row < this.rows; row++) {
      // Distance along the cloth from its middle; negative is the front half
      const fromMiddle = row * rowSpacing - length / 2;

      // Height and depth relative to the bar's axis
      let heightFromBar;
      let depthFromBar;

      if (fromMiddle < -wrapLength / 2) {
        // Front half, hanging below the front of the bar
        heightFromBar = fromMiddle + wrapLength / 2;
        depthFromBar = radius;
      } else if (fromMiddle > wrapLength / 2) {
        // Back half, hanging below the back of the bar
        heightFromBar = -(fromMiddle - wrapLength / 2);
        depthFromBar = -radius;
      } else {
        // The part wrapped over the top, following the bar's curve
        const angle = fromMiddle / radius;
        heightFromBar = radius * Math.cos(angle);
        depthFromBar = -radius * Math.sin(angle);
      }

      for (let column = 0; column < this.columns; column++) {
        const particle = row * this.columns + column;
        this.positions[particle * 3] += foldCenter.x;
        this.positions[particle * 3 + 1] = foldCenter.y + heightFromBar;
        this.positions[particle * 3 + 2] = foldCenter.z + depthFromBar;
      }
    }
  }

  /**
   * Works out the wind on this cloth: slow gusts that build and fade, with
   * faster turbulence on top that differs from cloth to cloth.
   *
   * @param {number} time - Seconds the simulation has run
   * @returns {THREE.Vector3} The wind acceleration, in meters per second squared
   */
  currentWind(time) {
    // Perlin noise is about -1 to 1, so this gives a gust amount from about 0 to 1
    const gustNoise = worldNoise.noise(time * GUST_SPEED, 50);
    const gustAmount = THREE.MathUtils.clamp((gustNoise + 1) / 2, 0, 1);
    const strength = THREE.MathUtils.lerp(CALM_WIND, GUST_WIND, gustAmount);

    // Blow mostly through the cloth, with some sideways and upward drift
    const turbulenceTime = time * TURBULENCE_SPEED;
    const throughCloth =
      1 + worldNoise.noise(turbulenceTime, this.windSeed) * 0.6;
    const sideways = worldNoise.noise(turbulenceTime, this.windSeed + 10) * 0.5;
    const upward = worldNoise.noise(turbulenceTime, this.windSeed + 20) * 0.2;

    const wind = new THREE.Vector3(sideways, upward, throughCloth);
    wind.multiplyScalar(strength);

    return wind;
  }

  /**
   * Moves every particle by its velocity, gravity, and the wind. Wind only
   * pushes along the cloth's normal, so cloth edge-on to the wind barely moves.
   *
   * @param {THREE.Vector3} wind - The wind acceleration for this step
   */
  moveParticles(wind) {
    const stepSquared = STEP_SECONDS * STEP_SECONDS;

    for (let particle = 0; particle < this.particleCount; particle++) {
      const xIndex = particle * 3;
      const yIndex = xIndex + 1;
      const zIndex = xIndex + 2;

      const normalX = this.normals[xIndex];
      const normalY = this.normals[yIndex];
      const normalZ = this.normals[zIndex];
      const windIntoCloth =
        normalX * wind.x + normalY * wind.y + normalZ * wind.z;

      const accelerationX = normalX * windIntoCloth;
      const accelerationY = normalY * windIntoCloth + GRAVITY;
      const accelerationZ = normalZ * windIntoCloth;

      const velocityX =
        (this.positions[xIndex] - this.previousPositions[xIndex]) * VELOCITY_KEPT;
      const velocityY =
        (this.positions[yIndex] - this.previousPositions[yIndex]) * VELOCITY_KEPT;
      const velocityZ =
        (this.positions[zIndex] - this.previousPositions[zIndex]) * VELOCITY_KEPT;

      this.previousPositions[xIndex] = this.positions[xIndex];
      this.previousPositions[yIndex] = this.positions[yIndex];
      this.previousPositions[zIndex] = this.positions[zIndex];

      this.positions[xIndex] += velocityX + accelerationX * stepSquared;
      this.positions[yIndex] += velocityY + accelerationY * stepSquared;
      this.positions[zIndex] += velocityZ + accelerationZ * stepSquared;
    }
  }

  /**
   * Pulls every linked pair of particles toward its rest distance, each
   * particle closing half of the gap.
   */
  satisfyConstraints() {
    for (const constraint of this.constraints) {
      const first = constraint.first * 3;
      const second = constraint.second * 3;

      const offsetX = this.positions[second] - this.positions[first];
      const offsetY = this.positions[second + 1] - this.positions[first + 1];
      const offsetZ = this.positions[second + 2] - this.positions[first + 2];
      const distance = Math.hypot(offsetX, offsetY, offsetZ);

      if (distance === 0) {
        continue;
      }

      // Each particle moves half of the way back to the rest distance
      const halfStretch = (distance - constraint.restLength) / distance / 2;

      this.positions[first] += offsetX * halfStretch;
      this.positions[first + 1] += offsetY * halfStretch;
      this.positions[first + 2] += offsetZ * halfStretch;

      this.positions[second] -= offsetX * halfStretch;
      this.positions[second + 1] -= offsetY * halfStretch;
      this.positions[second + 2] -= offsetZ * halfStretch;
    }
  }

  /**
   * Pushes any particle that moved into the bar back out to the surface, at
   * the spot it touched last step. Keeping that spot is the bar's grip: without
   * it, a steady wind rolls the fold around the bar until the cloth slides off.
   */
  collideWithBar() {
    for (let particle = 0; particle < this.particleCount; particle++) {
      const xIndex = particle * 3;
      const yIndex = xIndex + 1;
      const zIndex = xIndex + 2;

      // The bar runs along x, so only the y-z distance from its axis matters
      const heightFromBar = this.positions[yIndex] - this.barY;
      const depthFromBar = this.positions[zIndex] - this.barZ;
      const distanceFromAxis = Math.hypot(heightFromBar, depthFromBar);

      if (distanceFromAxis >= this.restingRadius || distanceFromAxis === 0) {
        continue;
      }

      const previousHeightFromBar = this.previousPositions[yIndex] - this.barY;
      const previousDepthFromBar = this.previousPositions[zIndex] - this.barZ;
      const previousDistanceFromAxis = Math.hypot(
        previousHeightFromBar,
        previousDepthFromBar,
      );

      if (previousDistanceFromAxis === 0) {
        // No earlier spot to hold, so push straight out instead
        const pushOut = this.restingRadius / distanceFromAxis;
        this.positions[yIndex] = this.barY + heightFromBar * pushOut;
        this.positions[zIndex] = this.barZ + depthFromBar * pushOut;
        continue;
      }

      // Return to last step's spot along the bar and around it, on the surface
      const toSurface = this.restingRadius / previousDistanceFromAxis;
      this.positions[xIndex] = this.previousPositions[xIndex];
      this.positions[yIndex] = this.barY + previousHeightFromBar * toSurface;
      this.positions[zIndex] = this.barZ + previousDepthFromBar * toSurface;
    }
  }

  /**
   * Pushes any particle inside an upright capsule, such as a player, out to
   * its surface. The capsule has a rounded top, so cloth meeting it slides
   * over instead of catching on an edge. The push isn't added to the previous
   * position, so the cloth keeps the movement as velocity and swings away.
   *
   * @param {Capsule} body - The capsule to push the cloth out of
   */
  pushOutOfBody(body) {
    // The capsule is every point within the radius of its upright center line
    const centerLineTop = body.top - body.radius;

    for (let particle = 0; particle < this.particleCount; particle++) {
      const xIndex = particle * 3;
      const yIndex = xIndex + 1;
      const zIndex = xIndex + 2;

      if (this.positions[yIndex] > body.top) {
        continue;
      }

      // Nearest point on the center line, which never reaches the ground's underside
      const nearestY = Math.min(this.positions[yIndex], centerLineTop);

      const offsetX = this.positions[xIndex] - body.x;
      const offsetY = this.positions[yIndex] - nearestY;
      const offsetZ = this.positions[zIndex] - body.z;
      const distance = Math.hypot(offsetX, offsetY, offsetZ);

      if (distance >= body.radius) {
        continue;
      }

      if (distance === 0) {
        // Exactly on the center line, so there's no direction to push in; pick one
        this.positions[zIndex] = body.z + body.radius;
        continue;
      }

      const pushOut = body.radius / distance;
      this.positions[xIndex] = body.x + offsetX * pushOut;
      this.positions[yIndex] = nearestY + offsetY * pushOut;
      this.positions[zIndex] = body.z + offsetZ * pushOut;
    }
  }

  /**
   * Sorts the particles into hash buckets by grid cell, filling bucketStarts
   * and bucketParticles so a bucket's particles sit side by side in one array.
   * Different cells can share a bucket, which only adds a few extra checks.
   * Also refreshes the box this cloth's particles can reach.
   */
  sortParticlesIntoCells() {
    this.bucketStarts.fill(0);
    this.reach.makeEmpty();

    const particlePosition = new THREE.Vector3();

    // Count the particles in each bucket, then turn the counts into start positions
    for (let particle = 0; particle < this.particleCount; particle++) {
      particlePosition.fromArray(this.positions, particle * 3);
      this.reach.expandByPoint(particlePosition);

      const bucket = this.particleBucket(particle);
      this.particleBuckets[particle] = bucket;
      this.bucketStarts[bucket + 1]++;
    }

    // Grow the box so a particle just outside it can still be reached
    this.reach.expandByScalar(this.minimumGap);

    for (let bucket = 0; bucket < HASH_BUCKETS; bucket++) {
      this.bucketStarts[bucket + 1] += this.bucketStarts[bucket];
    }

    // Place each particle in its bucket's run, counting through each run as it fills
    this.bucketFill.set(this.bucketStarts.subarray(0, HASH_BUCKETS));

    for (let particle = 0; particle < this.particleCount; particle++) {
      const bucket = this.particleBuckets[particle];
      this.bucketParticles[this.bucketFill[bucket]] = particle;
      this.bucketFill[bucket]++;
    }
  }

  /**
   * Pushes apart any particle of this cloth that is closer than the minimum gap
   * to a particle of the other cloth, which may be this same cloth. Both cloths
   * must have sorted their particles into cells since they last moved.
   *
   * @param {Cloth} other - The cloth to keep apart from, or this cloth for self-collision
   */
  collideWith(other) {
    const isSelf = other === this;
    const gap = Math.max(this.minimumGap, other.minimumGap);

    // Cloths whose reach doesn't overlap can't touch
    if (!isSelf && !this.reach.intersectsBox(other.reach)) {
      return;
    }

    for (let particle = 0; particle < this.particleCount; particle++) {
      const cellX = other.cellIndex(this.positions[particle * 3]);
      const cellY = other.cellIndex(this.positions[particle * 3 + 1]);
      const cellZ = other.cellIndex(this.positions[particle * 3 + 2]);

      for (let offsetX = -1; offsetX <= 1; offsetX++) {
        for (let offsetY = -1; offsetY <= 1; offsetY++) {
          for (let offsetZ = -1; offsetZ <= 1; offsetZ++) {
            const bucket = other.cellBucket(
              cellX + offsetX,
              cellY + offsetY,
              cellZ + offsetZ,
            );
            const bucketStart = other.bucketStarts[bucket];
            const bucketEnd = other.bucketStarts[bucket + 1];

            for (let entry = bucketStart; entry < bucketEnd; entry++) {
              const otherParticle = other.bucketParticles[entry];

              // Within one cloth, each pair only needs pushing once
              if (isSelf && otherParticle <= particle) {
                continue;
              }

              this.separateFrom(particle, other, otherParticle, gap);
            }
          }
        }
      }
    }
  }

  /**
   * Finds the hash bucket for the grid cell a particle is in.
   *
   * @param {number} particle - Index of the particle
   * @returns {number} The bucket's index
   */
  particleBucket(particle) {
    const cellX = this.cellIndex(this.positions[particle * 3]);
    const cellY = this.cellIndex(this.positions[particle * 3 + 1]);
    const cellZ = this.cellIndex(this.positions[particle * 3 + 2]);

    return this.cellBucket(cellX, cellY, cellZ);
  }

  /**
   * Finds which grid cell a coordinate falls in along one axis.
   *
   * @param {number} coordinate - A particle's position along one axis, in meters
   * @returns {number} The cell's index along that axis
   */
  cellIndex(coordinate) {
    return Math.floor(coordinate / this.minimumGap);
  }

  /**
   * Hashes a grid cell to a bucket, mixing each axis with a large prime.
   *
   * @param {number} cellX - The cell's index along x
   * @param {number} cellY - The cell's index along y
   * @param {number} cellZ - The cell's index along z
   * @returns {number} The bucket's index, from 0 up to HASH_BUCKETS
   */
  cellBucket(cellX, cellY, cellZ) {
    const mixed =
      Math.imul(cellX, 92837111) ^
      Math.imul(cellY, 689287499) ^
      Math.imul(cellZ, 283923481);

    return mixed & (HASH_BUCKETS - 1);
  }

  /**
   * Pushes a particle of this cloth and a particle of another cloth apart,
   * half each, if they are closer than the gap.
   *
   * @param {number} particle - Index of the particle in this cloth
   * @param {Cloth} other - The cloth the other particle belongs to, which may be this one
   * @param {number} otherParticle - Index of the particle in the other cloth
   * @param {number} gap - The closest the two particles may get, in meters
   */
  separateFrom(particle, other, otherParticle, gap) {
    const first = particle * 3;
    const second = otherParticle * 3;

    const offsetX = other.positions[second] - this.positions[first];
    const offsetY = other.positions[second + 1] - this.positions[first + 1];
    const offsetZ = other.positions[second + 2] - this.positions[first + 2];
    const distance = Math.hypot(offsetX, offsetY, offsetZ);

    if (distance >= gap || distance === 0) {
      return;
    }

    const halfOverlap = (gap - distance) / distance / 2;

    this.positions[first] -= offsetX * halfOverlap;
    this.positions[first + 1] -= offsetY * halfOverlap;
    this.positions[first + 2] -= offsetZ * halfOverlap;

    other.positions[second] += offsetX * halfOverlap;
    other.positions[second + 1] += offsetY * halfOverlap;
    other.positions[second + 2] += offsetZ * halfOverlap;
  }

  /**
   * Updates the mesh to match the particles.
   */
  updateMesh() {
    const geometry = this.mesh.geometry;
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
}

export class ClothSimulation {
  /**
   * Steps several cloths together, so they can collide with each other.
   *
   * @param {Cloth[]} cloths - The cloths to simulate; their positions must share one space
   */
  constructor(cloths) {
    this.cloths = cloths;
    this.elapsedSeconds = 0;
    this.unsimulatedSeconds = 0;
  }

  /**
   * Advances every cloth by the time since the last frame, in fixed steps, and
   * updates their meshes to match.
   *
   * @param {number} deltaTime - Seconds since the last frame
   * @param {Capsule | null} body - A capsule that pushes the cloth aside, such as a player, or null for none
   */
  update(deltaTime, body) {
    this.unsimulatedSeconds += deltaTime;

    let stepsRun = 0;
    while (
      this.unsimulatedSeconds >= STEP_SECONDS &&
      stepsRun < MAX_STEPS_PER_FRAME
    ) {
      this.step(body);
      this.unsimulatedSeconds -= STEP_SECONDS;
      stepsRun++;
    }

    // Drop time the cloth couldn't catch up on, rather than carrying it to the next frame
    if (stepsRun === MAX_STEPS_PER_FRAME) {
      this.unsimulatedSeconds = 0;
    }

    for (const cloth of this.cloths) {
      cloth.updateMesh();
    }
  }

  /**
   * Runs one fixed step: moves the particles, then pulls them back into shape
   * and keeps them out of each other, the body, and the bar.
   *
   * @param {Capsule | null} body - A capsule that pushes the cloth aside, or null for none
   */
  step(body) {
    this.elapsedSeconds += STEP_SECONDS;

    for (const cloth of this.cloths) {
      const wind = cloth.currentWind(this.elapsedSeconds);
      cloth.moveParticles(wind);
    }

    for (let pass = 0; pass < CONSTRAINT_PASSES; pass++) {
      for (const cloth of this.cloths) {
        cloth.satisfyConstraints();
      }

      const isCollisionPass = pass % COLLISION_EVERY === 0;
      if (isCollisionPass) {
        this.collideCloths();
      }

      for (const cloth of this.cloths) {
        if (body) {
          cloth.pushOutOfBody(body);
        }
        cloth.collideWithBar();
      }
    }
  }

  /**
   * Keeps every cloth out of itself and out of every other cloth.
   */
  collideCloths() {
    for (const cloth of this.cloths) {
      cloth.sortParticlesIntoCells();
    }

    for (let first = 0; first < this.cloths.length; first++) {
      for (let second = first; second < this.cloths.length; second++) {
        this.cloths[first].collideWith(this.cloths[second]);
      }
    }
  }
}
