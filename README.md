# Hajj-Higgins-Salamanca-CSC3210-FinalProject
Computer Graphics Final Project: ***Seasonal Cabin in the Woods***

## Group Members:
- Peter Hajj (PM, TODO add other contributions)
- Jackson Higgins (TODO add contributions)
- Laura Salamanca (TODO add contributions)

## Overview
*Seasonal Cabin in the Woods* is an interactive 3D environment centered on a log cabin in a forest setting. The experience opens in a winter Christmas theme. The landscape is procedurally generated terrain covered in snow and populated with randomly placed trees. Snowflakes built from fractal geometry fall throughout the scene, and a nearby pond, modeled with a `shallow fluid simulation`, lies frozen over for the season.

Inside the cabin, a fireplace provides warmth cozy vibes, with smoke rendered through a `volumetric fluid simulation`. The interior features seasonal objects such as a Christmas tree and gifts that users can wrap and unwrap. User interactions include placing themed decorations, shoveling snow, making and throwing snowballs, and crossing the frozen pond, which has a noticeably slipperier surface than other surfaces.

The project's defining feature is a dynamic season system. Users can watch the seasons change gradually over time or select a season directly. The scene itself stays the same, while the weather, foliage, lighting, state of the pond (frozen or liquid), and cabin decor change to match the selected season.

To complete the seasonal vibes, each season is accompanied by its matching concerto from Antonio Vivaldi's *The Four Seasons*. 

## How to Play
TODO create and hyperlink user manual doc

## Running the Project

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start a local server:
   ```bash
   npm start
   ```
3. Open the printed local address (e.g. `http://localhost:3000`) in your browser.

## LLM Prompts
Please see [prompts.md](docs/prompts.md) for a list of all LLM prompts used during the development process of this project.