/**
 * Top left corner of the screen where the date and temperature displays stack.
 *
 * @author Jackson Higgins
 */

/**
 * Create the top left container and add it to the page.
 *
 * @returns {HTMLDivElement} The container to append display lines to, top to bottom.
 */
export function createHud() {
  const hud = document.createElement("div");
  hud.style.position = "fixed";
  hud.style.top = "12px";
  hud.style.left = "12px";
  hud.style.color = "white";
  hud.style.font = "bold 20px sans-serif";
  hud.style.textShadow = "0 0 4px black"; // Readable against both the day and night sky
  hud.style.pointerEvents = "none"; // Clicks still reach the canvas to lock the pointer
  document.body.appendChild(hud);
  return hud;
}
