import * as THREE from "three";

/**
 * The sky is a skybox around the player, colored by the sun's altitude.
 * The whole sky goes from black at night through purple twilight to blue by day.
 * During sun rises/sets, only the edge of the sky near the sun glows pink, red and orange
 * (assisted by Claude Code)
 * @author Peter Hajj
 */

const SKY_RADIUS = 190; // Inside the camera's view distance of 200

// Each color is reached at its sun altitude and smoothly blends
const SKY_COLORS = [
  { altitude: -10, color: new THREE.Color(0x000000) }, // Night
  { altitude: -5, color: new THREE.Color(0x2b1d4a) }, // Deep purple twilight
  { altitude: 0, color: new THREE.Color(0x45578a) }, // Dusky blue, sun on the horizon
  { altitude: 12, color: new THREE.Color(0x5fa8d3) }, // Day blue
];
const GLOW_COLORS = [
  { altitude: -2, color: new THREE.Color(0xc0607e) }, // Pink
  { altitude: 1, color: new THREE.Color(0xd8432f) }, // Red
  { altitude: 4, color: new THREE.Color(0xf28c38) }, // Orange
];

const GLOW_START = [-8, -2];
const GLOW_END = [4, 15];

// By Claude Code:
const vertexShader = `
  varying vec3 vDirection;
  void main() {
    vDirection = position; // The dome is centered on the player, so this is the view direction
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// By Claude Code:
const fragmentShader = `
  uniform vec3 skyColor;
  uniform vec3 glowColor;
  uniform float glowStrength;
  uniform vec3 sunDirection;
  varying vec3 vDirection;

  void main() {
    vec3 direction = normalize(vDirection);
    // 1 looking right at the sun, 0 looking 90° or more away from it
    float nearSun = max(dot(direction, sunDirection), 0.0);
    // 1 at the horizon, 0 from about 35° up
    float nearHorizon = 1.0 - smoothstep(0.0, 0.6, abs(direction.y));
    float glow = glowStrength * pow(nearSun, 3.0) * nearHorizon;
    gl_FragColor = vec4(mix(skyColor, glowColor, glow), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Sky {
  constructor() {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        skyColor: { value: new THREE.Color() },
        glowColor: { value: new THREE.Color() },
        glowStrength: { value: 0 },
        sunDirection: { value: new THREE.Vector3(0, 1, 0) },
      },
      vertexShader,
      fragmentShader,
      side: THREE.BackSide, // Seen from inside
      depthWrite: false,
      depthTest: false,
    });
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(SKY_RADIUS, 32, 16),
      this.material,
    );
    this.mesh.renderOrder = -1; // Drawn first, so everything else draws over it
    this.mesh.frustumCulled = false;
  }

  /**
   * Centers the sky on the player and colors it for where the sun is.
   * @param {import("./sun.js").Sun} sun
   * @param {THREE.Vector3} playerPosition
   */
  update(sun, playerPosition) {
    const uniforms = this.material.uniforms;
    this.mesh.position.copy(playerPosition);
    uniforms.sunDirection.value.copy(sun.direction);
    blendColors(SKY_COLORS, sun.altitude, uniforms.skyColor.value);
    blendColors(GLOW_COLORS, sun.altitude, uniforms.glowColor.value);
    uniforms.glowStrength.value =
      THREE.MathUtils.smoothstep(sun.altitude, ...GLOW_START) *
      (1 - THREE.MathUtils.smoothstep(sun.altitude, ...GLOW_END));
  }

  /**
   * Synchronizes the fog color with the current sky.
   *
   * @param {THREE.Fog} fog - The scene's fog
   */
  updateFog(fog) {
    if (!fog) return;

    const uniforms = this.material.uniforms;

    // Match the current sky color
    fog.color.copy(uniforms.skyColor.value);

    // Incorporate sunrise and sunset colors
    fog.color.lerp(
      uniforms.glowColor.value,
      uniforms.glowStrength.value * 0.25,
    );
  }
}
/**
 * Sets a color to the blend of the two colors the altitude falls between.
 * @param {{ altitude: number, color: THREE.Color }[]} colors: sorted by altitude
 * @param {number} altitude: the sun's altitude in degrees
 * @param {THREE.Color} target: the color to change
 */
function blendColors(colors, altitude, target) {
  const first = colors[0];
  const last = colors[colors.length - 1];
  if (altitude <= first.altitude) return target.copy(first.color);
  if (altitude >= last.altitude) return target.copy(last.color);

  const nextIndex = colors.findIndex((stop) => stop.altitude > altitude);
  const below = colors[nextIndex - 1];
  const above = colors[nextIndex];
  const blend = THREE.MathUtils.smoothstep(
    altitude,
    below.altitude,
    above.altitude,
  );
  return target.lerpColors(below.color, above.color, blend);
}
