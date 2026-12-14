import * as THREE from "three";
import { LATITUDE_DEGREES } from "./config.js";
import { getCurrentDate, getDayOfYear, getDaysInYear, getHourOfDay } from "./calendar.js";

/**
 * The sun: a glowing sphere with a directional light, placed in the sky by the in game clock.
 * Both sit on a pivot that follows the player, so turning the pivot moves them together.
 *
 * (copied from project 5)
 * @author Jackson Higgins
 */

export const ORBIT_RADIUS = 150; // Distance from the player (kept inside the camera's far plane of 200)
const SUN_SIZE = 3; // About 2° wide in the sky from 150 away (the real sun is 0.5°, bigger so it's easy to spot)
const SUN_COLOR = 0xfff2a0;
const HORIZON_COLOR = new THREE.Color(0xff4a1a); // Red-orange, when the sun is at the horizon
const OVERHEAD_COLOR = new THREE.Color(SUN_COLOR);
const LIGHT_INTENSITY = 2; // Full brightness, once the sun is high enough
const WHITE_ALTITUDE = 20; // Degrees up where the sun is fully white (below Boston's lowest noon sun, 24°)
const FULL_BRIGHTNESS_ALTITUDE = 40; // Degrees up where the light reaches full brightness
const SHADOW_EXTENT = 80; // How far from the player shadows reach (past this the fog hides them)
const SHADOW_MAP_SIZE = 4096; // Shadow texture resolution (higher = sharper shadows)
const SHADOW_TEXEL_SIZE = (2 * SHADOW_EXTENT) / SHADOW_MAP_SIZE; // World units covered by one shadow pixel
const PIVOT_FORWARD = new THREE.Vector3(0, 0, -1); // Where the sun sits on its pivot
const AXIAL_TILT_DEGREES = 23.44; // Earth's tilt
const DAYS_AFTER_WINTER_SOLSTICE = 10; // Jan 1st is ~10 days after the December solstice
const DEGREES_PER_HOUR = 15; // 360° / 24 hours
const SOLAR_NOON_HOUR = 12;

/**
 * The sun's declination: its angle above (+) or below (-) the equator.
 * δ = -23.44° × cos(360°/days in year × (day + 10)). See docs/math.md.
 * @param {number} dayOfYear: day of the year (Jan 1st is 1), from getDayOfYear()
 * @param {number} daysInYear: 365, or 366 in a leap year, from getDaysInYear()
 * @returns {number} declination in degrees, from -23.44 (Dec solstice) to +23.44 (Jun solstice)
 * (assisted by Claude Code)
 */
export function sunDeclination(dayOfYear, daysInYear) {
  const yearAngle = THREE.MathUtils.degToRad((360 / daysInYear) * (dayOfYear + DAYS_AFTER_WINTER_SOLSTICE));
  return -AXIAL_TILT_DEGREES * Math.cos(yearAngle);
}

/**
 * How far the sun has moved since noon. 
 * The sun moves 15 degrees across the sky every hour (See docs/math.md)
 * @param {number} hourOfDay
 * @returns {number}
 */
export function hourAngle(hourOfDay) {
  return DEGREES_PER_HOUR * (hourOfDay - SOLAR_NOON_HOUR);
}

/**
 * How high the sun is in the sky (See docs/math.md)
 * @param {number} declinationDegrees: the sun's declination for the day, from sunDeclination()
 * @param {number} hourAngleDegrees: the time of day as an angle, from hourAngle()
 * @param {number} latitudeDegrees: how far north we are (defaults to Boston)
 * @returns {number} the sun's height in degrees
 * (assisted by Claude Code)
 */
export function sunAltitude(declinationDegrees, hourAngleDegrees, latitudeDegrees = LATITUDE_DEGREES) {
  const latitude = THREE.MathUtils.degToRad(latitudeDegrees);
  const declination = THREE.MathUtils.degToRad(declinationDegrees);
  const hour = THREE.MathUtils.degToRad(hourAngleDegrees);
  const sinAltitude =
    Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hour);
  // Clamp so rounding can't push asin out of range
  return THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sinAltitude, -1, 1)));
}

/**
 * The hours of sunrise and sunset, from cos H₀ = -tan φ tan δ (see docs/math.md)
 * @param {number} declinationDegrees: the sun's declination for the day, from sunDeclination()
 * @param {number} latitudeDegrees: how far north we are (see config.js for LATITUDE_DEGREES)
 * @returns {{ sunrise: number, sunset: number }} 
 * (assisted by Claude Code)
 */
export function sunriseSunset(declinationDegrees, latitudeDegrees = LATITUDE_DEGREES) {
  const latitude = THREE.MathUtils.degToRad(latitudeDegrees);
  const declination = THREE.MathUtils.degToRad(declinationDegrees);
  // Clamped for places where the sun never sets (or never rises) that day
  const cosSunriseAngle = THREE.MathUtils.clamp(-Math.tan(latitude) * Math.tan(declination), -1, 1);
  const sunriseAngle = THREE.MathUtils.radToDeg(Math.acos(cosSunriseAngle));
  return {
    sunrise: SOLAR_NOON_HOUR - sunriseAngle / DEGREES_PER_HOUR,
    sunset: SOLAR_NOON_HOUR + sunriseAngle / DEGREES_PER_HOUR,
  };
}

/**
 * Which way the sun is from the terrain's center, as a unit vector.
 * The world's axes are x = east, y = up, z = south (see docs/math.md)
 * @param {number} declinationDegrees: the sun's declination for the day, from sunDeclination()
 * @param {number} hourAngleDegrees: the time of day as an angle, from hourAngle()
 * @param {number} latitudeDegrees: how far north we are (see config.js for LATITUDE_DEGREES)
 * @returns {THREE.Vector3} direction to the sun
 * (assisted by Claude Code)
 */
