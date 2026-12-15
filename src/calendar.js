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
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // February has 29 in leap years
const FEBRUARY = 1;
const START_TIME = getRealWorldTime(); 

let timeSpeed = 10; // In game minutes per real second
let currentTime = START_TIME;
let subscribers = [];

/**
 * Get the player's real world date and time, as the in game clock's time (UTC)
 *
 * @returns {number} The local date and time in milliseconds (UTC)
 */
function getRealWorldTime() {
    const now = new Date();
    return Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        now.getHours(),
        now.getMinutes(),
        now.getSeconds(),
    );
}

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
 * Get how fast in game time passes.
 * 
 * @returns {number} In game minutes per real second.
 */
export function getTimeSpeed() {
    return timeSpeed;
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
 * Check if a year is a leap year: every 4th year, except century years not divisible by 400.
 * (assisted by Claude Code)
 *
 * @param {number} year The year, e.g. 2028.
 * @returns {boolean} True if the year has a February 29th.
 */
export function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Get how many days are in the date's year (UTC).
 * (assisted by Claude Code)
 *
 * @param {Date} date The moment to read.
 * @returns {number} 366 in a leap year, 365 otherwise.
 */
export function getDaysInYear(date) {
    return isLeapYear(date.getUTCFullYear()) ? 366 : 365;
}

/**
 * Get how many days are in the date's month (UTC).
 * (assisted by Claude Code)
 *
 * @param {Date} date The moment to read.
 * @returns {number} 28 to 31, with 29 for February in a leap year.
 */
export function getDaysInMonth(date) {
    const month = date.getUTCMonth();
    const isLeapFebruary = month === FEBRUARY && isLeapYear(date.getUTCFullYear());
    return DAYS_IN_MONTH[month] + (isLeapFebruary ? 1 : 0);
}

/**
 * Get the day of the year (UTC), counting midnight on January 1st as day 1.
 * Includes the fraction of the current day so curves that use it (sun, temperature) don't jump at midnight:
 * noon on January 1st is 1.5, and the last moment of December 31st is just under getDaysInYear() + 1.
 * (assisted by Claude Code)
 *
 * @param {Date} date The moment to read.
 * @returns {number} The day of the year, from 1 up to (but not including) 366, or 367 in a leap year.
 */
export function getDayOfYear(date) {
    const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
    return (date.getTime() - startOfYear) / MILLISECONDS_PER_DAY + 1;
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
    currentTime += elapsedMinutes * MILLISECONDS_PER_MINUTE;
    broadcastTimeChange(previousTime, currentTime);
}

/**
 * Jump to a date, such as after sleeping. Subscribers are notified once.
 *
 * @param {Date} date The in game date to jump to.
 */
export function setCurrentDate(date) {
    const previousTime = currentTime;
    currentTime = date.getTime();
    broadcastTimeChange(previousTime, currentTime);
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
