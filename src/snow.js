import * as THREE from "three";
import { getCurrentDate } from "./calendar.js";
import { Weather } from "./weather.js";

/**
 * Snow on every surface that faces the sky, scaled by the weather's snow cover.
 * Each material keeps its own Three.js shader, and a few added lines whiten its color.
 * (assisted by Claude Code)
 * @author Jackson Higgins
 */

const SNOW_COLOR = new THREE.Color(0xf4f8ff); // White with a hint of blue

// The low winter sun is dim and yellow, which would turn the snow tan, so lit snow is brightened and neutralized
const SNOW_BRIGHTNESS = 2.6; // How much brighter than its light makes it
const SNOW_WHITENESS = 0.9; // How much of the light's tint is removed: 0 keeps it all, 1 leaves only gray

/*
 * How far up a surface must face to hold snow, as the height of its normal: 0 faces sideways, 1 straight up.
 * Snow starts at `start` and is at its thickest from `full` up.
 */
export const GROUND_SNOW_FACING = { start: 0.4, full: 0.8 }; // Only the steepest banks stay bare
export const TREE_SNOW_FACING = { start: 0.1, full: 0.5 }; // Low, so steep and thin branches still hold snow
export const CAMP_SNOW_FACING = { start: 0.2, full: 0.55 }; // Low enough to fully cover the steep tent roofs

const FRAGMENT_DECLARATIONS = /* glsl */ `
uniform float snowCover;
uniform vec3 snowColor;
uniform float snowFacingStart;
uniform float snowFacingFull;
uniform float snowBrightness;
uniform float snowWhiteness;
`;

/*
 * Before lighting, once the normal is final.
 * The normal is in view space, so it's turned back to world space to find which way is up.
 */
const SNOW_BEFORE_LIGHTING = /* glsl */ `
vec3 snowWorldNormal = inverseTransformDirection(normal, viewMatrix);
float snowAmount = smoothstep(snowFacingStart, snowFacingFull, snowWorldNormal.y) * snowCover;
diffuseColor.rgb = mix(diffuseColor.rgb, snowColor, snowAmount);
`;

// After lighting, so shadows and nights still darken the snow
const SNOW_AFTER_LIGHTING = /* glsl */ `
vec3 snowGray = vec3(luminance(outgoingLight)) * snowColor;
vec3 snowLight = mix(outgoingLight, snowGray, snowWhiteness) * snowBrightness;
outgoingLight = mix(outgoingLight, snowLight, snowAmount);
`;

export class Snow {
  /**
   * Create the scene's snow. It starts with none on the ground until the first update.
   *
   * @param {Weather} weather The weather that decides the snow cover.
   */
  constructor(weather = new Weather()) {
    this.weather = weather;
    this.snowCoverUniform = { value: 0 }; // Shared by every snowy material, so one change updates them all
  }

  /**
   * Let snow settle on an object and everything inside it. Call it before the object is first drawn.
   * Objects that share a material also share its snow. Meshes with userData.holdsSnow set to false are skipped.
   *
   * @param {THREE.Object3D} object The object to cover, such as a mesh or a group of trees.
   * @param {{ start: number, full: number }} snowFacing How far up a surface must face to hold snow.
   */
  addTo(object, snowFacing = GROUND_SNOW_FACING) {
    object.traverse((child) => {
      if (!child.isMesh) return;
      if (child.userData.holdsSnow === false) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        // Only the lit materials this project uses; unlit ones, such as flames, lack the shader code snow hooks into
        const canHoldSnow = material.isMeshPhongMaterial || material.isMeshStandardMaterial;
        if (canHoldSnow) this.addToMaterial(material, snowFacing);
      }
    });
  }

  /**
   * Add the snow to a lit material's shader (Phong or Standard).
   *
   * @param {THREE.Material} material The material to change.
   * @param {{ start: number, full: number }} snowFacing How far up a surface must face to hold snow.
   */
  addToMaterial(material, snowFacing) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.snowCover = this.snowCoverUniform;
      shader.uniforms.snowColor = { value: SNOW_COLOR };
      shader.uniforms.snowFacingStart = { value: snowFacing.start };
      shader.uniforms.snowFacingFull = { value: snowFacing.full };
      shader.uniforms.snowBrightness = { value: SNOW_BRIGHTNESS };
      shader.uniforms.snowWhiteness = { value: SNOW_WHITENESS };

      const normalChunk = "#include <normal_fragment_maps>";
      const outputChunk = "#include <opaque_fragment>";
      const shaderWithSnowColor = shader.fragmentShader.replace(normalChunk, normalChunk + SNOW_BEFORE_LIGHTING);
      const shaderWithSnowLight = shaderWithSnowColor.replace(outputChunk, SNOW_AFTER_LIGHTING + outputChunk);
      shader.fragmentShader = FRAGMENT_DECLARATIONS + shaderWithSnowLight;
    };
  }

  /**
   * Match the snow to the in game date. Call once per frame.
   */
  update() {
    const currentDate = getCurrentDate();
    this.snowCoverUniform.value = this.weather.getSnowCoverAt(currentDate);
  }
}
