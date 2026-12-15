/**
 * Controls help in the top right corner of the screen.
 * A small "Press H to view controls" hint is always shown; pressing h opens or closes the full list of controls below it.
 *
 * (assisted by Claude Code)
 * @author Peter Hajj
 */

const CONTROLS = [
  ["Click", "Capture the mouse"],
  ["Mouse", "Look around"],
  ["W A S D", "Move"],
  ["E", "Interact with objects (when prompted)"],
  ["R", "Secondary interaction action"],
  ["F", "Toggle flashlight"],
  ["T", "Switch between °F and °C"],
  ["H", "Show / hide controls"],
  ["Space", "Pause menu"],
  ["Esc", "Release the mouse / exit timelapse"],
];

export class ControlsHelp {
  /**
   * Create the hint and the (hidden) controls list and add them to the page.
   */
  constructor() {
    this.container = document.createElement("div");
    Object.assign(this.container.style, {
      position: "fixed",
      top: "12px",
      right: "12px",
      color: "white",
      font: "bold 20px sans-serif",
      textShadow: "0 0 4px black", // Matches the top left HUD
      textAlign: "right",
      pointerEvents: "none", // Clicks still reach the canvas to lock the pointer
    });

    // Always visible hint
    this.hint = document.createElement("div");
    this.hint.textContent = "Press H to view controls";
    this.hint.style.fontSize = "19px";
    this.container.appendChild(this.hint);

    // Full list of controls, hidden until h is pressed
    this.panel = document.createElement("div");
    Object.assign(this.panel.style, {
      display: "none",
      marginTop: "8px",
      padding: "10px 14px",
      background: "rgba(0, 0, 0, 0.6)",
      borderRadius: "8px",
      font: "16px sans-serif",
      textAlign: "left",
    });

    // Table of controls
    const table = document.createElement("table");
    table.style.borderSpacing = "12px 4px";
    for (const [key, action] of CONTROLS) {
      const row = table.insertRow();
      const keyCell = row.insertCell();
      keyCell.textContent = key;
      keyCell.style.fontWeight = "bold";
      keyCell.style.whiteSpace = "nowrap";
      row.insertCell().textContent = action;
    }
    this.panel.appendChild(table);
    this.container.appendChild(this.panel);

    document.body.appendChild(this.container);
  }

  // True while the controls list is showing
  get isOpen() {
    return this.panel.style.display !== "none";
  }

  // Show the controls list if it's hidden, hide it if it's showing
  toggle() {
    this.panel.style.display = this.isOpen ? "none" : "block";
  }
}
