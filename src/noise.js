/**
 * Shared Perlin noise
 * Assisted by Claude Code
 * (moved out of terrain.js, originally copied from project 5)
 * @author Laura Salamanca
 *
 * The terrain, the temperature, and the weather all sample `worldNoise`, so they share one permutation table built from
 * WORLD_SEED. The same seed always gives the same terrain, and the same temperature and weather for a given date.
 */

export const WORLD_SEED = 3210; // Change this to generate a different world
const RANDOM_RANGE = 2 ** 32; // Seeded random numbers wrap around at this value

// Perlin noise creation
export class Perlin {
  /**
   * Creates a permutation table shuffled from the seed, so the same seed always gives the same noise.
   *
   * @param {number} seed A whole number from 0 up to RANDOM_RANGE; each one gives a different shuffle.
   */
  constructor(seed) {
    const random = createSeededRandom(seed);
    const shuffled = [];
    for (let i = 0; i < 256; i++) {
      shuffled.push(i);
    }
    for (let i = 255; i > 0; i--) {
      // Fisher-Yates shuffle
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    this.perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.perm[i] = shuffled[i & 255];
  }

  /**
   * Fade function for smooth interpolation.
   * @param {number} t: offset within a grid cell, in [0, 1]
   * @returns {number} the eased offset, in [0, 1]
   */
  fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  /**
   * Gradient to calculate the dot product with the offset vector.
   * @param {number} h: hashed corner value; its low two bits pick the gradient
   * @param {number} x: x offset from the corner
   * @param {number} y: y offset from the corner
   * @returns {number} the dot product of the chosen gradient and the offset
   */
  grad(h, x, y) {
    switch (h & 3) {
      case 0:
        return x + y;
      case 1:
        return -x + y;
      case 2:
        return x - y;
      default:
        return -x - y;
    }
  }

  /**
   * Calculates Perlin noise at the given (x, y) coordinates.
   * @param {number} x
   * @param {number} y
   * @returns {number} noise value, roughly in [-1, 1]
   */
  noise(x, y) {
    const X = Math.floor(x) & 255,
      Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = this.fade(x),
      v = this.fade(y);
    const P = this.perm;
    const aa = P[P[X] + Y],
      ab = P[P[X] + Y + 1];
    const ba = P[P[X + 1] + Y],
      bb = P[P[X + 1] + Y + 1];
    const l1 = this.grad(aa, x, y) * (1 - u) + this.grad(ba, x - 1, y) * u;
    const l2 =
      this.grad(ab, x, y - 1) * (1 - u) + this.grad(bb, x - 1, y - 1) * u;
    return l1 * (1 - v) + l2 * v;
  }

  /**
   * Fractal Brownian motion: layer octaves of noise.
   * @param {number} x
   * @param {number} y
   * @param {number} octaves: how many layers to add
   * @param {number} lacunarity: frequency multiplier between layers
   * @param {number} gain: amplitude multiplier between layers
   * @returns {number} the layered noise, normalized back to roughly [-1, 1]
   */
  fbm(x, y, octaves = 5, lacunarity = 2.0, gain = 0.5) {
    let amp = 1,
      freq = 1,
      sum = 0,
      norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.noise(x * freq, y * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  }
}

/** The one noise instance (and so the one seed) the whole world samples from. */
export const worldNoise = new Perlin(WORLD_SEED);

/**
 * Create a random number generator that always gives the same sequence for the same seed.
 * Each number is the previous one times a constant plus a constant, wrapped around RANDOM_RANGE
 * (a linear congruential generator).
 *
 * @param {number} seed A whole number from 0 up to RANDOM_RANGE to start the sequence from.
 * @returns {() => number} A function that returns the next number in the sequence, in [0, 1).
 * 
 * Assisted by Claude Code
 */
function createSeededRandom(seed) {
  let state = seed;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) % RANDOM_RANGE;
    return state / RANDOM_RANGE;
  };
}
