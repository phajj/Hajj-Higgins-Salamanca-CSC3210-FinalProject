import "./markup.js";

/**
 * Pause menu, opened and closed with the space bar.
 * While it's open the whole game stands still (main.js skips its updates) and all sound is paused.
 * Options: Resume, Restart (reloads the page), Timelapse (timelapse.js), Credits (the team, linked to their GitHubs), and User Manual (a link to docs/userManual.md on GitHub).
 *
 * Markup is in markup.html and styles in style.css.
 *
 * (assisted by Claude Code)
 * @author Peter Hajj
 */

export class PauseMenu {
  /**
   * @param {PointerLockControls} controls Unlocked while the menu is open so the mouse can use it
   * @param {AudioContext} audioContext Suspended while paused so the radio stops mid-song and picks up where it left off
   * @param {() => void} onTimelapse Called when the Timelapse button is pressed, after the menu closes
   */
  constructor(controls, audioContext, onTimelapse) {
    this.controls = controls;
    this.audioContext = audioContext;
    this.isOpen = false;

    this.overlay = document.getElementById("pause-menu");
    const find = (selector) => this.overlay.querySelector(selector);
    this.views = this.overlay.querySelectorAll("[data-view]");
    this.resumeButton = find("[data-resume]");

    this.resumeButton.addEventListener("click", () => this.close());
    find("[data-restart]").addEventListener("click", () => location.reload());
    find("[data-timelapse]").addEventListener("click", () => {
      this.close();
      onTimelapse();
    });
    // The Credits button opens its screen; Back returns to the main pause screen
    this.overlay.querySelectorAll("[data-show]").forEach((button) => {
      button.addEventListener("click", () => this.showView(button.dataset.show));
    });
    this.overlay.querySelectorAll("[data-back]").forEach((button) => {
      button.addEventListener("click", () => this.showView("main"));
    });

    window.addEventListener("keydown", (event) => {
      if (!this.isOpen) return;
      // Esc goes back from Credits, or resumes from the main pause screen
      if (event.key === "Escape") {
        if (this.currentView !== "main") this.showView("main");
        else this.close();
        return;
      }
      // Arrow keys and Tab move between the buttons (and links) of the screen showing, wrapping around
      // Enter presses the one focused; Space is left to resume the game
      const step = {
        ArrowDown: 1,
        ArrowRight: 1,
        ArrowUp: -1,
        ArrowLeft: -1,
        Tab: event.shiftKey ? -1 : 1,
      }[event.key];
      if (step) {
        event.preventDefault(); // Keep Tab from leaving the menu for the browser's address bar
        this.moveFocus(step);
      }
    });
  }

  /**
   * Focus the next or previous button or link on the screen showing, wrapping around at the ends.
   * If nothing is focused yet, down/Tab starts at the top and up/Shift+Tab at the bottom.
   *
   * (assisted by Claude Code)
   * @param {1 | -1} step 1 for the next one, -1 for the previous one
   */
  moveFocus(step) {
    const view = this.overlay.querySelector(`[data-view="${this.currentView}"]`);
    const items = [...view.querySelectorAll("button, a[href]")];
    const current = items.indexOf(document.activeElement);
    const next = current === -1 ? (step > 0 ? 0 : items.length - 1) : (current + step + items.length) % items.length;
    items[next].focus();
  }

  /** Pause the game if it's running, resume it if it's paused. */
  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  /** Freeze the game, stop the sound, and show the pause screen. */
  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.controls.unlock();
    this.audioContext.suspend();
    this.overlay.classList.add("shown");
    this.currentView = "main"; // Always reopen on the main screen, even if it was closed from Credits
    this.showView("main"); // Focuses Resume
  }

  /** Hide the pause screen and pick the game and sound back up. */
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    document.activeElement?.blur(); // So a held space bar can't press a menu button
    this.overlay.classList.remove("shown");
    this.audioContext.resume();
    // Called from a click or key press, which browsers require before locking the pointer
    this.controls.lock();
  }

  /**
   * Show one screen of the menu, hide the others, and focus a button on it so the keyboard keeps working:
   * Resume when the menu opens, the Credits button when coming back from that screen,
   * and Back on the Credits screen.
   *
   * @param {"main" | "credits"} name
   */
  showView(name) {
    const previous = this.isOpen ? this.currentView : null;
    this.currentView = name;
    this.views.forEach((view) => view.classList.toggle("shown", view.dataset.view === name));

    if (name !== "main") this.overlay.querySelector(`[data-view="${name}"] [data-back]`).focus();
    else if (previous && previous !== "main") this.overlay.querySelector(`[data-show="${previous}"]`).focus();
    else this.resumeButton.focus();
  }
}
