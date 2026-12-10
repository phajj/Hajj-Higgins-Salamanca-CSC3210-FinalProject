# Asset Credits and Licensing

This document records the sources, licenses, and usage of models and textures incorporated into the Season and Lunar Simulation project.

## Original 3D Models

The following campsite models were created programmatically by Laura Salamanca using Three.js geometry. No external 3D models were downloaded for these components.

|Model|Creator|Implementation|
|-|-|-|
|Campfire stone ring|Laura Salamanca|IcosahedronGeometry|
|Campfire logs|Laura Salamanca|CylinderGeometry|
|Log benches|Laura Salamanca|CylinderGeometry|
|Stump seating|Laura Salamanca|CylinderGeometry|
|A-frame tents|Laura Salamanca|ExtrudeGeometry and ShapeGeometry|

## External Textures

External textures are used to improve the visual realism of the campsite. Texture maps include color, normal, and roughness maps.

|Asset|Source|License|Usage|
|-|-|-|-|
|[Rock020](https://ambientcg.com/a/Rock020)|ambientCG|CC0 1.0 Universal|Campfire stone ring|
|[Bark014](https://ambientcg.com/a/Bark014)|ambientCG|CC0 1.0 Universal|Logs, benches, and stump seating|
|[Wood021](https://ambientcg.com/a/Wood021)|ambientCG|CC0 1.0 Universal|Cut surfaces of logs and stumps|
|[Fabric037](https://ambientcg.com/view?id=Fabric037)|ambientCG|CC0 1.0 Universal|A-frame camping tents|

## Texture Modifications

* Fabric textures are tiled across the tent surfaces to prevent stretching.
* The fabric color map can be converted to grayscale to support individual tent colors through Three.js material tinting.
* Normal and roughness maps are retained for use in surface rendering.



## License Information

All external textures listed in this document are provided by ambientCG under the Creative Commons CC0 1.0 Universal public-domain dedication.



CC0 permits the use, modification, and redistribution of assets without mandatory attribution. Credit is included for documentation purposes and to acknowledge the original
asset provider.



* Asset provider: [ambientCG](https://ambientcg.com/)
* License: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)



