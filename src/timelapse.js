import * as THREE from "three";
import { getTimeSpeed, setTimeSpeed } from "./calendar.js";
import { CAMPSITE } from "./config.js";

/**
 * Timelapse: the camera moves to a spot above the campsite while time runs fast, opened from the pause menu.
 * It starts facing west-southwest, where the sun sets all year. The mouse can look around but the
 * keyboard can't move; Esc puts the player back.
 *
 * (assisted by Claude Code)
 * @author Peter Hajj
 */

const SPEED_MULTIPLIER = 50;
const FOV = 80; // Wider than the player's 75 FOV

const CAMERA_HEIGHT = 2.2; // Above the ground, slightly above the player's eye height (1.7, set in camera.js)

// Across the ground from the campsite's center (x = east, z = south):
const CAMERA_OFFSET = { x: 20, z: -3.5 }; // East of camp
const LOOK_AT_OFFSET = { x: -20, z: 3.5 }; // Past camp to the west-southwest, looking level

export class Timelapse {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {import("./terrain.js").Terrain} terrain To find the ground height under the camera
   */
  constructor(camera, terrain) {
    this.camera = camera;
    this.isActive = false;

    // CAMERA_HEIGHT above the ground right under the camera, which is outside the flat campsite
    const x = CAMPSITE.x + CAMERA_OFFSET.x;
    const z = CAMPSITE.z + CAMERA_OFFSET.z;
    this.position = new THREE.Vector3(x, terrain.heightAt(x, z) + CAMERA_HEIGHT, z);
    // Looks at a point at the camera's own height, so the view starts level
    this.target = new THREE.Vector3(CAMPSITE.x + LOOK_AT_OFFSET.x, this.position.y, CAMPSITE.z + LOOK_AT_OFFSET.z);

    this.label = document.createElement("div");
    this.label.textContent = `Timelapse ${SPEED_MULTIPLIER}× · Press Esc to exit`;
    this.label.style.cssText =
      "position: fixed; bottom: 16px; width: 100%; text-align: center; display: none;" +
      "color: white; font: bold 16px sans-serif; text-shadow: 0 0 4px black; pointer-events: none;";
    document.body.appendChild(this.label);
  }

  /** Move the camera to the timelapse spot and speed time up. */
  start() {
    if (this.isActive) return;
    this.isActive = true;
    const camera = this.camera;

    // Remember the player's view to put it back later
    this.savedPosition = camera.position.clone();
    this.savedQuaternion = camera.quaternion.clone();
    this.savedFov = camera.fov;
    this.savedSpeed = getTimeSpeed();
    // Hide what's attached to the camera (dot cursor, flashlight, a held marshmallow stick)
    this.savedVisibility = camera.children.map((child) => child.visible);
    camera.children.forEach((child) => (child.visible = false));

    camera.position.copy(this.position);
    camera.lookAt(this.target);
    camera.fov = FOV;
    camera.updateProjectionMatrix();

    setTimeSpeed(this.savedSpeed * SPEED_MULTIPLIER);
    this.label.style.display = "block";
  }

  /** Put the player's view and the speed of time back. */
  stop() {
    if (!this.isActive) return;
    this.isActive = false;
    const camera = this.camera;

    camera.position.copy(this.savedPosition);
    camera.quaternion.copy(this.savedQuaternion);
    camera.fov = this.savedFov;
    camera.updateProjectionMatrix();
    camera.children.forEach((child, i) => (child.visible = this.savedVisibility[i]));

    setTimeSpeed(this.savedSpeed);
    this.label.style.display = "none";
  }
}
