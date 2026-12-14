/**
 * This class represents the plays body to cast shadow.
 * It creates an invisible body with no materials, only used to cast shadows.
 * (assisted by GitHub Copilot auto-complete for dementions and body-part locations)
 * (copied from project 5)
 * @author Peter Hajj
 */

import * as THREE from "three";

// Draws nothing to the screen (no color, no depth), but still renders into the shadow map (assisted by Claude Code)
const shadowOnlyMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

// Body layout (heights above the ground)
const TORSO_BOTTOM = 1.5;
const TORSO_HEIGHT = 1;
const TORSO_TOP = TORSO_BOTTOM + TORSO_HEIGHT;
const SHOULDER_HEIGHT = TORSO_TOP - 0.05; // Inside the torso so the arms stay attached
const HIP_HEIGHT = TORSO_BOTTOM + 0.1; // Inside the torso so the legs stay attached
const FOOT_SINK = 0.15; // Pushes the feet into the ground so their shadow never floats

const head = new THREE.SphereGeometry(0.4, 32, 32);

const torso = new THREE.CylinderGeometry(0.4, 0.4, TORSO_HEIGHT, 32);

// Limbs pivot at the shoulder/hip instead of their middle (assisted by Claude Code)
const arm = new THREE.CylinderGeometry(0.2, 0.2, 0.8, 32).translate(0, -0.4, 0);
// 1 unit long, so scale.y is the leg's length
const leg = new THREE.CylinderGeometry(0.2, 0.2, 1, 32).translate(0, -0.5, 0);

const playerBody = new THREE.Group();
const arms = [];
const legs = [];

/**
 * Creates the players body with no materials or meshes, only used for casting shadows
 * @returns {THREE.Group} The players body
 */
export function createPlayerBody() {
    // Head (overlaps the torso so there is no gap at the neck)
    const headMesh = new THREE.Mesh(head);
    headMesh.position.set(0, TORSO_TOP + 0.3, 0);
    playerBody.add(headMesh);

    // Torso
    const torsoMesh = new THREE.Mesh(torso);
    torsoMesh.position.set(0, TORSO_BOTTOM + TORSO_HEIGHT / 2, 0);
    playerBody.add(torsoMesh);

    // Arms (overlap the torso)
    for (const side of [-1, 1]) {
        const armMesh = new THREE.Mesh(arm);
        armMesh.position.set(side * 0.55, SHOULDER_HEIGHT, 0);
        playerBody.add(armMesh);
        arms.push(armMesh);
    }

    // Legs (length is set by plantFeet)
    for (const side of [-1, 1]) {
        const legMesh = new THREE.Mesh(leg);
        legMesh.position.set(side * 0.2, HIP_HEIGHT, 0);
        legMesh.scale.y = HIP_HEIGHT + FOOT_SINK;
        playerBody.add(legMesh);
        legs.push(legMesh);
    }

    // Every part is invisible but casts a shadow (assisted by Claude Code)
    playerBody.children.forEach((part) => {
        part.material = shadowOnlyMaterial;
        part.castShadow = true;
    });

    return playerBody;
}

const STRIDE_SPEED = 0.006; // radians per millisecond

/**
 * Moves the arms (left and right) at an angel while the player moves (based on delta time)
 */
export function moveArms() {
    const armSwingAngle = Math.sin(Date.now() * STRIDE_SPEED) * 0.5; // Swing angle based on delta time
    // Rotate about x so arms swing forward/back (assisted by Claude Code)
    arms[0].rotation.x = armSwingAngle;
    arms[1].rotation.x = -armSwingAngle;
}

/**
 * Moves the legs (left and right) at an angel while the player moves (based on delta time)
 */
export function moveLegs() {
    const legSwingAngle = Math.sin(Date.now() * STRIDE_SPEED) * 0.5; // Swing angle based on delta time
    legs[0].rotation.x = -legSwingAngle;
    legs[1].rotation.x = legSwingAngle;
}

const LIMB_RESET_SPEED = 8; // How quickly limbs ease back to standing (higher = faster)

/**
 * Smoothly eases the arms and legs back to their standing angle while the player is not moving.
 * Each frame the limbs move a fraction of the way to 0, so they slow down as they settle.
 * (assisted by Claude Code)
 * @param {number} deltaTime Seconds since the last frame
 */
export function resetLimbs(deltaTime) {
    for (const limb of [...arms, ...legs]) {
        limb.rotation.x = THREE.MathUtils.damp(limb.rotation.x, 0, LIMB_RESET_SPEED, deltaTime);
    }
}

// Reused every frame by plantFeet()
const hip = new THREE.Vector3();
const legDirection = new THREE.Vector3();
const legRotation = new THREE.Quaternion();

/**
 * Stretches each leg so its foot reaches the ground under it, even on slopes or mid-swing.
 * Call after the body has been moved and rotated for this frame.
 * (assisted by Claude Code)
 * @param {(x: number, z: number) => number} heightAt Ground height at a world (x, z)
 */
export function plantFeet(heightAt) {
    playerBody.updateMatrixWorld();
    for (const legMesh of legs) {
        legMesh.getWorldPosition(hip);
        // Direction the leg points (its local -y axis)
        legDirection.set(0, -1, 0).applyQuaternion(legMesh.getWorldQuaternion(legRotation));

        // The foot's position and the leg's length depend on each other, so refine a few times
        let length = HIP_HEIGHT;
        for (let i = 0; i < 3; i++) {
            const footX = hip.x + legDirection.x * length;
            const footZ = hip.z + legDirection.z * length;
            length = (heightAt(footX, footZ) - hip.y) / legDirection.y;
        }

        legMesh.scale.y = Math.max(length, 0.1) + FOOT_SINK;
    }
}
