import * as THREE from "three";
import { perspectiveCamera } from "./camera.js";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { Terrain } from "./terrain.js";
import { populateForest } from "./forest.js";
import { Sun } from "./sun.js";
import { Moon } from "./moon.js";
import { Sky } from "./sky.js";
import { Snow, TREE_SNOW_FACING, CAMP_SNOW_FACING } from "./snow.js";
import { Precipitation } from "./precipitation.js";
import { advanceTime, getCurrentDate, subscribe } from "./calendar.js";
import { Temperature } from "./temperature.js";
import { Weather } from "./weather.js";
import { TemperatureDisplay } from "./temperatureDisplay.js";
import { CalendarDisplay } from "./calendarDisplay.js";
import { createHud } from "./hud.js";
import { ControlsHelp } from "./controlsHelp.js";
import {
  createPlayerBody,
  moveArms,
  moveLegs,
  resetLimbs,
  plantFeet,
} from "./playerBody.js";
import { CAMPSITE } from "./config.js";
import { createCampfire, updateCampfire } from "./campfire.js";
import { createCampsite } from "./campsite.js";
import { updateClothesline } from "./clothesline.js";
import { SeasonalFoliage } from "./foliage.js";
import { InteractionSystem } from "./interactions.js";
import { RestPrompt } from "./rest/prompt.js";
import { RestMenu } from "./rest/menu.js";
import { PauseMenu } from "./pause/menu.js";
import { Timelapse } from "./timelapse.js";
import { MarshmallowSystem } from "./marshmallow.js";
import { SeatingSystem } from "./seating.js";

const MOUSE_SENSITIVITY = 0.002;
const CAMERA_MOVE_SPEED = 5; // Units per second
const MAX_DELTA_TIME = 0.1;
const TREE_COLLISION_RADIUS = 0.7; // How close the camera can get to a tree's center (trunk + body width)
const FLASHLIGHT_TILT_UP = THREE.MathUtils.degToRad(30); // How far above the view direction the beam aims
const PLAYER_COLLISION_RADIUS = 0.25; // for collisions with objects

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// Distance-based atmospheric fog
scene.fog = new THREE.Fog(0x5fa8d3, 60, 180);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Softens shadow edges
// Balance bright and dark areas of the scene
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

document.body.appendChild(renderer.domElement);

// Camera (perspective)
const camera = perspectiveCamera(window.innerWidth / window.innerHeight);

// Lighting (ambient + flashlight)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.05); // Faintly visible so the flashlight stands out (TEMPORARY for testing, adjust when implementing day/night lighting)
const flashlight = new THREE.SpotLight(0xfff2d9, 40, 25, Math.PI / 7, 0.4, 2); // SpotLight(color, intensity, distance, cone angle, penumbra (soft edge), decay) (adjusted by Claude Code)

// Flashflight points same direction as camera (child of camera)
camera.add(flashlight);
camera.add(flashlight.target);
// Target 1 unit ahead (-z), raised by tan(tilt) so the beam points FLASHLIGHT_TILT_UP above straight ahead (by Claude Code)
flashlight.target.position.set(0, Math.tan(FLASHLIGHT_TILT_UP), -1);
flashlight.visible = false; // Defaults off (f key toggles on)

scene.add(camera);
scene.add(ambientLight);

// Keep the camera and the renderer in sync with the window size
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Keyboard input handling
var wPresssed = false;
var aPresssed = false;
var sPresssed = false;
var dPresssed = false;

// Hides the cursor
const controls = new PointerLockControls(camera, renderer.domElement);
controls.pointerSpeed = MOUSE_SENSITIVITY / 0.002;
// Lock the pointer when clicked, and unlock when ESC is pressed (default behavior of PointerLockControls) (by Claude Code)
renderer.domElement.addEventListener("click", () => controls.lock());
// Esc releases the mouse, which also ends the timelapse (the browser uses that Esc press itself, so the page never sees it)
controls.addEventListener("unlock", () => timelapse.stop());

// Small dot in center of screen to replace cursor
const dotCursor = new THREE.CircleGeometry(0.005, 32);
const dotMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const dotMesh = new THREE.Mesh(dotCursor, dotMaterial);
dotMesh.position.set(0, 0, -1);
camera.add(dotMesh);

// Audio listener for positional sound
const listener = new THREE.AudioListener();
camera.add(listener);

