/**
 * Procedural weather, calculated from the time alone so nothing has to be tracked or saved.
 * Time is read in UTC to match the in game calendar
 *
 * @author Jackson Higgins
 */

import { worldNoise } from "./noise.js";
import { Temperature } from "./temperature.js";

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

const PRECIPITATION_PERIOD_HOURS = 40; // Not a multiple of 24, so storms start at different times of day
const PRECIPITATION_OCTAVES = 3; // Layers of noise, so every storm has a different length
const PRECIPITATION_NOISE_ROW = 100; // An integer row gives 1D noise in [-0.5, 0.5], different from the temperature's row
const NOISE_NORMALIZATION_SCALE = 2; // Stretches [-0.5, 0.5] to [-1, 1]
const PRECIPITATION_THRESHOLD = 0.25; // A storm about every 3 days, lasting under an hour to about 35 hours

const FREEZING_FAHRENHEIT = 32; // Snow at or below, rain above

export class Weather {
  /**
   * Create a weather generator.
   *
   * @param {Temperature} temperature The temperature that decides snow or rain.
   * @param {Perlin} noise The noise to sample for storms.
   */
  constructor(temperature = new Temperature(), noise = worldNoise) {
    this.temperature = temperature;
    this.noise = noise;
  }

  /**
   * Check whether it's precipitating (snow or rain) at a given moment.
   *
   * @param {Date} date The moment to sample.
   * @returns {boolean} True when the storm noise is above the threshold.
   */
  isPrecipitatingAt(date) {
    const stormNoise = this.getStormNoise(date);
    return stormNoise > PRECIPITATION_THRESHOLD;
  }

  /**
   * Check whether it's snowing at a given moment: precipitating at or below 32°F.
   *
   * @param {Date} date The moment to sample.
   * @returns {boolean} True when it's precipitating and freezing.
   */
  isSnowingAt(date) {
    const isPrecipitating = this.isPrecipitatingAt(date);
    const stormFahrenheit = this.temperature.getFahrenheitAt(date);
    return isPrecipitating && stormFahrenheit <= FREEZING_FAHRENHEIT;
  }

  /**
   * Check whether it's raining at a given moment: precipitating above 32°F.
   *
   * @param {Date} date The moment to sample.
   * @returns {boolean} True when it's precipitating and above freezing.
   */
  isRainingAt(date) {
    const isPrecipitating = this.isPrecipitatingAt(date);
    const stormFahrenheit = this.temperature.getFahrenheitAt(date);
    return isPrecipitating && stormFahrenheit > FREEZING_FAHRENHEIT;
  }

  /**
   * Get the storm noise: fbm1D(totalHours ÷ 40) with 3 octaves, normalized to [−1, 1].
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The storm noise, between −1 and 1.
   */
  getStormNoise(date) {
    const totalHours = date.getTime() / MILLISECONDS_PER_HOUR;
    const noiseInput = totalHours / PRECIPITATION_PERIOD_HOURS;
    const rawNoise = this.noise.fbm(noiseInput, PRECIPITATION_NOISE_ROW, PRECIPITATION_OCTAVES);
    const scaledNoise = rawNoise * NOISE_NORMALIZATION_SCALE;
    return Math.max(-1, Math.min(1, scaledNoise));
  }
}
