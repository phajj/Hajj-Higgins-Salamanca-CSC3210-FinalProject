import { getCurrentDate, getDayOfYear, getDaysInYear, setCurrentDate } from "../calendar.js";
import "./markup.js";

/**
 * Rest menu: fades the screen to black and lets the player pick a date and time to rest until.
 * The date can be picked with the slider (Jan 1 to Dec 31 of the year shown, starting on today)
 * or typed as MM DD YYYY; the two stay in sync. Time can go forward or backward.
 * The in game clock is read and set in UTC, like the rest of the calendar.
 *
 * Markup is in markup.html and styles in style.css.
 *
 *  (assisted by Claude Code)
 * @author Peter Hajj
 */

const FADE_SECONDS = 1; // Matches the overlay transition in style.css
const DEFAULT_WAKE_TIME = "08:00";
const REST_SECONDS = 2.5; // How long the loading bar takes to fill while time passes
const MILLISECONDS_PER_MINUTE = 60 * 1000;
const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;

export class RestMenu {
  /**
   * @param {PointerLockControls} controls Unlocked while the menu is open so the mouse can use it
   */
  constructor(controls) {
    this.controls = controls;
    this.isOpen = false;

    // Full screen black cover that fades in and out, holding the menu card (markup.html)
    this.overlay = document.getElementById("rest-menu");

    const find = (selector) => this.overlay.querySelector(selector);
    this.card = find(".rest-card");
    this.monthInput = find('[data-part="month"]');
    this.dayInput = find('[data-part="day"]');
    this.yearInput = find('[data-part="year"]');
    this.dateParts = [this.monthInput, this.dayInput, this.yearInput];
    this.weekday = find("[data-weekday]");
    this.slider = find("[data-slider]");
    this.timeInput = find("[data-time]");
    this.status = find("[data-status]");
    this.restButton = find("[data-rest]");
    this.progress = find("[data-progress]");
    this.progressTitle = find("[data-progress-title]");
    this.progressDate = find("[data-progress-date]");

    // Use the picture as the loading bar's head if it loads, otherwise keep the white dot (assisted by Claude Code)
    const head = find("[data-progress-head]");
    const headImage = find("[data-progress-head-image]");
    const showHeadImage = () => head.classList.add("has-image");
    if (headImage.complete && headImage.naturalWidth > 0) showHeadImage();
    else headImage.addEventListener("load", showHeadImage);

    this.slider.addEventListener("input", () => {
      // The slider is the day of the year (0 is Jan 1) in the year being shown
      this.selectedDay = Date.UTC(this.sliderYear, 0, 1) + Number(this.slider.value) * MILLISECONDS_PER_DAY;
      this.fillDateFields();
      this.refresh();
    });
    this.dateParts.forEach((input, i) => {
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, ""); // Digits only
        // Move on to the next part once this one is full
        if (input.value.length === input.maxLength && i < this.dateParts.length - 1)
          this.dateParts[i + 1].focus();
        this.readDateFields();
        this.refresh();
      });
    });
    this.timeInput.addEventListener("input", () => this.refresh());
    this.restButton.addEventListener("click", () => this.close(true));
    find("[data-cancel]").addEventListener("click", () => this.close(false));

    // Enter rests (buttons handle their own Enter as a click)
    this.overlay.addEventListener("keydown", (event) => {
      if (this.resting) return; // No keys while the loading bar fills
      const onButton = event.target.tagName === "BUTTON";
      if (event.key === "Enter" && !onButton && !this.restButton.disabled) this.close(true);
      // Exit with esc key
      if (event.key === "Escape") this.close(false);
    });
  }

  /**
   * Fade to black, then show the date and time picker. Starts on today at 8:00am.
   */
  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.controls.unlock();

    // Midnight (UTC) at the start of today
    const now = getCurrentDate();
    this.selectedDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    this.fillDateFields();
    this.moveSlider();
    this.timeInput.value = DEFAULT_WAKE_TIME;
    this.refresh();

    this.overlay.style.display = "block";
    this.overlay.getBoundingClientRect(); // Apply display before opacity so the fade animates
    this.overlay.style.opacity = "1";
    clearTimeout(this.fadeTimer);
    this.fadeTimer = setTimeout(() => {
      this.card.classList.add("shown");
      this.restButton.focus();
    }, FADE_SECONDS * 1000);
  }

  /**
   * Hide the picker and fade back into the world, after running the clock to the chosen time if resting.
   *
   * @param {boolean} rest True to rest until the chosen date and time, false to cancel
   */
  close(rest) {
    if (this.resting) return;
    const target = rest ? this.getTargetDate() : null;
    if (rest && target === null) return;

    // Called from a click or key press, which browsers require before locking the pointer
    this.controls.lock();
    clearTimeout(this.fadeTimer);
    this.card.classList.remove("shown");

    if (rest) this.passTime(target);
    else this.fadeBackIn();
  }

  /**
   * Run the clock from now to the target while the loading bar fills, then fade back in.
   * The sun, moon, foliage, and snow follow along as the hours pass.
   *
   * (assisted by Claude Code)
   * @param {Date} target 
   */
  passTime(target) {
    this.resting = true;
    const startTime = getCurrentDate().getTime();
    const change = target.getTime() - startTime;
    this.progressTitle.textContent = change > 0 ? "Resting" : "Going back";
    this.setProgress(0, startTime);
    this.progress.classList.add("shown");

    const startedAt = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startedAt) / (REST_SECONDS * 1000));
      // Ease in and out so the bar starts and finishes gently
      const eased = t * t * (3 - 2 * t);
      const time = startTime + change * eased;
      setCurrentDate(new Date(time));
      this.setProgress(eased, time);

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        setCurrentDate(target);
        this.progress.classList.remove("shown");
        this.resting = false;
        this.fadeBackIn();
      }
    };
    requestAnimationFrame(step);
  }

  /**
   * Move the loading bar and show the date being passed.
   *
   * @param {number} amount How full the bar is, from 0 to 1
   * @param {number} time The in game time to show, in milliseconds
   */
  setProgress(amount, time) {
    this.progress.style.setProperty("--progress", `${amount * 100}%`);
    this.progressDate.textContent = new Date(time).toLocaleString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  // Fade the black screen away, back into the world
  fadeBackIn() {
    this.overlay.style.opacity = "0";
    this.fadeTimer = setTimeout(() => {
      this.overlay.style.display = "none";
      this.isOpen = false;
    }, FADE_SECONDS * 1000);
  }

  // Show the selected day in the MM DD YYYY fields
  fillDateFields() {
    const date = new Date(this.selectedDay);
    this.monthInput.value = String(date.getUTCMonth() + 1).padStart(2, "0");
    this.dayInput.value = String(date.getUTCDate()).padStart(2, "0");
    this.yearInput.value = String(date.getUTCFullYear());
    this.dateIncomplete = false;
  }

  // Put the slider on the selected day, running Jan 1 to Dec 31 of that day's year
  moveSlider() {
    const date = new Date(this.selectedDay);
    this.sliderYear = date.getUTCFullYear();
    this.slider.max = String(getDaysInYear(date) - 1);
    this.slider.value = String(Math.floor(getDayOfYear(date)) - 1);
  }

  // Read the typed date; moves the slider if it's a real date, otherwise sets selectedDay to null
  readDateFields() {
    const month = Number(this.monthInput.value);
    const day = Number(this.dayInput.value);
    const year = Number(this.yearInput.value);
    const time = Date.UTC(year, month - 1, day);
    const date = new Date(time);

    // Rejects dates like 02/30, which Date.UTC would roll over into March
    const isRealDate =
      this.yearInput.value.length === 4 &&
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
    // Still typing: don't flag it red yet
    this.dateIncomplete =
      !this.monthInput.value || !this.dayInput.value || this.yearInput.value.length < 4;

    if (isRealDate) {
      this.selectedDay = time;
      this.moveSlider();
    } else {
      this.selectedDay = null;
      this.dateError = this.dateIncomplete ? "Enter a date as MM / DD / YYYY" : "Enter a valid date";
    }
  }

  /**
   * The chosen date and time (before or after now), or null if the date is invalid or it is the current in game time.
   *
   * @returns {Date | null}
   */
  getTargetDate() {
    if (this.selectedDay === null || !this.timeInput.value) return null;
    const [hours, minutes] = this.timeInput.value.split(":").map(Number);
    const time = this.selectedDay + (hours * 60 + minutes) * MILLISECONDS_PER_MINUTE;
    return time !== getCurrentDate().getTime() ? new Date(time) : null;
  }

  // Update the slider fill, weekday, status line, and whether Rest can be pressed
  refresh() {
    const fill = (Number(this.slider.value) / Number(this.slider.max)) * 100;
    this.slider.style.setProperty("--fill", `${fill}%`);

    const validDate = this.selectedDay !== null;
    const showInvalid = !validDate && !this.dateIncomplete;
    this.dateParts.forEach((input) => input.classList.toggle("invalid", showInvalid));
    this.weekday.textContent = validDate
      ? new Date(this.selectedDay).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long" })
      : "";

    const target = this.getTargetDate();
    this.restButton.disabled = target === null;
    this.status.classList.toggle("error", target === null && !(this.dateIncomplete && !validDate));
    if (!validDate) this.status.textContent = this.dateError;
    else if (!this.timeInput.value) this.status.textContent = "Enter a time";
    else if (target === null) this.status.textContent = "Pick a different time than now";
    else {
      const change = target.getTime() - getCurrentDate().getTime();
      this.status.textContent =
        change > 0 ? `Rest for ${formatDuration(change)}` : `Go back ${formatDuration(-change)}`;
    }
  }
}

/**
 * Format a length of time as days, hours, and minutes, like "1 day, 2 hours".
 *
 * @param {number} milliseconds How long, greater than 0
 * @returns {string}
 */
function formatDuration(milliseconds) {
  const totalMinutes = Math.ceil(milliseconds / MILLISECONDS_PER_MINUTE);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (minutes && !days) parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  return parts.join(", ") || "less than a minute";
}
