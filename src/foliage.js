import * as THREE from "three";

/**
 * Controls seasonal foliage color and visibility
 * for deciduous trees based on the in-game calendar.
 * Assisted by ChatGPT for seasonal blending logic
 * @author Laura Salamanca
 */

// Monthly foliage colors (January through December)
const MONTHLY_COLORS = [
  null, // January - bare
  null, // February - bare
  null, // March - bare
  0xa6cf63, // April - light spring green
  0x79b84b, // May - bright green
  0x438b36, // June - summer green
  0x286b30, // July - deep green
  0x397a32, // August - late summer green
  0xb4a23d, // September - yellow green
  0xdf702b, // October - orange
  0xa53b22, // November - deep red
  null, // December - bare
];

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Calculates the foliage color for the current date,
 * smoothly blending between consecutive months.
 *
 * @param {Date} date - Current in-game date
 * @returns {THREE.Color|null} Seasonal color or null
 */
function getSeasonalColor(date) {
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  const currentColor = MONTHLY_COLORS[month];
  const nextColor = MONTHLY_COLORS[(month + 1) % 12];

  // Deciduous trees are bare during winter
  if (currentColor === null) {
    return null;
  }

  const color = new THREE.Color(currentColor);

  // Keep the current color if next month is winter
  if (nextColor === null) {
    return color;
  }

  // Calculate how far through the month we are
  const hours = date.getUTCHours();

  const progress = (day - 1 + hours / 24) / DAYS_IN_MONTH[month];

  // Smoothly blend toward next month's color
  return color.lerp(new THREE.Color(nextColor), progress);
}

export class SeasonalFoliage {
  constructor(foliageMeshes) {
    this.foliageMeshes = foliageMeshes;

    // Store individual leaf brightness variations
    this.colorBuffers = new Map();

    const originalColor = new THREE.Color();

    for (const mesh of foliageMeshes) {
      const buffer = mesh.instanceColor;

      // Avoid processing shared ternary tree colors twice
      if (!buffer || this.colorBuffers.has(buffer)) {
        continue;
      }

      const variations = [];

      for (let i = 0; i < mesh.count; i++) {
        mesh.getColorAt(i, originalColor);

        const hsl = originalColor.getHSL({});

        variations.push(hsl.l);
      }

      // Calculate average original leaf lightness
      const average =
        variations.reduce((sum, value) => sum + value, 0) / variations.length;

      this.colorBuffers.set(buffer, {
        mesh,
        variations: variations.map((value) => value - average),
      });
    }
  }

  /**
   * Updates deciduous foliage for the current date.
   *
   * @param {Date} date - Current in-game date
   */
  update(date) {
    const seasonalColor = getSeasonalColor(date);

    // Hide foliage during winter
    for (const mesh of this.foliageMeshes) {
      mesh.visible = seasonalColor !== null;
    }

    // No need to update colors when leaves are hidden
    if (seasonalColor === null) {
      return;
    }

    const leafColor = new THREE.Color();

    // Update each unique instance color buffer
    for (const { mesh, variations } of this.colorBuffers.values()) {
      for (let i = 0; i < mesh.count; i++) {
        leafColor.copy(seasonalColor);

        // Preserve natural differences between leaves
        leafColor.offsetHSL(0, 0, variations[i]);

        mesh.setColorAt(i, leafColor);
      }

      mesh.instanceColor.needsUpdate = true;
    }
  }
}