/**
 * Handles keyboard input for perspectiveCamera movement:
 * w a s d
 * f toggles flashlight on/off
 * h shows/hides the list of controls
 * e rests at the campfire (when the rest prompt shows)
 * space pauses/resumes the game
 * esc exits the timelapse
 * (copied from Project 2)
 */
function keyboardInput() {
  // Handle keydown events to start movement
  window.addEventListener("keydown", (event) => {
    // Typing in the rest menu shouldn't move the player or toggle the flashlight
    if (restMenu.isOpen) return;
    // No keyboard controls during the timelapse, only looking around with the mouse.
    // Esc still exits if the mouse wasn't captured (otherwise the unlock listener above handles it)
    if (timelapse.isActive) {
      if (event.key === "Escape") timelapse.stop();
      return;
    }
    // Pause or resume the whole game
    if (event.code === "Space") {
      event.preventDefault(); // Don't also press a focused menu button
      if (!event.repeat) togglePause();
      return;
    }
    // No other keys while paused
    if (pauseMenu.isOpen) return;
    if (event.key.toLocaleLowerCase() === "w") wPresssed = true;
    if (event.key.toLocaleLowerCase() === "a") aPresssed = true;
    if (event.key.toLocaleLowerCase() === "s") sPresssed = true;
    if (event.key.toLocaleLowerCase() === "d") dPresssed = true;
    // Toggle flashlight on/off
    if (event.key.toLocaleLowerCase() === "f")
      flashlight.visible = !flashlight.visible;
    // Show or hide the list of controls
    if (event.key.toLowerCase() === "h" && !event.repeat) controlsHelp.toggle();
    // Interact with the targeted object
    if (event.key.toLowerCase() === "e" && !event.repeat && controls.isLocked) {
      if (seating.isSitting) {
        seating.standUp();
      } else {
        interactions.interact();
      }
    }
    if (event.key.toLowerCase() === "r" && !event.repeat && controls.isLocked) {
      if (marshmallows.heldStick) {
        marshmallows.replaceMarshmallow();
      } else {
        interactions.secondaryInteract();
      }
    }
    // Rest at the campfire
    if (event.key.toLocaleLowerCase() === "e" && restPrompt.visible)
      restMenu.open();
  });

  // Handle keyup events to stop movement
  window.addEventListener("keyup", (event) => {
    if (event.key.toLocaleLowerCase() === "w") wPresssed = false;
    if (event.key.toLocaleLowerCase() === "a") aPresssed = false;
    if (event.key.toLocaleLowerCase() === "s") sPresssed = false;
    if (event.key.toLocaleLowerCase() === "d") dPresssed = false;
  });
}

/**
 * Open or close the pause menu. Opening it stops the player in place
 * and hides the on screen prompts until the game resumes.
 * (assisted by Claude Code)
 */
function togglePause() {
  pauseMenu.toggle();
  if (!pauseMenu.isOpen) return;
  // Stop walking, since the keyup for a held key could happen while paused
  wPresssed = aPresssed = sPresssed = dPresssed = false;
  // The prompts are shown again by the next frame's update after resuming
  interactions.prompt.style.display = "none";
  restPrompt.element.classList.remove("shown");
}

// Reused every frame by updateMovement() instead of allocating new vectors
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const movement = new THREE.Vector3();

/**
 * Moves the perspective camera with WASD.
 * Called every frame from animate() so multiple keys can be held at once.
 * (copied from project 2)
 * @param {number} deltaTime Seconds since the last frame
 */
