/**
 * On screen display of the current in game date and time, like "Jan 1 9:00am".
 * Time is read in UTC to match the in game calendar
 *
 * @author Jackson Higgins
 */

import { getCurrentDate } from "./calendar.js";

const MONTH_ABBREVIATIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HOURS_PER_HALF_DAY = 12;

export class CalendarDisplay {
  /**
   * Create the date display and add it to the HUD.
   *
   * @param {HTMLElement} hud The container to add the date line to.
   */
  constructor(hud) {
    this.element = document.createElement("div");
    hud.appendChild(this.element);
  }

  /**
   * Show the current in game date and time. Called once per frame.
   */
  update() {
    const currentDate = getCurrentDate();
    this.element.textContent = formatDate(currentDate);
  }
}

/**
 * Format a date as the abbreviated month, day, and 12 hour time.
 *
 * @param {Date} date The moment to format.
 * @returns {string} The formatted date, like "Jan 1 9:00am".
 */
function formatDate(date) {
  const month = MONTH_ABBREVIATIONS[date.getUTCMonth()];
  const day = date.getUTCDate();
  const hour = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");

  const period = hour < HOURS_PER_HALF_DAY ? "am" : "pm";
  // Midnight and noon show as 12 instead of 0
  const twelveHour = hour % HOURS_PER_HALF_DAY || HOURS_PER_HALF_DAY;

  return `${month} ${day} ${twelveHour}:${minutes}${period}`;
}
