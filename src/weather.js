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

const AVERAGE_WINDOW_HOURS = 72; // 3 days
const AVERAGE_SAMPLE_SPACING_HOURS = 6; // Divides 24 evenly, so the daily cycle cancels out

const FULLY_COLD_FAHRENHEIT = 28; // A 3-day average at or below this is a fully cold stretch
const FULLY_WARM_FAHRENHEIT = 36; // A 3-day average at or above this is a fully warm stretch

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
   * Get the average temperature over the past 3 days, sampled every 6 hours.
   * The 12 samples are now, 6 hours ago, ... 66 hours ago.
   *
   * @param {Date} date The moment to sample back from.
   * @returns {number} The average temperature in °F, between 0 and 99.
   */
  getThreeDayAverageFahrenheitAt(date) {
    const sampleCount = AVERAGE_WINDOW_HOURS / AVERAGE_SAMPLE_SPACING_HOURS;
    let totalFahrenheit = 0;
    for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex++) {
      const hoursAgo = sampleIndex * AVERAGE_SAMPLE_SPACING_HOURS;
      const sampleDate = new Date(date.getTime() - hoursAgo * MILLISECONDS_PER_HOUR);
      totalFahrenheit += this.temperature.getFahrenheitAt(sampleDate);
    }
    return totalFahrenheit / sampleCount;
  }

  /**
   * Get how much snow covers the ground, from the 3-day average: full at or below 28°F, none at or above 36°F.
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The snow cover, from 0 (none) to 1 (full).
   */
  getSnowCoverAt(date) {
    const averageFahrenheit = this.getThreeDayAverageFahrenheitAt(date);
    return getColdStretchAmount(averageFahrenheit);
  }

  /**
   * Get how much of the pond is frozen, from the 3-day average: frozen solid at or below 28°F, liquid at or above 36°F.
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The ice amount, from 0 (liquid water) to 1 (frozen solid).
   */
  getIceAmountAt(date) {
    const averageFahrenheit = this.getThreeDayAverageFahrenheitAt(date);
    return getColdStretchAmount(averageFahrenheit);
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

/**
 * Blend a 3-day average into how cold the stretch has been: 1 at or below 28°F, 0 at or above 36°F,
 * and a straight line in between.
 *
 * @param {number} averageFahrenheit The 3-day average temperature in °F.
 * @returns {number} The amount, from 0 (warm stretch) to 1 (cold stretch).
 */
function getColdStretchAmount(averageFahrenheit) {
  const blendRange = FULLY_WARM_FAHRENHEIT - FULLY_COLD_FAHRENHEIT;
  const degreesBelowWarm = FULLY_WARM_FAHRENHEIT - averageFahrenheit;
  const unclampedAmount = degreesBelowWarm / blendRange;
  return Math.max(0, Math.min(1, unclampedAmount));
}
