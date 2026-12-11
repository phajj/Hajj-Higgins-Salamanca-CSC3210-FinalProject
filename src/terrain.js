import * as THREE from "three";
import { worldNoise } from "./noise.js";

/**
 * Terrain Generation
 * Assisted by Claude Code
 * (copied from project 5)
 * @author Laura Salamanca
 */

// Terrain Creation
export class Terrain {
  /**
   * @param size       world-space width/depth of the terrain
   * @param segments   grid cells per side (vertices = segments + 1)
   * @param amplitude  max height in world units
   * @param scale      noise frequency; smaller = broader, smoother hills
   * @param clearing   the flattened campsite location
   */
  constructor({
    size = 400,
    segments = 200,
    amplitude = 12,
    scale = 0.012,
    clearing = null,
  } = {}) {
    this.size = size;
    this.segments = segments;
    this.step = size / segments;
    this.half = size / 2;
    this.amplitude = amplitude;
    this.perlin = worldNoise; // Shared with the temperature, so both use the same seed
    this.clearing = clearing;

    const n = segments + 1;
    this.heights = new Float32Array(n * n);

    this.geometry = new THREE.PlaneGeometry(size, size, segments, segments);
    this.geometry.rotateX(-Math.PI / 2); // lay flat

    // Natural hill height at any point
    const rawHeight = (x, z) => {
      // Base rolling hills (low octave count keeps it smooth)
      let h = this.perlin.fbm(x * scale, z * scale, 5);
      // Adds gentle high-frequency bumpiness so walking feels "bumpy"
      h += 0.05 * this.perlin.noise(x * 0.15, z * 0.15);
      return h * amplitude;
    };
    // The clearing is flattened to the natural height at its center
    const flatHeight = clearing ? rawHeight(clearing.x, clearing.z) : 0;

    // Fill the heightmap
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = j * this.step - this.half;
        const z = i * this.step - this.half;
        let height = rawHeight(x, z);
        if (clearing) {
          // 0 inside the flat area, easing up to 1 (untouched hills) at the outer edge
          const distance = Math.hypot(x - clearing.x, z - clearing.z);
          const keep = THREE.MathUtils.smoothstep(
            distance,
            clearing.inner,
            clearing.outer,
          );
          height = flatHeight + (height - flatHeight) * keep;
        }
        this.heights[i * n + j] = height;
      }
    }

    // Per-vertex color buffer, filled in by _updateColors()
    this.geometry.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(n * n * 3), 3),
    );

    this._syncGeometry();

    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true, // grass/dirt coloring from _updateColors()
      map: this._makeGrainTexture(), // fine speckle that multiplies with the vertex colors
      roughness: 1,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.castShadow = false; // terrain does NOT cast shadows
    this.mesh.receiveShadow = true; // but trees' shadows land on it
  }

  // Copy heights into the vertex buffer and recompute lighting normals
  _syncGeometry() {
    const pos = this.geometry.attributes.position;
    for (let k = 0; k < this.heights.length; k++) pos.setY(k, this.heights[k]);
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
    this.geometry.computeBoundingBox();
    this._updateColors();
  }

  // Add texture to terrain
  _updateColors() {
    const n = this.segments + 1;
    const normals = this.geometry.attributes.normal;
    const colors = this.geometry.attributes.color;

    const grassLight = new THREE.Color(0x5f9141);
    const grassDark = new THREE.Color(0x3b6b2a);
    const dirtLight = new THREE.Color(0x8a6a45);
    const dirtDark = new THREE.Color(0x5e4630);
    const grass = new THREE.Color(),
      dirt = new THREE.Color(),
      out = new THREE.Color();
    const smooth = (a, b, x) => {
      const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
      return t * t * (3 - 2 * t);
    };

    for (let i = 0; i <= this.segments; i++) {
      for (let j = 0; j <= this.segments; j++) {
        const k = i * n + j;
        const x = j * this.step - this.half;
        const z = i * this.step - this.half;

        // Large soft patches of lighter/darker grass
        const grassNoise =
          this.perlin.fbm(x * 0.03 + 100, z * 0.03 + 100, 3) * 0.5 + 0.5;
        const dirtNoise =
          this.perlin.fbm(x * 0.02 - 50, z * 0.02 - 50, 3) * 0.5 + 0.5;

        const slope = 1 - normals.getY(k);

        // Dirt shows up on steep spots and in noise patches
        let dirtAmount =
          smooth(0.05, 0.25, slope) + smooth(0.62, 0.78, dirtNoise) * 0.8;

        grass.lerpColors(grassDark, grassLight, grassNoise);
        dirt.lerpColors(dirtDark, dirtLight, grassNoise);
        if (this.clearing) {
          const c = this.clearing;
          const distance = Math.hypot(x - c.x, z - c.z);
          dirtAmount += (1 - smooth(c.inner * 0.5, c.inner, distance)) * 0.9;
        }
        out.lerpColors(grass, dirt, Math.min(dirtAmount, 1));
        colors.setXYZ(k, out.r, out.g, out.b);
      }
    }
    colors.needsUpdate = true;
  }

  // Small tiling noise texture drawn on a canvas
  _makeGrainTexture() {
    const s = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = s;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(s, s);
    for (let p = 0; p < s * s; p++) {
      const v = 170 + Math.random() * 85;
      img.data[p * 4] = img.data[p * 4 + 1] = img.data[p * 4 + 2] = v;
      img.data[p * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(this.size / 4, this.size / 4); // one tile every ~4 world units
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  // Ground height at any world (x, z) via bilinear interpolation
  // Use for the camera, tree placement, and collision
  heightAt(x, z) {
    const n = this.segments + 1;
    const gx = (x + this.half) / this.step;
    const gz = (z + this.half) / this.step;
    if (gx < 0 || gz < 0 || gx > this.segments || gz > this.segments) return 0;
    const j = Math.min(Math.floor(gx), this.segments - 1);
    const i = Math.min(Math.floor(gz), this.segments - 1);
    const fx = gx - j,
      fz = gz - i;
    const h00 = this.heights[i * n + j],
      h10 = this.heights[i * n + j + 1];
    const h01 = this.heights[(i + 1) * n + j],
      h11 = this.heights[(i + 1) * n + j + 1];
    return (
      (h00 * (1 - fx) + h10 * fx) * (1 - fz) + (h01 * (1 - fx) + h11 * fx) * fz
    );
  }
}
