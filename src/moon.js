import * as THREE from "three";
import { LATITUDE_DEGREES } from "./config.js";
import { getCurrentDate, getDayOfYear, getDaysInYear, getHourOfDay } from "./calendar.js";
import { ORBIT_RADIUS, castTerrainShadows, followPlayer, hourAngle, sunAltitude, sunDeclination, sunDirection } from "./sun.js";

/**
 * The moon: a sphere with a cool blue directional light, its phase set by the real lunar cycle.
 * It follows the sun's path, delayed by phase × 24 hours, so a full moon rises at sunset (See docs/math.md)
 * (assisted by Claude Code)
 * @author Peter Hajj
 */

const MOON_SIZE = 3;
const MOON_COLOR = 0xc8ccd4;
const LIGHT_COLOR = 0x8fa8ff;
const MAX_LIGHT_INTENSITY = 0.4;
const FULL_BRIGHTNESS_ALTITUDE = 40; // Degrees up where the light reaches full brightness (same as the sun)
const SHADOW_FADE_SUN_ALTITUDE = 10; // Degrees the sun is up when moon shadows have fully faded out
const PIVOT_FORWARD = new THREE.Vector3(0, 0, -1); // Where the moon sits on its pivot
const HOURS_PER_DAY = 24;
const MILLISECONDS_PER_DAY = HOURS_PER_DAY * 60 * 60 * 1000;
// Average time from one new moon to the next (the mean synodic month)
// Source: https://en.wikipedia.org/wiki/Lunar_month
const LUNAR_CYCLE_DAYS = 29.530588853;
// A known new moon, January 6th, 2000 at 18:14 UTC
// Source: NASA, Phases of the Moon: 1901 to 2000, https://eclipse.gsfc.nasa.gov/phase/phases1901.html
const REFERENCE_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/**
 * How far the moon is through its cycle (See docs/math.md)
 * phase = days since a known new moon / 29.53, keeping only the fraction
 * @param {Date} date:
 * @returns {number} 0 is a new moon, 0.5 is full, near 1 is back toward new
 */
function moonPhase(date) {
  const cycles = (date.getTime() - REFERENCE_NEW_MOON) / MILLISECONDS_PER_DAY / LUNAR_CYCLE_DAYS;
  return ((cycles % 1) + 1) % 1; // Kept between 0 and 1, even before the reference date
}

// Shaders by Claude Code:
const vertexShader = `
  uniform float phase;
  uniform float waxingSide;
  varying vec3 vNormal;
  varying vec3 vLight;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    // Directions as the player sees the moon: toward the player, and the screen's right
    vec3 toViewer = normalize(-(modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toViewer));
    // Light from behind at a new moon, the side at a quarter, the player at full
    float angle = 6.2831853 * phase;
    vLight = waxingSide * sin(angle) * right - cos(angle) * toViewer;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform vec3 moonColor;
  varying vec3 vNormal;
  varying vec3 vLight;

  void main() {
    // 1 facing the light, 0 facing away, with a slightly soft edge
    float lit = smoothstep(-0.03, 0.03, dot(normalize(vNormal), vLight));
    // The dark side is see-through so the sky shows behind it, like the real moon by day
    if (lit <= 0.0) discard;
    gl_FragColor = vec4(moonColor, lit);
    #include <colorspace_fragment>
  }
`;

export class Moon {
  constructor() {
    this.pivot = new THREE.Group();

    // No fog or tone mapping so its color isn't washed out into the sky
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        moonColor: { value: new THREE.Color(MOON_COLOR) },
        phase: { value: 0 },
        // Waxing moons are lit from the right in the north, from the left in the south
        waxingSide: { value: LATITUDE_DEGREES >= 0 ? 1 : -1 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(MOON_SIZE, 32, 16), this.material);
    this.mesh.position.set(0, 0, -ORBIT_RADIUS);
    this.pivot.add(this.mesh);

    // Shines from the moon's position toward its target, which follows the player
    this.light = new THREE.DirectionalLight(LIGHT_COLOR, 0);
    this.light.position.copy(this.mesh.position);
    this.pivot.add(this.light);
    castTerrainShadows(this.light);
  }

  /**
   * Moves the moon and sets its phase and light from the in game clock.
   * Call once per frame after the sun's update.
   * @param {THREE.Vector3} playerPosition: where the player is
   * @param {import("./sun.js").Sun} sun: to know when the sun is down
   */
  update(playerPosition, sun) {
    const date = getCurrentDate();
    const phase = moonPhase(date);
    this.material.uniforms.phase.value = phase;

    // Where the sun was phase × 24 hours ago (See docs/math.md)
    const declination = sunDeclination(getDayOfYear(date), getDaysInYear(date));
    const hour = hourAngle(getHourOfDay(date) - phase * HOURS_PER_DAY);
    const direction = sunDirection(declination, hour);
    this.pivot.quaternion.setFromUnitVectors(PIVOT_FORWARD, direction);
    followPlayer(this.pivot, this.light, playerPosition, direction);

    // Brightness = maximum × lit fraction × how high the moon is (See docs/math.md)
    const litFraction = (1 - Math.cos(2 * Math.PI * phase)) / 2;
    const height = THREE.MathUtils.smoothstep(sunAltitude(declination, hour), 0, FULL_BRIGHTNESS_ALTITUDE);
    this.light.intensity = MAX_LIGHT_INTENSITY * litFraction * height;
    // Moon shadows fade out as the sun rises (and back in as it sets)
    const shadowStrength = 1 - THREE.MathUtils.smoothstep(sun.altitude, 0, SHADOW_FADE_SUN_ALTITUDE);
    this.light.shadow.intensity = shadowStrength;
    // Skip the shadow map when it can't be seen
    this.light.castShadow = shadowStrength > 0 && this.light.intensity > 0;
  }
}
