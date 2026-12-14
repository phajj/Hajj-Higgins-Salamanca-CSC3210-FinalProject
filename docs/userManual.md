# User Manual: *Season and Lunar Simulation*

Welcome to *Season and Lunar Simulation*, an interactive 3D scene of a campsite in a forest where time keeps moving. Every real-world second is 10 in-game minutes, so you can watch the sun rise and set, the moon go through its phases, and the seasons change around you. The weather, foliage, and lighting all change with the time of year.

This manual explains how to move around the world, interact with objects in and around the campsite, and control time, including resting at the campfire to skip ahead to any date and time you choose. For setup instructions, see [Getting Started](#getting-started).

## Table of Contents
- [Controls](#controls)
- [Building Blocks](#building-blocks)
- [Getting Started](#getting-started)
- [Exploring the World](#exploring-the-world)
- [Walkthrough](#walkthrough)
- [Design Decisions](#design-decisions)
- [Technical Challenges](#technical-challenges)

## Controls

| Input | Action |
| --- | --- |
| Click | Lock the mouse to the scene so you can look around |
| Mouse | Look around |
| W / A / S / D | Move forward / left / backward / right |
| F | Turn the flashlight on or off |
| T | Switch the temperature between °F and °C |
| E | Rest at the campfire (when "Press E to rest" is showing) |
| Esc | Unlock the mouse, or close the rest menu |

### Looking Around
Click anywhere in the scene to lock the mouse. The cursor disappears and is replaced by a small white dot in the center of the screen, and moving the mouse turns your view. Press **Esc** at any time to unlock the mouse and get your cursor back. Click the scene again to keep looking around.

<!-- Screenshot: the scene with the center dot pointed out -->

### Moving
Use **W**, **A**, **S**, and **D** to walk forward, left, backward, and right, relative to the direction you are looking. You can hold two keys at once to walk diagonally at the same speed. You walk over the hills of the terrain automatically, and you cannot walk through the campfire, benches, stumps, or tent. You can walk through the towels on the clothesline, which get pushed aside as you pass.

### Flashlight
Press **F** to turn the flashlight on, and press it again to turn it off. The flashlight starts off. It points where you are looking, so it is most useful at night, especially when the moon is new.

<!-- Screenshot: the same spot at night with the flashlight off and on -->

### Switching Temperature Units
The temperature is shown in the top left corner, below the date and time. Press **T** to switch it between Fahrenheit (°F) and Celsius (°C).

<!-- Screenshot: the top left display, annotated with the date, time, and temperature -->

### Resting at the Campfire
Resting lets you jump to any date and time, forward or backward.

1. Walk up to the campfire and look at it (the stones, logs, or flames) so the center dot is on it. **Press E to rest** appears on the screen.
2. Press **E**. The screen fades to black and the rest menu opens, starting on today's in-game date at 8:00 AM.
3. Pick a date in one of two ways:
   - Drag the **slider** to pick any day of the year shown.
   - Type the date in the **MM / DD / YYYY** boxes. The cursor moves to the next box on its own once one is full, and the day of the week is shown beside the date.
4. Pick the **time** you want to wake up.
5. Check the line below, which tells you how long you will rest (for example, "Rest for 2 days, 4 hours") or how far you will go back in time.
6. Press **Rest** (or **Enter**) to go. A loading bar fills as time passes, then the screen fades back into the world at the time you chose. Press **Cancel** (or **Esc**) to close the menu without changing the time.

The **Rest** button stays grayed out if the date isn't a real date (such as 02/30) or if the chosen time is the current in-game time.

<!-- Screenshot: the "Press E to rest" prompt at the campfire -->
<!-- Screenshot: the rest menu, annotated with the slider, date boxes, time, status line, and buttons -->
<!-- Screenshot: the loading bar while resting -->

## Building Blocks

### Terrain Generation and Perlin Noise
***TODO: Laura***

### Tree Generation with L-Systems
***TODO: Jackson***

### Initial Sun and Moon
***TODO: Jackson***

### First-Person Camera and Movement
***TODO: Peter***

## Getting Started

### Launching the Simulation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start a local server:
   ```bash
   npm start
   ```
3. Open the printed local address (e.g. `http://localhost:3000`) in your browser.

### Entering and Leaving the Scene

## Exploring the World
***TODO add scene screenshots***

### The On-Screen Display

### The Campsite

#### The Campfire

#### The Clothesline

### The Forest

### The Sky

#### Day and Night

#### The Moon and Its Phases

### The Seasons

#### Foliage

#### Temperature

#### Snow

## Walkthrough

### Exploring the Campsite

### Watching a Day Pass

### Skipping Ahead in Time

### Watching the Seasons Change

## Design Decisions

### Time Scale (1 Second = 10 Minutes)

### Starting at the Real-World Date and Time

### Resting at the Campfire to Skip Time

### Procedural Temperature

### Snow Driven by a 3-Day Average

### Features Cut from the Original Plan

## Technical Challenges

### Peter:
-

### Jackson:
-

### Laura:
-