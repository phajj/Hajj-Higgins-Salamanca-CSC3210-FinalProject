import * as THREE from "three";

const PLAYLIST = [
  "At the Sky Bar.mp3",
  "Lofi Wonderland.mp3",
  "That Sounds Like Christmas.mp3",
  "Warm Embrace.mp3",
];

/**
 * Creates an interactable camping radio.
 * Assisted by ChatGPT
 * @author Laura Salamanca
 */

export function createRadio(listener) {
  const radio = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x455c46,
    roughness: 0.7,
  });

  const blackMaterial = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 0.8,
  });

  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xaaaaaa,
    metalness: 0.7,
    roughness: 0.3,
  });

  // Radio body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.35, 0.22),
    bodyMaterial,
  );

  body.position.y = 0.175;
  radio.add(body);

  // Speaker
  const speaker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.025, 32),
    blackMaterial,
  );

  speaker.rotation.x = Math.PI / 2;
  speaker.position.set(-0.16, 0.175, 0.12);

  radio.add(speaker);

  // Radio display
  const display = new THREE.Mesh(
    new THREE.BoxGeometry(0.23, 0.08, 0.015),
    blackMaterial,
  );

  display.position.set(0.15, 0.25, 0.12);
  radio.add(display);

  // Two control knobs
  for (let i = 0; i < 2; i++) {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.035, 16),
      metalMaterial,
    );

    knob.rotation.x = Math.PI / 2;

    knob.position.set(0.09 + i * 0.12, 0.12, 0.13);

    radio.add(knob);
  }

  // Antenna
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.012, 0.55, 8),
    metalMaterial,
  );

  antenna.rotation.z = -Math.PI / 8;
  antenna.position.set(0.27, 0.6, 0);

  radio.add(antenna);

  // Carrying handle
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.018, 8, 24, Math.PI),
    blackMaterial,
  );

  handle.position.y = 0.35;
  radio.add(handle);

  // Power indicator
  const indicatorMaterial = new THREE.MeshStandardMaterial({
    color: 0x333333,
    emissive: 0x33ff44,
    emissiveIntensity: 0,
  });

  const indicator = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 12, 12),
    indicatorMaterial,
  );

  indicator.position.set(0.27, 0.31, 0.12);
  radio.add(indicator);

  // Enable shadows
  radio.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  // Positional audio
  const sound = new THREE.PositionalAudio(listener);

  sound.setLoop(false);
  sound.setVolume(0.5);
  sound.setRefDistance(2);
  sound.setRolloffFactor(1.5);

  radio.add(sound);

  const audioLoader = new THREE.AudioLoader();

  let currentSong = 0;
  let isOn = false;
  let loadRequest = 0;

  // Update the interaction prompt
  function updatePrompt() {
    radio.userData.interactionText = isOn
      ? "Turn off radio | [R] Next song"
      : "Turn on radio";
  }

  // Load and play the current song
  function playSong() {
    const request = ++loadRequest;

    if (sound.isPlaying) {
      sound.stop();
    }

    const song = PLAYLIST[currentSong];

    audioLoader.load(
      new URL(`./audio/${song}`, import.meta.url).href,
      (buffer) => {
        // Ignore outdated requests or a powered-off radio
        if (!isOn || request !== loadRequest) {
          return;
        }

        sound.setBuffer(buffer);
        sound.play();
      },
      undefined,
      (error) => {
        console.error("Could not load song:", song, error);
      },
    );
  }

  // Cycle to the next song
  function nextSong() {
    currentSong = (currentSong + 1) % PLAYLIST.length;

    if (isOn) {
      playSong();
    }
  }

  // Automatically advance when a song finishes
  sound.onEnded = () => {
    sound.isPlaying = false;

    if (isOn) {
      nextSong();
    }
  };

  // Primary interaction: power on/off
  radio.userData.interactable = true;
  radio.userData.interactionText = "Turn on radio";

  radio.userData.interact = async () => {
    isOn = !isOn;

    if (isOn) {
      indicatorMaterial.emissiveIntensity = 2;

      await listener.context.resume();

      if (isOn) {
        playSong();
      }
    } else {
      // Cancel any pending audio load
      loadRequest++;

      if (sound.isPlaying) {
        sound.stop();
      }

      indicatorMaterial.emissiveIntensity = 0;
    }

    updatePrompt();
  };

  // Secondary interaction: skip song
  radio.userData.secondaryInteract = () => {
    if (isOn) {
      nextSong();
    }
  };

  return radio;
}
