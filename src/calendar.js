/**
 * In game clock that tells subscribers when a new hour, day, or month starts.
 * Time is kept in UTC
 * 
 * @author Jackson Higgins
 */

const MILLISECONDS_PER_MINUTE = 60 * 1000;
const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;
const MONTHS_PER_YEAR = 12;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // No leap years: adds up to DAYS_PER_YEAR
// Days in all the months before each month, e.g. March starts after 31 + 28 = 59 days
const DAYS_BEFORE_MONTH = DAYS_IN_MONTH.map((_, month) =>
    DAYS_IN_MONTH.slice(0, month).reduce((total, days) => total + days, 0)
);
const START_TIME = Date.UTC(2026, 0, 1, 6, 0); // January 1st, 2026 at 6:00 AM

let timeSpeed = 10; // In game minutes per real second
let currentTime = START_TIME;
let subscribers = [];

/**
 * Register a callback to run at the start of every in game hour.
 *
 * @param {(timeChange: { date: Date, isNewHour: boolean, isNewDay: boolean, isNewMonth: boolean }) => void} subscriber
 */
export function subscribe(subscriber) {
    subscribers.push(subscriber);
}

/**
 * Change how fast in game time passes.
 *
 * @param {number} speed In game minutes per real second.
 */
export function setTimeSpeed(speed) {
    timeSpeed = speed;
}

/**
 * Get the current in game date 
 *
 * @returns {Date} A copy of the current in game date.
 */
export function getCurrentDate() {
    return new Date(currentTime);
}

/**
 * Get the day of the year (UTC), counting midnight on January 1st as day 1.
 * Includes the fraction of the current day so curves that use it (sun, temperature) don't jump at midnight:
 * noon on January 1st is 1.5, and the last moment of December 31st is just under 366.
 * The project has no leap years: every year is DAYS_PER_YEAR days, and February 29th counts as February 28th.
 * (assisted by Claude Code)
 *
 * @param {Date} date The moment to read.
 * @returns {number} The day of the year, from 1 up to (but not including) DAYS_PER_YEAR + 1.
 */
export function getDayOfYear(date) {
    const month = date.getUTCMonth();
    const dayOfMonth = Math.min(date.getUTCDate(), DAYS_IN_MONTH[month]);
    const fractionOfDay = (date.getTime() % MILLISECONDS_PER_DAY) / MILLISECONDS_PER_DAY;
    return DAYS_BEFORE_MONTH[month] + dayOfMonth + fractionOfDay;
}

/**
 * Get the hour of the day (UTC), including decimals
 *
 * @param {Date} date The moment to read
 * @returns {number} The hour of the day, from 0 up to 24 (exclusive)
 */
export function getHourOfDay(date) {
    return (date.getTime() % MILLISECONDS_PER_DAY) / MILLISECONDS_PER_HOUR;
}

/**
 * Advance the clock by one frame
 *
 * @param {number} delta Real seconds since the last frame.
 */
export function advanceTime(delta) {
    const previousTime = currentTime;
    const elapsedMinutes = delta * timeSpeed;
    currentTime = skipLeapDay(currentTime + elapsedMinutes * MILLISECONDS_PER_MINUTE);
    broadcastTimeChange(previousTime, currentTime);
}

/**
 * Jump to a date, such as after sleeping. Subscribers are notified once.
 * A date on February 29th lands on March 1st at the same time of day instead.
 *
 * @param {Date} date The in game date to jump to.
 */
export function setCurrentDate(date) {
    const previousTime = currentTime;
    currentTime = skipLeapDay(date.getTime());
    broadcastTimeChange(previousTime, currentTime);
}

/**
 * The project has no leap years, so February 29th never happens:
 * a moment on February 29th is moved one day ahead to the same time on March 1st.
 * (assisted by Claude Code)
 *
 * @param {number} time The moment in milliseconds.
 * @returns {number} The same moment, or one day later if it was on February 29th.
 */
function skipLeapDay(time) {
    const date = new Date(time);
    const isLeapDay = date.getUTCMonth() === 1 && date.getUTCDate() === 29;
    return isLeapDay ? time + MILLISECONDS_PER_DAY : time;
}

/**
 * Notify subscribers if the hour changed between two moments.
 *
 * @param {number} previousTime The earlier moment in milliseconds.
 * @param {number} newTime The later moment in milliseconds.
 */
function broadcastTimeChange(previousTime, newTime) {
    // A new day or month is always a new hour too
    if (!isNewHour(previousTime, newTime)) {
        return;
    }

    const hasNewDay = isNewDay(previousTime, newTime);
    const hasNewMonth = isNewMonth(previousTime, newTime);
    for (const subscriber of subscribers) {
        const timeChange = {
            date: new Date(newTime),
            isNewHour: true,
            isNewDay: hasNewDay,
            isNewMonth: hasNewMonth,
        };
        subscriber(timeChange);
    }
}

/**
 * Checks if two moments are in different hours.
 * 
 * @param {number} previousTime The earlier moment in milliseconds.
 * @param {number} newTime The later moment in milliseconds.
 * @returns {boolean} True if the two moments are in different hours.
 */
function isNewHour(previousTime, newTime) {
    const previousHourNumber = Math.floor(previousTime / MILLISECONDS_PER_HOUR);
    const newHourNumber = Math.floor(newTime / MILLISECONDS_PER_HOUR);
    return previousHourNumber !== newHourNumber;
}

/**
 * Checks if two moments are on different days.
 *
 * @param {number} previousTime The earlier moment in milliseconds.
 * @param {number} newTime The later moment in milliseconds.
 * @returns {boolean} True if the two moments are on different days.
 */
function isNewDay(previousTime, newTime) {
    const previousDayNumber = Math.floor(previousTime / MILLISECONDS_PER_DAY);
    const newDayNumber = Math.floor(newTime / MILLISECONDS_PER_DAY);
    return previousDayNumber !== newDayNumber;
}

/**
 * Checks if two moments are in different months.
 *
 * @param {number} previousTime The earlier moment in milliseconds.
 * @param {number} newTime The later moment in milliseconds.
 * @returns {boolean} True if the two moments are in different months.
 */
function isNewMonth(previousTime, newTime) {
    const previousMonthNumber = getMonthNumber(previousTime);
    const newMonthNumber = getMonthNumber(newTime);
    return previousMonthNumber !== newMonthNumber;
}

/**
 * Gets the month number for a given moment.
 *
 * @param {number} time The moment in milliseconds.
 * @returns {number} Months since year 0 so each month of each year is unique.
 */
function getMonthNumber(time) {
    const date = new Date(time);
    return date.getUTCFullYear() * MONTHS_PER_YEAR + date.getUTCMonth();
}
