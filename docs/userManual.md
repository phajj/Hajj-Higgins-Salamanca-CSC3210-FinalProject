# User Manual: _Season and Lunar Simulation_

Welcome to _Season and Lunar Simulation_, an interactive 3D scene of a campsite in a forest where time keeps moving. Every real-world second is 10 in-game minutes, so you can watch the sun rise and set, the moon go through its phases, and the seasons change around you. The weather, foliage, and lighting all change with the time of year.

This manual explains how to move around the world, interact with objects in and around the campsite, and control time, including resting at the campfire to skip ahead to any date and time you choose. For setup instructions, see [Getting Started](#getting-started).

## Table of Contents

- [Controls](#controls)
- [Background](#background)
- [Getting Started](#getting-started)
- [Exploring the World](#exploring-the-world)
- [Walkthrough](#walkthrough)
- [Design Decisions](#design-decisions)
- [Technical Challenges](#technical-challenges)

## Controls

| Input         | Action                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| Click         | Lock the mouse to the scene so you can look around                                                                 |
| Esc           | Unlock the mouse, or close the rest menu                                                                           |
| Mouse         | Look around                                                                                                        |
| W / A / S / D | Move forward / left / backward / right                                                                             |
| F             | Turn the flashlight on or off                                                                                      |
| T             | Switch the temperature between °F and °C                                                                           |
| E             | Interact with what you are looking at (see [Interacting with Objects](#interacting-with-objects))                  |
| R             | Secondary action on what you are looking at or holding (see [Interacting with Objects](#interacting-with-objects)) |

### Looking Around

Click anywhere in the scene to lock the mouse. The cursor disappears and is replaced by a small white dot in the center of the screen, and moving the mouse turns your view. Press **Esc** at any time to unlock the mouse and get your cursor back.

<img src="media/scene.png" alt="alt text" width="700" align="left">
<br clear="left">

### Moving

Use **W**, **A**, **S**, and **D** to walk forward, left, backward, and right, relative to the direction you are looking. You can hold two keys at once to walk diagonally at the same speed. You walk over the hills of the terrain automatically, and you cannot walk through the campfire, benches, stumps, or tent. You can walk through the towels on the clothesline, which get pushed aside as you pass.

### Flashlight

Press **F** to turn the flashlight on or off. It starts off and points where you are looking, so it is most useful at night, especially when the moon is new.

<img src="media/flashlight/off.png" alt="Campsite at night with the flashlight off" width="600"> <img src="media/flashlight/on.png" alt="Campsite at night with the flashlight on" width="600">

### Switching Temperature Units

The temperature is shown in the top left corner, below the date and time. Press **T** to switch it between Fahrenheit (°F) and Celsius (°C).

<img src="media/tempature.png" alt="alt text" width="600" align="left">
<br clear="left">

### Interacting with Objects

Walk up to an object and look at it so the center dot is on it. A prompt such as **[E] Sit down** appears below the dot. Press **E** to do what it says, or **R** for a second action when the prompt lists one.

#### Sitting on Benches and Stumps

Press **E** on a bench or stump to sit down, and again to stand up. You can look around while sitting but not walk.

<img src="media/seating/seating1.png" alt="seating1" width="600" align="left">
<br clear="left">

<img src="media/seating/seating2.png" alt="seating2" width="600" align="left">
<br clear="left">

#### Lanterns

Press **E** on a lantern to turn it on or off. The lanterns start on.

<img src="media/lanterns/lantern-on.png" alt="lantern-on" width="600" align="left">
<br clear="left">

<img src="media/lanterns/lantern-off.png" alt="lantern-off" width="600" align="left">
<br clear="left">

#### Radio

Press **E** on the radio to turn it on or off. While it is on, press **R** to skip to the next song.

<img src="media/radio.png" alt="radio" width="600" align="left">
<br clear="left">

#### Roasting Marshmallows

1. Press **E** on a marshmallow stick on the table to pick it up. A box in the bottom right corner shows how cooked the marshmallow is.

  <img src="media/marshmallows/marshmallow-table.png" alt="marshmallow-table" width="600" align="left">
<br clear="left">

2. Hold the marshmallow over the campfire flames. The box says **Roasting...** while it cooks, and the marshmallow goes from raw to toasting, golden brown, overcooked, and finally burnt.

  <img src="media/marshmallows/marshmallow-roasting.png" alt="marshmallow-roasting" width="600" align="left">
<br clear="left">

3. Press **R** at any time to swap it for a fresh marshmallow.
4. Press **E** on the table to put the stick back.

#### Campfire

Resting at the campfire skips to any date and time you choose, forward or backward.

1. Look at the campfire. **Press E to rest** appears on the screen.

   <img src="media/resting/1.png" alt="alt text" width="700" align="left">
   <br clear="left">

2. Press **E**. The screen fades to black and the rest menu opens, starting on today's in-game date at 8:00 AM.
3. Pick a date in one of two ways:
   - Drag the **slider** to pick any day of the year shown.
   - Type the date in the **MM / DD / YYYY** boxes. The cursor moves to the next box on its own once one is full, and the day of the week is shown beside the date.

   <img src="media/resting/3.png" alt="alt text" width="300" align="left">
   <br clear="left">

4. Pick the **time** you want to wake up.
5. Check the line below, which tells you how long you will rest (for example, "Rest for 2 days, 4 hours") or how far you will go back in time.
6. Press **Rest** (or **Enter**) to go. A loading bar fills as time passes, then the screen fades back into the world at the time you chose. Press **Cancel** (or **Esc**) to close the menu without changing the time.

   <img src="media/resting/6.png" alt="alt text" width="300" align="left">
   <br clear="left">

The **Rest** button stays grayed out if the date isn't a real date (such as 02/30) or if the chosen time is the current in-game time.

## Background

_Season and Lunar Simulation_ is the final project for CSC 3210 Computer Graphics, made by Peter Hajj, Jackson Higgins, and Laura Salamanca. It runs in a web browser and is built with [three.js](https://threejs.org/), a free JavaScript graphics library.

### Building Blocks

This project was built off of a previous project of ours, [_Forest Walking Simulator_](https://github.com/phajj/Hajj-Higgins-Salamanca-CSC3210-Project5) (Project 5): a first-person walking simulator through a procedurally generated forest, where the Perlin noise terrain ([see below](#terrain-generation-and-perlin-noise)) and L-system trees and plants ([see below](#tree-generation-with-l-systems)) are different on every load. A sun and moon circle the world for a day/night cycle with real-time shadows, and you can dig into the terrain as you explore.

For this project we kept the terrain, forest, sun and moon, and first-person controls, and removed terrain digging and terrain/tree highlighting.

#### Terrain Generation and Perlin Noise

The hills and valleys are made with [Perlin noise](https://en.wikipedia.org/wiki/Perlin_noise), a kind of "smooth randomness" that many games use to generate their worlds ([`src/terrain.js`](../src/terrain.js), [`src/noise.js`](../src/noise.js)). Plain random heights would make jagged spikes, but Perlin noise changes gradually from one spot to the next, so it makes rolling hills. Several layers of noise are stacked, from big hills down to small bumps, to make the ground look natural. The campsite is flattened so it sits on level ground, and the ground is colored with patches of grass and dirt.

The same noise is also reused over time instead of across the map to make the [temperature](math.md#temperature) and [weather](math.md#weather).

#### Tree Generation with L-Systems

The trees and plants are grown with [L-systems](https://en.wikipedia.org/wiki/L-system) ([`src/generators/`](../src/generators/), [`src/forest.js`](../src/forest.js)). An L-system starts with a few letters and repeatedly replaces them using simple rules, like "replace each bud with a branch that splits into three new buds." After a few rounds, the letters are read as drawing instructions (go forward, turn, start a branch, add leaves) to build the plant in 3D.

The forest has two kinds of leafy trees, pine trees, and small fern-like plants. Some follow fixed rules and some use random choices, so many trees are one of a kind. The leafy trees change color with the seasons and are bare in winter, while the pines stay green all year.

### What We Added

On top of those building blocks, we added everything to do with the passage of time:

- **Calendar and clock:** a fast in-game clock (1 real second is 10 in-game minutes) on a real calendar, starting at your computer's date and time ([Calendar math](math.md#calendar)).
- **Sun:** follows the real sun's path over Boston, so summer days are longer than winter days ([Sun math](math.md#sun)).
- **Moon:** its phase matches the real moon on any date ([Moon math](math.md#moon)).
- **Temperature:** changes with the season and time of day, with random warm and cold spells ([Temperature math](math.md#temperature)).
- **Weather and snow:** storms of falling rain or fractal snowflakes depending on the temperature, and snow that builds up on the ground, trees, and campsite after cold days and melts when it warms ([Weather math](math.md#weather), [Snow math](math.md#snow)).
- **Campsite:** a campfire, benches, stumps, tents, lanterns, a radio, marshmallow roasting, and a clothesline with towels that sway in the wind.

The exact formulas, with sources, are in [Project Math](math.md).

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

**_TODO add scene screenshots_**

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

#### Weather

Storms roll in about every three days and last anywhere from under an hour to about a day and a half. Whether a storm brings snow or rain depends on the exact temperature (the display in the top left corner rounds it, so at a shown 32°F (0°C) either can fall):

- **At 32°F (0°C) or below**, snowflakes drift down, swaying and tumbling in the wind. Look closely and each flake is a small six-pointed fractal, a [Koch snowflake](https://en.wikipedia.org/wiki/Koch_snowflake).
- **Above 32°F (0°C)**, rain falls in fast streaks, slanted by the wind.

The snow or rain falls all around you wherever you walk. It builds up over a couple of seconds when a storm starts and thins out when the storm ends, and if the temperature crosses freezing in the middle of a storm, the snow turns into rain or the rain into snow.

The weather is worked out from the date and time alone, so resting to a date always brings that date's weather. Winters are cold enough that most storms bring snow from late November through mid-March. To see rain, rest at the campfire until **April 8, 2027 at 8:00 PM**, during a long rainy spell. The exact rules are in [Weather math](math.md#weather) and [Snowflakes and raindrops](math.md#snowflakes-and-raindrops).

#### Snow

After a few days of freezing weather, snow covers the ground, the trees, and the campsite: the tents, benches, stumps, firewood, table, lanterns, radio, and the clothesline's sticks. Snow settles on surfaces that face up, so the tops of logs and tent roofs turn white while only the steepest banks stay bare. The campfire stays clear because its heat would melt the snow. The towels on the clothesline, which flap in the wind, stay clear too.

Snow on the ground works differently from falling snow. Snow only **falls** at 32°F (0°C) or below, but how much snow **covers the ground** depends on the **average temperature over the last three days**, not the temperature right now. The ground is fully covered when that average is 28°F (−2°C) or colder, bare when it is 36°F (2°C) or warmer, and partly covered in between. So snow already on the ground can last above freezing, even while rain is falling, and melts away only after a few warmer days. See [Design Decisions](#snow-driven-by-a-3-day-average) for why, and [Snow math](math.md#snow) for the details.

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

Real snow builds up over a cold stretch and doesn't melt the moment one afternoon gets warm. If snow cover followed the temperature right now, the ground would flash white and green every day as the temperature swings between day and night. Instead, snow cover follows the average of 12 temperatures taken 6 hours apart over the last 3 days. Because 6 hours divides evenly into a day, the samples always land at the same four times of day, so the warm afternoons and cold nights cancel out and only the real trend is left.

### Features Cut from the Original Plan

## Technical Challenges

### Peter:

-

### Jackson:

-

### Laura:

-
