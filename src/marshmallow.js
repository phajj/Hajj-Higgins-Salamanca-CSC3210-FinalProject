import * as THREE from "three";

/**
 * First-person marshmallow roasting.
 * Assisted by ChatGPT
 * @author Laura Salamanca
 */

const STICK_LENGTH = 1.8;
const STICK_RADIUS = 0.018;

const MARSHMALLOW_RADIUS = 0.11;
const MARSHMALLOW_HEIGHT = 0.22;

const TOAST_TIME = 6;
const BURN_TIME = 12;

const ROAST_DISTANCE = 0.9;

const RAW_COLOR = new THREE.Color(0xfff8ed);
const TOASTED_COLOR = new THREE.Color(0xb77a39);
const BURNT_COLOR = new THREE.Color(0x30231d);

export function createMarshmallowStick() {
  const group = new THREE.Group();

  const stickMaterial = new THREE.MeshStandardMaterial({
    color: 0x795337,
    roughness: 1,
  });

  const marshmallowMaterial = new THREE.MeshStandardMaterial({
    color: RAW_COLOR.clone(),
    roughness: 0.9,
  });

  // Wooden stick
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(STICK_RADIUS, STICK_RADIUS, STICK_LENGTH, 12),
    stickMaterial,
  );

  stick.rotation.x = Math.PI / 2;
  stick.position.z = -STICK_LENGTH / 2;

  group.add(stick);

  // Marshmallow at the end of the stick
  const marshmallow = new THREE.Mesh(
    new THREE.CylinderGeometry(
      MARSHMALLOW_RADIUS,
      MARSHMALLOW_RADIUS,
      MARSHMALLOW_HEIGHT,
      24,
    ),
    marshmallowMaterial,
  );

  marshmallow.rotation.x = Math.PI / 2;
  marshmallow.position.z = -STICK_LENGTH + 0.1;

  group.add(marshmallow);

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  group.userData.marshmallow = marshmallow;
  group.userData.marshmallowMaterial = marshmallowMaterial;

  group.userData.cookTime = 0;

  return group;
}

export class MarshmallowSystem {
  constructor(camera, table, campfire) {
    this.camera = camera;
    this.table = table;
    this.campfire = campfire;

    this.heldStick = null;

    this.marshmallowPosition = new THREE.Vector3();
    this.firePosition = new THREE.Vector3();

    this.createSticks();
    this.createStatus();

    table.userData.interactable = false;
    table.userData.interactionText = "Return marshmallow stick";

    table.userData.interact = () => {
      if (this.heldStick) {
        this.returnStick();
      }
    };
  }

  // Place two roasting sticks on the table
  createSticks() {
    for (let i = 0; i < 2; i++) {
      const stick = createMarshmallowStick();

      stick.scale.setScalar(0.75);

      stick.position.set(0.68, 0.94, -0.2 + i * 0.4);

      stick.rotation.y = Math.PI / 2;

      // Save original table position
      stick.userData.homePosition = stick.position.clone();

      stick.userData.homeRotation = stick.rotation.clone();

      stick.userData.interactable = true;

      stick.userData.interactionText = "Pick up marshmallow stick";

      stick.userData.interact = () => {
        if (this.heldStick) {
          this.returnStick();
        } else {
          this.pickUpStick(stick);
        }
      };

      this.table.add(stick);
    }
  }

  // Attach the stick to the player's camera
  pickUpStick(stick) {
    if (this.heldStick) return;

    this.heldStick = stick;

    this.camera.add(stick);

    stick.scale.setScalar(1);

    stick.position.set(0.45, -0.4, -0.35);

    stick.rotation.set(0.12, 0.2, 0);

    stick.userData.interactable = false;

    // Enable table interaction while holding a stick
    this.table.userData.interactable = true;
    this.table.userData.interactionText = "Return marshmallow stick";

    this.status.style.display = "block";

    for (const child of this.table.children) {
      if (child.userData.marshmallow) {
        child.userData.interactionText = "Return marshmallow stick";
      }
    }
  }

  // Return the stick to the table
  returnStick() {
    if (!this.heldStick) return;

    const stick = this.heldStick;

    this.table.add(stick);

    stick.position.copy(stick.userData.homePosition);

    stick.rotation.copy(stick.userData.homeRotation);

    stick.scale.setScalar(0.75);

    stick.userData.interactable = true;

    this.heldStick = null;

    // Disable table interaction when not holding a stick
    this.table.userData.interactable = false;

    this.status.style.display = "none";

    for (const child of this.table.children) {
      if (child.userData.marshmallow) {
        child.userData.interactionText = "Pick up marshmallow stick";
      }
    }
  }

  // Replace the current marshmallow
  replaceMarshmallow() {
    if (!this.heldStick) return;

    const data = this.heldStick.userData;

    data.cookTime = 0;

    data.marshmallowMaterial.color.copy(RAW_COLOR);
  }

  // Create a small cooking status display
  createStatus() {
    this.status = document.createElement("div");

    Object.assign(this.status.style, {
      position: "fixed",
      bottom: "30px",
      right: "30px",
      background: "rgba(0, 0, 0, 0.65)",
      color: "white",
      padding: "12px 18px",
      borderRadius: "8px",
      fontFamily: "Arial, sans-serif",
      fontSize: "14px",
      pointerEvents: "none",
      zIndex: "100",
      display: "none",
    });

    document.body.appendChild(this.status);
  }

  // Update roasting every frame
  update(deltaTime) {
    if (!this.heldStick) return;

    const data = this.heldStick.userData;

    // Find the marshmallow's actual world position
    data.marshmallow.getWorldPosition(this.marshmallowPosition);

    // Find the center of the fire
    this.campfire.getWorldPosition(this.firePosition);

    this.firePosition.y += 1;

    // Calculate distance from the flames
    const distance = this.marshmallowPosition.distanceTo(this.firePosition);

    const isRoasting = distance < ROAST_DISTANCE;

    if (isRoasting) {
      data.cookTime = Math.min(data.cookTime + deltaTime, BURN_TIME);
    }

    // Update marshmallow color
    if (data.cookTime <= TOAST_TIME) {
      data.marshmallowMaterial.color.lerpColors(
        RAW_COLOR,
        TOASTED_COLOR,
        data.cookTime / TOAST_TIME,
      );
    } else {
      data.marshmallowMaterial.color.lerpColors(
        TOASTED_COLOR,
        BURNT_COLOR,
        (data.cookTime - TOAST_TIME) / (BURN_TIME - TOAST_TIME),
      );
    }

    // Determine cooking status
    let state = "Raw";

    if (data.cookTime >= BURN_TIME) {
      state = "Burnt";
    } else if (data.cookTime >= 9) {
      state = "Overcooked";
    } else if (data.cookTime >= 5) {
      state = "Golden brown";
    } else if (data.cookTime > 0) {
      state = "Toasting";
    }

    this.status.innerHTML = `
      <strong>Marshmallow: ${state}</strong>
      <br>
      ${isRoasting ? "Roasting..." : "Not over fire"}
      <br>
      Cooking time: ${data.cookTime.toFixed(1)}s
      <br>
      [R] Replace marshmallow
    `;
  }
}