function updateMovement(deltaTime) {
  // Disable walking and bobbing while seated
  if (seating.isSitting) {
    activeBobbingTime = 0;
    resetLimbs(deltaTime);

    playerBody.position.set(
      camera.position.x,
      groundHeight(),
      camera.position.z,
    );

    playerBody.rotation.y = camera.rotation.y;

    return;
  }

  // Use the camera's view and horizontal axes so WASD follows its orientation
  camera.getWorldDirection(forward);
  // Flatten camera on the ground terrain
  forward.y = 0;
  forward.normalize();
  right.crossVectors(forward, camera.up).normalize();
  movement.set(0, 0, 0);

  if (wPresssed) movement.add(forward);
  if (aPresssed) movement.sub(right);
  if (sPresssed) movement.sub(forward);
  if (dPresssed) movement.add(right);
  // Normalize combined input so diagonal movement has the same speed.
  if (movement.lengthSq() > 0) {
    // (assisted by Claude Code)
    movement.normalize().multiplyScalar(CAMERA_MOVE_SPEED * deltaTime);

    // Calculate the player's proposed next position
    const nextX = camera.position.x + movement.x;
    const nextZ = camera.position.z + movement.z;

    // Only move if there are no collisions
    if (!hitsTree(nextX, nextZ) && !hitsCampsite(nextX, nextZ)) {
      camera.position.add(movement);

      updateBobbing(deltaTime);

      // Swing the shadow body's limbs while walking
      moveArms();
      moveLegs();
    } else {
      // Reset to standing eye height above the ground
      activeBobbingTime = 0;
      camera.position.y = groundHeight() + baseCameraY;
      // Ease the shadow body's limbs back to standing
      resetLimbs(deltaTime);
    }
  } else {
    // Player is not pressing any movement keys
    activeBobbingTime = 0;
    camera.position.y = groundHeight() + baseCameraY;
    resetLimbs(deltaTime);
  }

  // Keep the shadow body standing on the ground under the camera, facing where the camera looks (assisted by Claude Code)
  playerBody.position.set(camera.position.x, groundHeight(), camera.position.z);
  playerBody.rotation.y = camera.rotation.y;
  // Stretch each leg down to the ground under its own foot (matters on slopes)
  plantFeet((x, z) => terrain.heightAt(x, z));
}

// True if (x, z) is within TREE_COLLISION_RADIUS of any tree
function hitsTree(x, z) {
  return forest.trees.children.some(
    (tree) =>
      Math.hypot(x - tree.position.x, z - tree.position.z) <
      TREE_COLLISION_RADIUS,
  );
}

/**
 * Checks whether the player's next position intersects
 * the campfire or any campsite seating.
 *
 * @param {number} x - Proposed player x position
 * @param {number} z - Proposed player z position
 * @returns {boolean} Whether a collision occurs
 */
function hitsCampsite(x, z) {
  const objects = [campfire, ...campsite.children];

  return objects.some((object) => {
    const collider = object.userData.collider;

    if (!collider) return false;

    // Get the object's position in world coordinates
    const position = object.getWorldPosition(new THREE.Vector3());

    // Circular collision (campfire and stumps)
    if (collider.type === "circle") {
      const distance = Math.hypot(x - position.x, z - position.z);

      return distance < collider.radius + PLAYER_COLLISION_RADIUS;
    }

    // Rectangular collision (log benches)
    if (collider.type === "rectangle") {
      return (
        Math.abs(x - position.x) <
          collider.halfWidth + PLAYER_COLLISION_RADIUS &&
        Math.abs(z - position.z) < collider.halfLength + PLAYER_COLLISION_RADIUS
      );
    }

    return false;
  });
}

// Bobbing state
let activeBobbingTime = 0;
const baseCameraY = camera.position.y;

// Terrain height directly under the camera
function groundHeight() {
  return terrain.heightAt(camera.position.x, camera.position.z);
}

/**
 * Adds bobbing to first person view while moving.
 * Called once per frame from updateMovement() while any movement key is held.
 * (not to be confused with Bob and Alice)
 * @param {number} deltaTime Seconds since the last frame
 */
function updateBobbing(deltaTime) {
  const bobbingSpeed = 6;
  const bobbingAmount = 0.075;
  activeBobbingTime += bobbingSpeed * deltaTime;
  // Calculate the bobbing offset using a sine wave
  const bobbingOffset = Math.sin(activeBobbingTime) * bobbingAmount;
  // Set the height so the offset doesn't build up frame to frame (assisted by Claude Code)
  camera.position.y = groundHeight() + baseCameraY + bobbingOffset;
}

keyboardInput();

// Add terrain
const terrain = new Terrain({
  size: 400,
  segments: 200,
  amplitude: 12,
  clearing: CAMPSITE,
});
terrain.mesh.receiveShadow = true; // So tree shadows show up on the ground
scene.add(terrain.mesh);

// Add trees and plants
const forest = populateForest(terrain, camera.position);
scene.add(forest.trees, forest.plants);

// Initialize seasonal foliage for deciduous trees
const seasonalFoliage = new SeasonalFoliage(forest.deciduousFoliage);

// Apply foliage based on the starting date
seasonalFoliage.update(getCurrentDate());

// Update foliage whenever the in-game hour changes
subscribe(({ date }) => {
  seasonalFoliage.update(date);
});

