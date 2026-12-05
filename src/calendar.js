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
