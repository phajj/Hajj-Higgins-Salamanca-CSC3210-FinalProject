import * as THREE from "three";

/**
 * First-person campsite seating interactions.
 *
 * @author Laura Salamanca
 */

const SEATED_EYE_HEIGHT = 0.95;

export class SeatingSystem {
  constructor(camera, campsite, campfire) {
    this.camera = camera;
    this.campfire = campfire;

    this.isSitting = false;
    this.standingPosition = new THREE.Vector3();

    // Register all campsite seats
    campsite.traverse((object) => {
      if (object.userData.isSeat) {
        object.userData.interactable = true;
        object.userData.interactionText = "Sit down";

        object.userData.interact = () => {
          this.sitDown(object);
        };
      }
    });
  }

  sitDown(seat) {
    if (this.isSitting) return;

    // Save the player's previous position
    this.standingPosition.copy(this.camera.position);

    // Find the seat's world position
    const seatPosition = seat.getWorldPosition(new THREE.Vector3());

    // Move camera onto the seat
    this.camera.position.set(
      seatPosition.x,
      seatPosition.y + seat.userData.seatHeight + SEATED_EYE_HEIGHT,
      seatPosition.z,
    );

    // Face toward the campfire
    const firePosition = this.campfire.getWorldPosition(new THREE.Vector3());

    firePosition.y += 0.8;

    this.camera.lookAt(firePosition);

    this.isSitting = true;
  }

  standUp() {
    if (!this.isSitting) return;

    // Return to the previous standing position
    this.camera.position.copy(this.standingPosition);

    this.isSitting = false;
  }
}
