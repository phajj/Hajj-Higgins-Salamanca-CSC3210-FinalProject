import * as THREE from "three";
import { RING_RADIUS } from "../campfire.js";
import "./markup.js";

/**
 * "Press E to rest" prompt, shown when the player stands next to the campfire
 * and the center dot is on it the fireplace (stones, firewood or flames).
 * 
 * (assisted by Claude Code)
 * @author Peter Hajj
 */

const REST_DISTANCE = 1.5;
const SCREEN_CENTER = new THREE.Vector2(0, 0);

export class RestPrompt {
  /**
   * @param {THREE.Group} campfire The campfire group 
   */
  constructor(campfire) {
    this.campfire = campfire;
    this.raycaster = new THREE.Raycaster();
    this.campfirePosition = campfire.getWorldPosition(new THREE.Vector3());
    this.groundPlane = new THREE.Plane( 
      new THREE.Vector3(0, 1, 0),
      -this.campfirePosition.y,
    );
    this.groundHit = new THREE.Vector3();
    this.visible = false;

    // "Press E to rest" (markup in markup.html, styles in style.css)
    this.element = document.getElementById("rest-prompt");
  }

  /**
   * Show the prompt if the player is close enough and looking at the campfire. Called once per frame.
   *
   * @param {THREE.Camera} camera
   */
  update(camera) {
    this.visible = this.isNear(camera) && this.isLookedAt(camera);
    this.element.classList.toggle("shown", this.visible);
  }

  // True if the player is within REST_DISTANCE of the fire pit's outer edge
  isNear(camera) {
    const distanceToCenter = Math.hypot(
      camera.position.x - this.campfirePosition.x,
      camera.position.z - this.campfirePosition.z,
    );
    const distanceToEdge =
      distanceToCenter - this.campfire.userData.collider.radius;
    return distanceToEdge <= REST_DISTANCE;
  }

  // True if the dot (center of the screen) hits any part of the campplace
  isLookedAt(camera) {
    this.raycaster.setFromCamera(SCREEN_CENTER, camera);
    if (this.raycaster.intersectObject(this.campfire, true).length > 0)
      return true;

    // Where the ray meets the ground
    const hit = this.raycaster.ray.intersectPlane(
      this.groundPlane,
      this.groundHit,
    );
    // True if the hit is within the campfire's outer ring
    return ( 
      hit !== null &&
      Math.hypot(
        hit.x - this.campfirePosition.x,
        hit.z - this.campfirePosition.z,
      ) <= RING_RADIUS
    );
  }
}
