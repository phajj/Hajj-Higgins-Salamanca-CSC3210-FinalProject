import * as THREE from "three";

const textureLoader = new THREE.TextureLoader();

textureLoader.setPath(new URL("./textures/", import.meta.url).href);

const materialCache = new Map();

export function createTexturedMaterial(folder) {
  if (materialCache.has(folder)) {
    return materialCache.get(folder);
  }

  const colorTexture = textureLoader.load(`${folder}/color.jpg`);

  const normalTexture = textureLoader.load(`${folder}/normal.jpg`);

  const roughnessTexture = textureLoader.load(`${folder}/roughness.jpg`);

  colorTexture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshStandardMaterial({
    map: colorTexture,
    normalMap: normalTexture,
    roughnessMap: roughnessTexture,
    roughness: 1,
    metalness: 0,
  });

  materialCache.set(folder, material);

  return material;
}
