import * as THREE from "three";

/**
 * Handles first-person interactions with campsite objects.
 *
 * @author Laura Salamanca
 */

const INTERACTION_DISTANCE = 4;

export class InteractionSystem {
  constructor(camera, objects) {
    this.camera = camera;
    this.objects = objects;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = INTERACTION_DISTANCE;

    // Center of the screen
    this.center = new THREE.Vector2(0, 0);

    this.target = null;

    this.prompt = this.createPrompt();
  }

  /**
   * Creates the on-screen interaction prompt.
   */
  createPrompt() {
    const prompt = document.createElement("div");

    prompt.style.position = "fixed";
    prompt.style.top = "55%";
    prompt.style.left = "50%";
    prompt.style.transform = "translateX(-50%)";

    prompt.style.background = "rgba(0, 0, 0, 0.65)";
    prompt.style.color = "white";
    prompt.style.padding = "10px 16px";
    prompt.style.borderRadius = "6px";
    prompt.style.fontFamily = "Arial, sans-serif";
    prompt.style.fontSize = "16px";

    prompt.style.pointerEvents = "none";
    prompt.style.zIndex = "100";
    prompt.style.display = "none";

    document.body.appendChild(prompt);

    return prompt;
  }

  /**
   * Checks which interactable object the player
   * is currently looking at.
   */
  update() {
    this.target = null;

    // Ensure world positions are current
    this.camera.updateWorldMatrix(true, false);

    // Cast a ray from the center of the camera
    this.raycaster.setFromCamera(this.center, this.camera);

    // Check objects and their children
    const intersections = this.raycaster.intersectObjects(this.objects, true);

    if (intersections.length > 0) {
      // Start with the closest intersected mesh
      let object = intersections[0].object;

      // Search its parents for an interactable group
      while (object) {
        if (object.userData.interactable) {
          this.target = object;
          break;
        }

        object = object.parent;
      }
    }

    // Display the prompt if an object is targeted
    if (this.target) {
      this.prompt.textContent = "[E] " + this.target.userData.interactionText;

      this.prompt.style.display = "block";
    } else {
      this.prompt.style.display = "none";
    }
  }

  /**
   * Performs the targeted object's interaction.
   */
  interact() {
    this.update();

    if (this.target) {
      this.target.userData.interact();
      this.update();
    }
  }

  /**
   * Performs an object's secondary interaction.
   */
  secondaryInteract() {
    this.update();

    if (this.target?.userData.secondaryInteract) {
      this.target.userData.secondaryInteract();
      this.update();
    }
  }
}
