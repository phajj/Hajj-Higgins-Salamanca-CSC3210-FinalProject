/**
 * Procedural world temperature in °F, built from a yearly curve, a daily cycle, and noise.
 * Time is read in UTC to match the in game calendar
 *
 * @author Jackson Higgins
 */

import { getCurrentDate } from "./calendar.js";
import { worldNoise } from "./noise.js";

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;
const DAYS_PER_YEAR = 365;
const HOURS_PER_DAY = 24;

const YEARLY_MEAN_FAHRENHEIT = 50;
const YEARLY_AMPLITUDE_FAHRENHEIT = 42;
const COLDEST_DAY_OF_YEAR = 20; // January 20th

const DAILY_AMPLITUDE_FAHRENHEIT = 4;
const WARMEST_HOUR = 15; // 3 p.m.

const NOISE_AMPLITUDE_FAHRENHEIT = 4;
const NOISE_PERIOD_HOURS = 72;
const NOISE_ROW = 0; // An integer row turns the 2D noise into 1D noise in [-0.5, 0.5]
const NOISE_NORMALIZATION_SCALE = 2; // Stretches [-0.5, 0.5] to [-1, 1]

const MINIMUM_FAHRENHEIT = 0; // Keeps the coldest nights in single digits
const MAXIMUM_FAHRENHEIT = 99; // Keeps the hottest days in the 90s

export class Temperature {
  /**
   * Create a temperature generator.
   *
   * @param {Perlin} noise The noise to sample for warm spells and cold snaps.
   */
  constructor(noise = worldNoise) {
    this.noise = noise;
  }

  /**
   * Get the temperature at the current in game time.
   *
   * @returns {number} The current temperature in °F, between 0 and 99.
   */
  getCurrentFahrenheit() {
    const currentDate = getCurrentDate();
    return this.getFahrenheitAt(currentDate);
  }

  /**
   * Get the temperature at a given moment, clamped to 0–99°F.
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The temperature in °F, between 0 and 99.
   */
  getFahrenheitAt(date) {
    const yearlyFahrenheit = this.getYearlyFahrenheit(date);
    const dailyFahrenheit = this.getDailyFahrenheit(date);
    const noiseFahrenheit = this.getNoiseFahrenheit(date);
    const unclampedFahrenheit = yearlyFahrenheit + dailyFahrenheit + noiseFahrenheit;
    return Math.max(MINIMUM_FAHRENHEIT, Math.min(MAXIMUM_FAHRENHEIT, unclampedFahrenheit));
  }

  /**
   * Get the seasonal temperature: 50 − 42 × cos(2π × (dayOfYear − 20) ÷ 365).
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The seasonal temperature in °F, between 8 and 92.
   */
  getYearlyFahrenheit(date) {
    const dayOfYear = getDayOfYear(date);
    const yearFraction = (dayOfYear - COLDEST_DAY_OF_YEAR) / DAYS_PER_YEAR;
    const yearAngle = 2 * Math.PI * yearFraction;
    return YEARLY_MEAN_FAHRENHEIT - YEARLY_AMPLITUDE_FAHRENHEIT * Math.cos(yearAngle);
  }

  /**
   * Get the daily offset: 4 × cos(2π × (hour − 15) ÷ 24).
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The daily offset in °F, between −4 and 4.
   */
  getDailyFahrenheit(date) {
    const hourOfDay = getHourOfDay(date);
    const dayFraction = (hourOfDay - WARMEST_HOUR) / HOURS_PER_DAY;
    const dayAngle = 2 * Math.PI * dayFraction;
    return DAILY_AMPLITUDE_FAHRENHEIT * Math.cos(dayAngle);
  }

  /**
   * Get the noise offset: 4 × perlin1D(totalHours ÷ 72), with perlin1D normalized to [−1, 1].
   *
   * @param {Date} date The moment to sample.
   * @returns {number} The noise offset in °F, between −4 and 4.
   */
  getNoiseFahrenheit(date) {
    const totalHours = date.getTime() / MILLISECONDS_PER_HOUR;
    const noiseInput = totalHours / NOISE_PERIOD_HOURS;
    const rawNoise = this.noise.noise(noiseInput, NOISE_ROW);
    const scaledNoise = rawNoise * NOISE_NORMALIZATION_SCALE;
    const normalizedNoise = Math.max(-1, Math.min(1, scaledNoise));
    return NOISE_AMPLITUDE_FAHRENHEIT * normalizedNoise;
  }
}

/**
 * Get the day of the year, counting midnight on January 1st as day 1.
 * Includes the fraction of the current day so the yearly curve doesn't jump at midnight.
 *
 * @param {Date} date The moment to read.
 * @returns {number} The UTC day of the year, from 1 up to (but not including) 367.
 */
function getDayOfYear(date) {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const millisecondsIntoYear = date.getTime() - startOfYear;
  return millisecondsIntoYear / MILLISECONDS_PER_DAY + 1;
}

/**
 * Get the hour of the day, including the fraction of the current hour.
 *
 * @param {Date} date The moment to read.
 * @returns {number} The UTC hour of the day, from 0 up to (but not including) 24.
 */
function getHourOfDay(date) {
  const millisecondsIntoDay = date.getTime() % MILLISECONDS_PER_DAY;
  return millisecondsIntoDay / MILLISECONDS_PER_HOUR;
}
