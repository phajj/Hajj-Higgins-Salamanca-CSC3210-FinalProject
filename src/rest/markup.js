/**
 * Adds the rest feature's markup (markup.html) and styles (style.css) to the page.
 * Imported by prompt.js and menu.js; modules only run once, so this only happens once.
 * Top level await: the modules that import this wait until the markup is on the page.
 *
 * (by Claude Code)
 */

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("./style.css", import.meta.url).href;
document.head.appendChild(stylesheet);

const response = await fetch(new URL("./markup.html", import.meta.url));
document.body.insertAdjacentHTML("beforeend", await response.text());