const temperature = new Temperature();
const weather = new Weather(temperature);

// Snow settles on the ground and trees in cold weather
const snow = new Snow(weather);
snow.addTo(terrain.mesh);
snow.addTo(forest.trees, TREE_SNOW_FACING);

// Add campfire
const campfire = createCampfire(terrain);
scene.add(campfire);

// Add campsite seating
const campsite = createCampsite(terrain, listener);
scene.add(campsite);

/*
 * Snow settles on the camp too, but not on the campfire, whose heat would melt it.
 * Added before the marshmallow sticks are laid on the table, so the stick the player holds stays clear.
 * (assisted by Claude Code)
 */
snow.addTo(campsite, CAMP_SNOW_FACING);

const seating = new SeatingSystem(camera, campsite, campfire);

// First-person marshmallow roasting
const marshmallows = new MarshmallowSystem(
  camera,
  campsite.userData.marshmallowTable,
  campfire,
);

// Initialize campsite interactions
const interactions = new InteractionSystem(camera, [campsite, campfire]);

// Snowflakes and raindrops fall around the player during storms
const precipitation = new Precipitation(terrain, weather);
scene.add(precipitation.group);

// Add the sun, placed in the sky by the in game clock
const sun = new Sun();
scene.add(sun.pivot, sun.light.target);

// Add the moon, placed in the sky and given its phase by the in game clock
const moon = new Moon();
scene.add(moon.pivot, moon.light.target);

// Sky dome follows the sun: blue by day, a sunrise/sunset glow near the sun, black at night
const sky = new Sky();
scene.add(sky.mesh);

// Invisible player body that only casts a shadow (positioned each frame in updateMovement)
const playerBody = createPlayerBody();
scene.add(playerBody);

// Date and temperature displays in the top left corner (t switches °F and °C)
const hud = createHud();
const calendarDisplay = new CalendarDisplay(hud);
const temperatureDisplay = new TemperatureDisplay(hud, temperature);

// "Press H to view controls" hint in the top right corner; h opens the full list of controls
const controlsHelp = new ControlsHelp();

// "Press E to rest" when standing at the campfire and looking at it
const restPrompt = new RestPrompt(campfire);

// Black screen with a date slider and time picker to rest until (opened with e)
const restMenu = new RestMenu(controls);

// Camera spot over the campsite with time running fast; mouse looks, keyboard can't move (opened from the pause menu, Esc exits)
const timelapse = new Timelapse(camera, terrain);

// Space bar freezes the whole game and opens Resume, Restart, Timelapse, User Manual, and Credits
const pauseMenu = new PauseMenu(controls, listener.context, () => timelapse.start());

// Measures the time between frames so movement and the sun run at the same speed at any frame rate
const clock = new THREE.Clock();

/**
 * Render loop, called once per frame
 */
function animate() {
  // Seconds since the last frame, clamped so a long pause doesn't teleport the camera
  const delta = Math.min(clock.getDelta(), MAX_DELTA_TIME);
  // Nothing moves while paused; keep drawing the frozen frame so resizing the window still works
  if (pauseMenu.isOpen) {
    renderer.render(scene, camera);
    return;
  }
  // The clock and the player pause while the rest menu is open
  if (!restMenu.isOpen) {
    advanceTime(delta);
    // The player stays put during the timelapse
    if (!timelapse.isActive) updateMovement(delta);
  }
  updateCampfire(campfire, delta);

  marshmallows.update(delta);

  // After the player moves, so the towels are pushed from where the player is this frame
  updateClothesline(campsite.userData.clothesline, delta, playerBody.position);
  // After the player moves, so the sky is centered on where they are this frame
  sun.update(camera.position);
  moon.update(camera.position, sun);
  sky.update(sun, camera.position);
  sky.updateFog(scene.fog);
  calendarDisplay.update();
  temperatureDisplay.update();
  if (!restMenu.isOpen && !timelapse.isActive) restPrompt.update(camera);
  snow.update();
  // After the player moves, so the storm stays centered on where they are this frame
  precipitation.update(delta, camera.position);

  if (controls.isLocked) {
    if (seating.isSitting) {
      interactions.prompt.textContent = "[E] Stand up";

      interactions.prompt.style.display = "block";
    } else {
      interactions.update();
    }
  } else {
    interactions.prompt.style.display = "none";
  }

  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);
