# User Manual: _Season and Lunar Simulation_

This project is an interactive 3D scene of a campsite in a forest where time keeps moving. Every real-world second is 10 in-game minutes, so you can watch the sun rise and set, the moon go through its phases, and the seasons change around you. The weather, foliage, and lighting all change with the time of year.

This manual explains how to move around the world, interact with objects in and around the campsite, and control time, including resting at the campfire to skip ahead to any date and time you choose. For setup instructions, see [Launching the Simulation](#launching-the-simulation).

## Table of Contents

- [Controls](#controls)
- [Sun and Moon](#sun-and-moon)
- [The Seasons](#the-seasons)
- [Launching the Simulation](#launching-the-simulation)
- [Background](#background)
- [Design Decisions](#design-decisions)
- [Technical Challenges](#technical-challenges)

## Controls

| Input         | Action                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| Click         | Lock the mouse to the scene so you can look around                                                                 |
| Esc           | Unlock the mouse, close the rest menu or pause menu, or exit the timelapse                                         |
| Mouse         | Look around                                                                                                        |
| W / A / S / D | Move forward / left / backward / right                                                                             |
| F             | Turn the flashlight on or off                                                                                      |
| T             | Switch the temperature between °F and °C                                                                           |
| E             | Interact with what you are looking at (see [Interacting with Objects](#interacting-with-objects))                  |
| R             | Secondary action on what you are looking at or holding (see [Interacting with Objects](#interacting-with-objects)) |
| H             | Show or hide the list of controls in the top right corner                                                          |
| Space         | Pause or resume the game (see [Pause Menu](#pause-menu))                                                           |

### Looking Around

Click anywhere in the scene to lock the mouse. The cursor disappears and is replaced by a small white dot in the center of the screen, and moving the mouse turns your view. Press **Esc** at any time to unlock the mouse and get your cursor back.

<img src="media/scene.png" alt="The campsite at sunrise" width="700" align="left">
<br clear="left">

### Moving

Use **W**, **A**, **S**, and **D** to walk forward, left, backward, and right, relative to the direction you are looking. You can hold two keys at once to walk diagonally at the same speed. You walk over the hills of the terrain automatically, and you cannot walk through the campfire, benches, stumps, or tent. You can walk through the towels on the clothesline, which get pushed aside as you pass.

### Flashlight

Press **F** to turn the flashlight on or off. It starts off and points where you are looking, so it is most useful at night, especially when the moon is new.

<img src="media/flashlight/off.png" alt="Campsite at night with the flashlight off" width="600"> <img src="media/flashlight/on.png" alt="Campsite at night with the flashlight on" width="600">

### Switching Temperature Units

The temperature is shown in the top left corner, below the date and time. Press **T** to switch it between Fahrenheit (°F) and Celsius (°C).

<img src="media/temperature.png" alt="The date, time, and temperature in the top left corner" width="600" align="left">
<br clear="left">

### Interacting with Objects

Walk up to an object and look at it so the center dot is on it. A prompt such as **[E] Sit down** appears below the dot. Press **E** to do what it says, or **R** for a second action when the prompt lists one.

#### Sitting on Benches and Stumps

Press **E** on a bench or stump to sit down, and again to stand up. You can look around while sitting but not walk.

<img src="media/seating/seating1.png" alt="Looking at a log bench with the [E] Sit down prompt" width="600"> <img src="media/seating/seating2.png" alt="Sitting by the campfire with the [E] Stand up prompt" width="600">

#### Lanterns

Press **E** on a lantern to turn it on or off. The lanterns start on.

<img src="media/lanterns/lantern-on.png" alt="A lantern turned on" width="600"> <img src="media/lanterns/lantern-off.png" alt="A lantern turned off" width="600">

#### Radio

Press **E** on the radio to turn it on or off. While it is on, press **R** to skip to the next song.

<img src="media/radio.png" alt="The radio at the campsite" width="600" align="left">
<br clear="left">

#### Roasting Marshmallows

1. Press **E** on a marshmallow stick on the table to pick it up. A box in the bottom right corner shows how cooked the marshmallow is.

   <img src="media/marshmallows/marshmallow-table.png" alt="Marshmallow sticks on the table" width="600" align="left">
   <br clear="left">

2. Hold the marshmallow over the campfire flames. The box says **Roasting...** while it cooks, and the marshmallow goes from raw to toasting, golden brown, overcooked, and finally burnt.

   <img src="media/marshmallows/marshmallow-roasting.png" alt="Roasting a marshmallow over the campfire" width="600" align="left">
   <br clear="left">

3. Press **R** at any time to swap it for a fresh marshmallow.
4. Press **E** on the table to put the stick back.

#### Clothesline

The three towels on the clothesline are a cloth simulation. They sway and flap in the wind, which gusts and calms over time, and they bump into each other instead of passing through. Walk through them and they get pushed out of your way, then swing back once you pass.

<img src="media/clothLine.png" alt="Cloth Line" width="600" align="left">
<br clear="left">

#### Campfire

Resting at the campfire skips to any date and time you choose, forward or backward.

1. Look at the campfire. **Press E to rest** appears on the screen.

   <img src="media/resting/1.png" alt="The Press E to rest prompt at the campfire" width="700" align="left">
   <br clear="left">

2. Press **E**. The screen fades to black and the rest menu opens, starting on today's in-game date at 8:00 AM.
3. Pick a date in one of two ways:
   - Drag the **slider** to pick any day of the year shown.
   - Type the date in the **MM / DD / YYYY** boxes. The cursor moves to the next box on its own once one is full, and the day of the week is shown beside the date.

   <img src="media/resting/3.png" alt="The rest menu's date slider and date boxes" width="300" align="left">
   <br clear="left">

4. Pick the **time** you want to wake up.
5. Check the line below, which tells you how long you will rest (for example, "Rest for 2 days, 4 hours") or how far you will go back in time.
6. Press **Rest** (or **Enter**) to go. A loading bar fills as time passes, then the screen fades back into the world at the time you chose. Press **Cancel** (or **Esc**) to close the menu without changing the time.

   <img src="media/resting/6.png" alt="The loading bar while resting" width="300" align="left">
   <br clear="left">

The **Rest** button stays grayed out if the date isn't a real date (such as 02/30) or if the chosen time is the current in-game time.

### Pause Menu

Press **Space** to pause. Everything stops, including the clock, the weather, and the radio, which picks up mid-song when you resume. Click a button, or move between them with the arrow keys or **Tab** and press **Enter**:

<img src="media/pauseMenu.png" alt="The pause menu" width="250" align="left">
<br clear="left">

- **Resume:** go back to the game. **Space** or **Esc** does the same.
- **Restart:** reload the page, which generates a new forest and resets the clock to your computer's date and time.
- **Timelapse:** move the camera to a spot just east of the campsite, looking west toward the sunset, and run time 50 times faster. You can look around with the mouse but not move. Press **Esc** to go back to where you were, at normal speed.
- **User Manual:** open this manual in a new tab.
- **Credits:** show the team, with links to each member's GitHub. Press **Back** or **Esc** to return.
- **Dr. Stuetzle:** see Dr. Stuetzle dripped out with sunglasses by hovering the cursor over him 😎

![Cool Kid Stuetzle](media/Stuetzle.png)

## Sun and Moon

### The Sun

The sun follows its real path over Boston, from about 15 hours of daylight on June 21 to under 9 on December 21.

The sky changes with the sun: blue during the day, deep purple at twilight, and black at night. At sunrise and sunset the part of the sky near the sun glows pink, red, and orange, and the sunlight turns orange as the sun nears the horizon.

<img src="media/sky/dusk-moon.png" alt="A crescent moon in the purple sky over the campfire just after sunset" width="600" align="left">
<br clear="left">

### The Moon

The moon's phase matches the real moon on any date, from a thin crescent to a full moon and back. Moonlight is a cool blue and casts shadows at night, brightest when the moon is full and high in the sky.

A full moon rises as the sun sets and is up all night, while a new moon stays near the sun and can't be seen, which makes it the darkest time to use the flashlight. To see a full moon, rest at the campfire until **December 24, 2026 at 9:00 PM** and look east. For a thin crescent, rest until **January 11, 2027 at 5:30 PM** and look southwest after sunset.

<img src="media/sky/full-moon.png" alt="A full moon over the snowy forest on December 24" width="600"> <img src="media/sky/crescent-moon.png" alt="A thin crescent moon above the trees after sunset on January 11" width="600">

## The Seasons

### Foliage

The leafy trees change color a little each day. They grow in light green in April, deepen to a dark green through the summer, then turn yellow, orange, and deep red in the fall before dropping their leaves from December through March. The pine trees stay green all year.

**Spring**

<img src="media/foliage/Spring.png" alt="Forest foliage in spring" width="600" align="left">
<br clear="left">

**Summer**

<img src="media/foliage/Summer.png" alt="Forest foliage in summer" width="600" align="left">
<br clear="left">

**Fall**

<img src="media/foliage/Fall.png" alt="Forest foliage in fall" width="600" align="left">
<br clear="left">

**Winter**

<img src="media/foliage/Winter.png" alt="Forest foliage in winter" width="600" align="left">
<br clear="left">

### Temperature

The temperature follows the seasons, from around 8°F (−13°C) in late January to around 92°F (33°C) in late July. Each day it peaks in the afternoon and dips overnight, and random warm spells and cold snaps lasting a few days are added on top. See [Temperature math](math.md#temperature) for the formula.

### Weather

Storms roll in about every three days and last anywhere from under an hour to about a day and a half. The temperature decides what falls:

- **At 32°F (0°C) or below**, snowflakes drift down, swaying and tumbling in the wind. Look closely and each flake is a small six-pointed fractal, a [Koch snowflake](https://en.wikipedia.org/wiki/Koch_snowflake). A fractal is a shape built by repeating the same pattern at smaller and smaller sizes. The Koch snowflake starts as a triangle, and each edge gets a smaller triangle bumped out of its middle, over and over.
- **Above 32°F (0°C)**, rain falls in fast streaks, slanted by the wind.

The weather is worked out from the date and time alone, so resting to a date always brings that date's weather. Winters are cold enough that most storms bring snow from late November through mid-March. To see rain, rest at the campfire until **April 8, 2027 at 8:00 PM**, during a long rainy spell. The exact rules are in [Weather math](math.md#weather) and [Snowflakes and raindrops](math.md#snowflakes-and-raindrops).

<img src="media/rain.png" alt="Rain falling over the campsite" width="600" align="left">
<br clear="left">

### Snow

After a few days of freezing weather, snow covers the ground, the trees, and the campsite, settling on anything that faces up. The campfire stays clear (its heat would melt it), and so do the flapping towels.

How much snow **covers the ground** depends on the **average temperature over the last three days**, not the temperature right now: fully covered at 28°F (−2°C) or colder, bare at 36°F (2°C) or warmer. So snow can last a few warm days, even while it rains. See [Design Decisions](#snow-driven-by-a-3-day-average) for why, and [Snow math](math.md#snow) for the details.

<img src="media/snow.png" alt="Snow falling over the campsite" width="600" align="left">
<br clear="left">

## Launching the Simulation

If you have [Node.js](https://nodejs.org/) installed, use `npm` commands as follows:

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start a local server:
   ```bash
   npm start
   ```
3. Open the printed local address (e.g. `http://localhost:3000`) in your browser.

## Background

_Season and Lunar Simulation_ is the final project for CSC 3210 Computer Graphics, made by Peter Hajj, Jackson Higgins, and Laura Salamanca. It runs in a web browser and is built with [three.js](https://threejs.org/), a free JavaScript graphics library.

### Building Blocks

This project was built off of a previous project of ours, [_Forest Walking Simulator_](https://github.com/phajj/Hajj-Higgins-Salamanca-CSC3210-Project5) (Project 5): a first-person walking simulator through a procedurally generated forest, where the Perlin noise terrain ([see below](#terrain-generation-and-perlin-noise)) and L-system trees and plants ([see below](#tree-generation-with-l-systems)) are different on every load. A sun and moon circle the world for a day/night cycle with real-time shadows, and you can dig into the terrain as you explore.

For this project we kept the terrain, forest, initial sun and initial moon, and first-person controls, and removed terrain digging and terrain/tree highlighting. 

Initial Project 5:

<img src="media/project5.png" alt="Project 5" width="600" align="left">
<br clear="left">

#### Terrain Generation and Perlin Noise

The hills and valleys are made with [Perlin noise](https://en.wikipedia.org/wiki/Perlin_noise), a kind of "smooth randomness" that changes gradually from one spot to the next, so it makes rolling hills instead of jagged spikes ([`src/terrain.js`](../src/terrain.js), [`src/noise.js`](../src/noise.js)). Several layers are stacked, from big hills down to small bumps, and the campsite is flattened onto level ground.

The same noise is also reused over time instead of across the map to make the [temperature](math.md#temperature) and [weather](math.md#weather).

#### Tree Generation with L-Systems

The trees and plants are grown with [L-systems](https://en.wikipedia.org/wiki/L-system) ([`src/generators/`](../src/generators/), [`src/forest.js`](../src/forest.js)). An L-system starts with a few letters and repeatedly replaces them using simple rules, like "replace each bud with a branch that splits into three new buds." After a few rounds, the letters are read as drawing instructions (go forward, turn, start a branch, add leaves) to build the plant in 3D.

The forest has two kinds of leafy trees, pine trees, and small fern-like plants. Some follow fixed rules and some use random choices, so many trees are one of a kind. The leafy trees change color with the seasons (specifically in this project not Project 5) and are bare in winter, while the pines stay green all year.

### What We Added

On top of those building blocks, we added everything to do with the passage of time:

- **Calendar and clock:** a fast in-game clock (1 real second is 10 in-game minutes) on a real calendar, starting at your computer's date and time ([Calendar math](math.md#calendar)).
- **Sun:** follows the real sun's path over Boston, so summer days are longer than winter days ([Sun math](math.md#sun)).
- **Moon:** its phase matches the real moon on any date ([Moon math](math.md#moon)).
- **Temperature:** changes with the season and time of day, with random warm and cold spells ([Temperature math](math.md#temperature)).
- **Weather and snow:** storms of falling rain or fractal snowflakes depending on the temperature, and snow that builds up on the ground, trees, and campsite after cold days and melts when it warms ([Weather math](math.md#weather), [Snow math](math.md#snow)).
- **Campsite:** a campfire, benches, stumps, tents, lanterns, a radio, marshmallow roasting, and a clothesline with towels that sway in the wind.

The exact formulas, with sources, are in [Project Math](math.md). The models and textures used in the campsite are credited in [Asset Credits and Licensing](credits.md).

## Design Decisions

### Time Scale (1 Second = 10 Minutes)

At 10 in-game minutes per second, a full day passes in under 2.5 minutes, so you can watch a sunrise, sunset, and moonrise in one sitting. It is still slow enough to look around and use the campsite before night falls.


### Resting at the Campfire to Skip Time

At normal speed a full year takes about 14.6 real hours, so watching the seasons change would take far too long. Resting at the campfire lets you jump straight to any date and time, forward or backward, and fits the campsite setting better than a menu slider.

### Procedural Temperature

The temperature is calculated from the date and time instead of being looked up from real weather data, so it needs no internet connection and resting to a date always gives the same temperature. Perlin noise adds warm spells and cold snaps that change gradually from day to day instead of jumping around.

### Snow Driven by a 3-Day Average

Real snow builds up over a cold stretch and doesn't melt the moment one afternoon gets warm. If snow cover followed the temperature right now, the ground would flash white and green every day as the temperature swings between day and night. Instead, snow cover follows the average of 12 temperatures taken 6 hours apart over the last 3 days. Because 6 hours divides evenly into a day, the samples always land at the same four times of day, so the warm afternoons and cold nights cancel out and only the real trend is left.

### Moon Does Not Follow the Real-World Path

The moon's phase matches the real moon, but its position in the sky is simplified. It follows the same path as the sun, trailing behind it by an amount set by the phase (a full moon rises as the sun sets). Real moonrise times and the moon's tilted orbit would take much more complicated math for a difference most players wouldn't notice.

### Features Cut from the Original Plan

The original plan included a pond near the campsite with shallow-water ripples, an ice material, and freezing and thawing with the temperature, as well as volumetric smoke from the campfire. These were cut to leave time to finish and polish the time, weather, and campsite features.

## Technical Challenges

- **Sun and moon math:** I struggled to implement the sun's position and the moon's phases on my own. I used Claude Code to plan out the math from the [Position of the Sun](https://en.wikipedia.org/wiki/Position_of_the_Sun) and [Lunar month](https://en.wikipedia.org/wiki/Lunar_month) Wikipedia pages, breaking each formula into steps I could follow and build (see [Project Math](math.md#sun)).
- **Moon path:** the math for the moon's real path across the sky was too complicated for the scope of this project. After a lot of consideration, I decided not to include it, and the moon follows the sun's path instead (see [Moon Does Not Follow the Real-World Path](#moon-does-not-follow-the-real-world-path)).
- **Tent texture stretching:** the default UV mapping of the triangular tents stretched and distorted the fabric texture. Setting the texture to `THREE.RepeatWrapping` with a (2, 2) repeat tiles it evenly across the tent instead ([`src/campsite.js`](../src/campsite.js)).