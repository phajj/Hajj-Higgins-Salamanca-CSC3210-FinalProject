import { getCurrentDate, getDayOfYear, getDaysInYear, getHourOfDay, setCurrentDate } from "./calendar.js";

/**
 * TEMPORARY testing tool: sliders at the bottom of the screen to jump to any date and time.
 * Delete this file and its import in main.js when done.
 * (assisted by Claude Code)
 */

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;

const panel = document.createElement("div");
panel.style.cssText = `
  position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%); z-index: 10;
  display: grid; grid-template-columns: auto 320px auto; gap: 6px 10px; align-items: center;
  padding: 10px 14px; background: rgba(0, 0, 0, 0.6); color: white; font: 13px monospace; border-radius: 6px;
`;
panel.innerHTML = `
  <label>Year</label><input id="scrub-year" type="number" min="1970" max="2200" style="width: 80px"><span id="scrub-year-label"></span>
  <label>Day</label><input id="scrub-day" type="range" min="1" max="365" step="1"><span id="scrub-day-label"></span>
  <label>Hour</label><input id="scrub-hour" type="range" min="0" max="23.75" step="0.25"><span id="scrub-hour-label"></span>
`;
document.body.appendChild(panel);

const yearInput = panel.querySelector("#scrub-year");
const dayInput = panel.querySelector("#scrub-day");
const hourInput = panel.querySelector("#scrub-hour");
const yearLabel = panel.querySelector("#scrub-year-label");
const dayLabel = panel.querySelector("#scrub-day-label");
const hourLabel = panel.querySelector("#scrub-hour-label");

// Keeps game keys (like WASD) from firing while typing in the panel
panel.addEventListener("keydown", (event) => event.stopPropagation());

/**
 * Jumps the clock to the date the sliders show.
 */
function jumpToSliders() {
  const startOfYear = Date.UTC(Number(yearInput.value), 0, 1);
  const time = startOfYear + (Number(dayInput.value) - 1) * MILLISECONDS_PER_DAY
    + Number(hourInput.value) * MILLISECONDS_PER_HOUR;
  setCurrentDate(new Date(time));
}

for (const input of [yearInput, dayInput, hourInput]) {
  input.addEventListener("input", jumpToSliders);
}

/**
 * Moves the sliders along with the clock, except the one being dragged or typed in.
 */
function followClock() {
  const date = getCurrentDate();
  const daysInYear = getDaysInYear(date);
  dayInput.max = daysInYear; // 366 in leap years
  if (document.activeElement !== yearInput) yearInput.value = date.getUTCFullYear();
  if (document.activeElement !== dayInput) dayInput.value = Math.floor(getDayOfYear(date));
  if (document.activeElement !== hourInput) hourInput.value = getHourOfDay(date);
  yearLabel.textContent = `${daysInYear} days`;
  dayLabel.textContent = `${Math.floor(getDayOfYear(date))}: `
    + date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  hourLabel.textContent = date.toISOString().slice(11, 16);
  requestAnimationFrame(followClock);
}
followClock();
