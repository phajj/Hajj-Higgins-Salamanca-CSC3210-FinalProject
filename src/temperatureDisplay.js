/**
 * On screen display of the current temperature, shown below the date in the top left corner.
 * The t key switches between Fahrenheit and Celsius
 *
 * @author Jackson Higgins
 */

const TOGGLE_UNIT_KEY = "t";

export class TemperatureDisplay {
  /**
   * Create the temperature display and add it to the HUD.
   *
   * @param {HTMLElement} hud The container to add the temperature line to.
   * @param {import("./temperature.js").Temperature} temperature The temperature to read each frame.
   */
  constructor(hud, temperature) {
    this.temperature = temperature;
    this.isCelsius = false;

    this.element = document.createElement("div");
    hud.appendChild(this.element);

    window.addEventListener("keydown", (event) => {
      if (event.key.toLocaleLowerCase() === TOGGLE_UNIT_KEY) {
        this.isCelsius = !this.isCelsius;
      }
    });
  }

  /**
   * Show the current temperature in the chosen unit. Called once per frame.
   */
  update() {
    const fahrenheit = this.temperature.getCurrentFahrenheit();
    if (this.isCelsius) {
      const celsius = fahrenheitToCelsius(fahrenheit);
      this.element.textContent = `${Math.round(celsius)}°C`;
    } else {
      this.element.textContent = `${Math.round(fahrenheit)}°F`;
    }
  }
}

/**
 * Convert a temperature from Fahrenheit to Celsius.
 *
 * @param {number} fahrenheit The temperature in °F.
 * @returns {number} The temperature in °C.
 */
function fahrenheitToCelsius(fahrenheit) {
  return ((fahrenheit - 32) * 5) / 9;
}
