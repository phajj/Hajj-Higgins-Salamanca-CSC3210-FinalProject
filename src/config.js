/**
 * World settings shared across modules.
 */

// Where the cabin is on Earth, in degrees. Positive is north of the equator, negative is south.
// Locations:
// Boston, MA: 42.36
// Miami, FL: 25.76
// Sydney, AU: -33.87 (in the southern hemisphere)
// The equator: 0
export const LATITUDE_DEGREES = 42.36; // Boston

// Every year is 365 days: the project has no leap years, so the clock skips February 29th.
export const DAYS_PER_YEAR = 365;

// The campsite location and dimensions in the world
export const CAMPSITE = { x: 0, z: -20, inner: 10, outer: 16 };
