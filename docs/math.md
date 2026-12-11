# Project Math

The math used in the project. Angles are in degrees.

*This document was written with the assistance of Claude Code. Claude Code updates it with every change that involves math, to keep it up to date with the code.*

- [Calendar](#calendar)
- [Sun](#sun)
- [Temperature](#temperature)
- [Weather](#weather)
- [Snow](#snow)

## Calendar

**Day of the year (N)**: [`src/calendar.js`](../src/calendar.js)

```
N = days in earlier months + day of the month + fraction of today
```

- January 1st is day 1. Noon on March 20th is 31 + 28 + 20 + 0.5 = 79.5.
- Every year is 365 days. There are no leap years.

## Sun

All in [`src/sun.js`](../src/sun.js).

**1. Latitude (φ)**: where we are on Earth. Boston is 42.36. Set in [`src/config.js`](../src/config.js).

**2. Declination (δ)**: the season. +23.44 in June, −23.44 in December.

```
δ = -23.44 × cos(360/365 × (N + 10))
```

**3. Hour angle (H)**: the time of day. The sun moves 15° per hour.

```
H = 15 × (hour - 12)
```

**4. Altitude**: how high the sun is. 0 is the horizon, 90 is straight up, below 0 is night.

```
sin(altitude) = sin φ × sin δ + cos φ × cos δ × cos H
```

**5. Sunrise and sunset**: when the altitude is 0.

```
cos H₀  = -tan φ × tan δ
sunrise = 12 - H₀ / 15
sunset  = 12 + H₀ / 15
```

| At Boston | Noon altitude | Daylight |
| --- | --- | --- |
| June 21 | 71° | 15.1 hours |
| March 20 / September 22 | 47° | 12 hours |
| December 21 | 24° | 8.9 hours |

**6. Position**: where to draw the sun.

```
east  = -cos δ × sin H
north =  cos φ × sin δ - sin φ × cos δ × cos H
up    =  sin(altitude)

sun position = player position + 150 × (east, up, -north)
```

- The sun is always 150 units from the player.
- The moon is always on the opposite side.

**7. Light**: depends on the altitude.

- Color: orange at the horizon, white by 20° up.
- Brightness: 0 at the horizon, full (2) by 40° up.
- Shadows: from the sun in the day, from the moon at night.

## Temperature

All in [`src/temperature.js`](../src/temperature.js). In °F.

```
temperature = seasons + day and night + warm and cold spells   (kept between 0 and 99)
```

**Seasons**: 8°F on January 20th, 92°F on July 21st.

```
seasons = 50 - 42 × cos(360 × (N - 20) / 365)
```

**Day and night**: 4°F warmer at 3 PM, 4°F colder at 3 AM.

```
day and night = 4 × cos(360 × (hour - 15) / 24)
```

**Warm and cold spells**: random warm spells and cold snaps, up to 4°F, lasting a few days. Made with Perlin noise from [`src/noise.js`](../src/noise.js).

```
warm and cold spells = 4 × noise(hours / 72)
```

## Weather

All in [`src/weather.js`](../src/weather.js). Calculated from the time alone, so nothing is saved.

**Precipitation**: a storm about every 3 days, lasting under an hour to about 35 hours. Uses the same Perlin noise as the temperature, on a different row so storms don't follow the temperature. Three layers of noise (fractal Brownian motion) give every storm a different length, and the 40 hour period keeps storms from starting at the same time each day.

```
storm noise = 2 × fbm(hours / 40, 3 layers)   (stretched to between -1 and 1)
precipitating when storm noise > 0.25
```

**Snow or rain**: depends on the temperature when it's precipitating.

```
snow when temperature ≤ 32°F
rain when temperature > 32°F
```

**3-day average**: the temperature over the past 72 hours, sampled every 6 hours. The 12 samples are spread evenly over 3 days, so the day and night swing cancels out.

```
3-day average = (temperature now + 6 hours ago + 12 hours ago + ... + 66 hours ago) / 12
```

**Snow cover**: how much snow is on the ground, from 0 (none) to 1 (full). Full at or below 28°F, none at or above 36°F, a straight line in between.

```
snow cover = (36 - 3-day average) / (36 - 28)   (kept between 0 and 1)
```

| 3-day average | Snow cover |
| --- | --- |
| 28°F or colder | 1 |
| 32°F | 0.5 |
| 36°F or warmer | 0 |

**Ice amount**: how frozen the pond is, from 0 (liquid water) to 1 (frozen solid). The same blend as the snow cover: frozen solid at or below 28°F, liquid at or above 36°F.

```
ice amount = (36 - 3-day average) / (36 - 28)   (kept between 0 and 1)
```

## Snow

All in [`src/snow.js`](../src/snow.js). Whitens each pixel that faces the sky, by the [snow cover](#weather).

**1. Facing up**: the height (y) of the surface's normal. 1 faces straight up, 0 faces sideways, below 0 faces down.

```
up = y of the world space normal
```

**2. Snow on the surface**: none at or below `start`, the most at or above `full`, a smooth S-curve in between.

```
t = (up - start) / (full - start)   (kept between 0 and 1)
surface amount = t² × (3 - 2t)
```

| Surface | start | full |
| --- | --- | --- |
| Ground and objects | 0.4 | 0.8 |
| Trees | 0.1 | 0.5 |

Trees start lower because their branches are thin and steep. The top of a branch 30° from vertical only has an `up` of 0.5.

**3. Color**: the surface's own color blended toward white, before lighting (snow color is a slightly blue white).

```
amount = surface amount × snow cover
color  = own color × (1 - amount) + snow color × amount
```

**4. Light**: the low winter sun is dim and yellow, which would turn the snow tan. After lighting, the snow keeps 10% of the light's tint and is made 2.6 times brighter. Shadows and nights still darken it.

```
gray       = brightness of the lit color × snow color
snow light = 2.6 × (0.1 × lit color + 0.9 × gray)
final      = lit color × (1 - amount) + snow light × amount
```