export function sunDirection(declinationDegrees, hourAngleDegrees, latitudeDegrees = LATITUDE_DEGREES) {
  const latitude = THREE.MathUtils.degToRad(latitudeDegrees);
  const declination = THREE.MathUtils.degToRad(declinationDegrees);
  const hour = THREE.MathUtils.degToRad(hourAngleDegrees);
  const east = -Math.cos(declination) * Math.sin(hour);
  const north =
    Math.cos(latitude) * Math.sin(declination) - Math.sin(latitude) * Math.cos(declination) * Math.cos(hour);
  const up = Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hour);
  return new THREE.Vector3(east, up, -north);
}

export class Sun {
  constructor() {
    this.pivot = new THREE.Group();

    // Basic material so the sun is always fully bright, whatever the lighting.
    // Fog and tone mapping are off so its color isn't washed out into the sky.
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_SIZE, 32, 16),
      new THREE.MeshBasicMaterial({ color: SUN_COLOR, fog: false, toneMapped: false })
    );
    this.mesh.position.set(0, 0, -ORBIT_RADIUS);
    this.pivot.add(this.mesh);

    // Shines from the sun's position toward its target, which follows the player
    this.light = new THREE.DirectionalLight(SUN_COLOR, LIGHT_INTENSITY);
    this.light.position.copy(this.mesh.position);
    this.pivot.add(this.light);

    castTerrainShadows(this.light);
    this.update();
  }

  /**
   * Moves the sun based on the in-game clock's current date and time.
   * (assisted by Claude Code)
   * @param {THREE.Vector3} playerPosition: where the player is
   */
  update(playerPosition = this.pivot.position) {
    const date = getCurrentDate();
    const declination = sunDeclination(getDayOfYear(date), getDaysInYear(date));
    const hour = hourAngle(getHourOfDay(date));

    this.altitude = sunAltitude(declination, hour);
    this.direction = sunDirection(declination, hour);
    ({ sunrise: this.sunrise, sunset: this.sunset } = sunriseSunset(declination));

    this.pivot.quaternion.setFromUnitVectors(PIVOT_FORWARD, this.direction);
    followPlayer(this.pivot, this.light, playerPosition, this.direction);
    this._updateColor();
  }

  /**
   * Blends the sun from red-orange at the horizon to warm white
   * Brightens its light as it rises (see docs/math.md)
   * (assisted by Claude Code)
   */
  _updateColor() {
    const whiteness = THREE.MathUtils.smoothstep(this.altitude, 0, WHITE_ALTITUDE);
    this.light.color.lerpColors(HORIZON_COLOR, OVERHEAD_COLOR, whiteness);
    this.mesh.material.color.copy(this.light.color);

    const brightness = THREE.MathUtils.smoothstep(this.altitude, 0, FULL_BRIGHTNESS_ALTITUDE);
    this.light.intensity = LIGHT_INTENSITY * brightness;
    // Below the horizon the sun's light is off and its shadows fade in with its brightness as it rises
    this.light.castShadow = this.altitude > 0;
  }
}

/**
 * Makes a light that circles on the pivot cast shadows over everything the player can see.
 * Its shadow camera is a box looking from the light toward the player.
 * @param {THREE.DirectionalLight} light
 */
export function castTerrainShadows(light) {
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  const shadowCamera = light.shadow.camera;
  shadowCamera.left = shadowCamera.bottom = -SHADOW_EXTENT;
  shadowCamera.right = shadowCamera.top = SHADOW_EXTENT;
  shadowCamera.near = 1;
  shadowCamera.far = ORBIT_RADIUS + SHADOW_EXTENT;
  light.shadow.bias = -0.0005; // Stops surfaces from shadowing themselves in stripes
  light.shadow.normalBias = 0.03; // Same, for surfaces the light hits at a low angle (assisted by Claude Code)
}

// Reused every frame by followPlayer()
const shadowRotation = new THREE.Matrix4();
const shadowRotationInverse = new THREE.Matrix4();
const shadowCenter = new THREE.Vector3();
const ORIGIN = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Centers a light's pivot and shadow on the player, snapped to whole shadow pixels.
 * Without the snap, the shadow pixels slide across the world as the player walks
 * and shadow edges flicker. Call after the pivot has been rotated for this frame.
 * (assisted by Claude Code)
 * @param {THREE.Group} pivot: the pivot the light sits on
 * @param {THREE.DirectionalLight} light
 * @param {THREE.Vector3} playerPosition: where the player is
 * @param {THREE.Vector3} lightDirection: direction from the player toward the light
 */
export function followPlayer(pivot, light, playerPosition, lightDirection) {
  // Same rotation three.js gives the shadow camera when it looks at the target
  shadowRotation.lookAt(lightDirection, ORIGIN, UP);
  shadowRotationInverse.copy(shadowRotation).transpose();

  // Round the player's position across the light's view to whole shadow pixels
  shadowCenter.copy(playerPosition).applyMatrix4(shadowRotationInverse);
  shadowCenter.x = Math.round(shadowCenter.x / SHADOW_TEXEL_SIZE) * SHADOW_TEXEL_SIZE;
  shadowCenter.y = Math.round(shadowCenter.y / SHADOW_TEXEL_SIZE) * SHADOW_TEXEL_SIZE;
  shadowCenter.applyMatrix4(shadowRotation);

  pivot.position.copy(shadowCenter);
  light.target.position.copy(shadowCenter);
}
