# Project Math

This document explains the math used throughout the project, grouped by feature. All angles are in degrees unless noted; the code converts to radians right before calling `Math.cos` / `Math.sin`.

*This document was written with the assistance of Claude Code. Claude Code updates it with every change that involves math, to keep it up to date with the code.*

## Contents

- [Calendar](#calendar)
  - [Day of the year (N)](#day-of-the-year-n)
- [Sun](#sun)
  - [Latitude (φ)](#latitude-φ)
  - [Sun's declination (δ)](#suns-declination-δ)
  - [Hour angle (H)](#hour-angle-h)
  - [Sun's altitude (alt)](#suns-altitude-alt)
- [Temperature](#temperature)
  - [Yearly curve](#yearly-curve)
  - [Daily curve](#daily-curve)
  - [Noise](#noise)
  - [Total temperature](#total-temperature)

## Calendar

Shared settings in [`src/config.js`](../src/config.js):

| Setting | Value | Meaning |
| --- | --- | --- |
| `DAYS_PER_YEAR` | 365 | Length of every year. The project has **no leap years**. |

### Day of the year (N)

The game clock ([`src/calendar.js`](../src/calendar.js)) keeps time in UTC. `getDayOfYear(date)` turns a moment into the day of the year, **counting January 1st as day 1**. The sun and the temperature both use it, so they always agree on the date.

Every year is 365 days, with month lengths

| Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 31 | 28 | 31 | 30 | 31 | 30 | 31 | 31 | 30 | 31 | 30 | 31 |

$$N = \sum_{i=1}^{m-1} \text{days}_i + d + \frac{t_{\text{day}}}{86\,400\,000 \text{ ms}}$$

- $m$ is the month (1 = January)
- $\text{days}_i$ is the length of month $i$ from the table above, so the sum is the days in all earlier months
- $d$ is the day of the month
- $t_{\text{day}}$ is the milliseconds since midnight, and $86\,400\,000$ ms $= 24 \times 60 \times 60 \times 1000$ is one day, so the last term is the fraction of the current day that has passed

For example, March 20th at midnight is $31 + 28 + 20 = 79$, and at noon it is $79.5$.

The fraction of the day is kept on purpose: without it, $N$ would jump by a whole day at midnight and so would anything built on it. With it, $N$ climbs smoothly from $1$ (midnight January 1st) to just under $366$ (the last moment of December 31st), then starts again at $1$.

The game clock skips February 29th entirely, so there are never leap years: in a leap year, February 28th at 11:59 PM is followed by March 1st at 12:00 AM.

## Sun

The math behind where the sun is in the sky.

### Latitude (φ)

The world sits at a fixed spot on Earth: **Boston, MA**.

$$\varphi = 42.36^\circ \text{ N}$$

Stored in [`src/config.js`](../src/config.js) as `LATITUDE_DEGREES`. North of the equator is positive, south is negative.

Latitude controls how high the sun can climb. The farther from the equator, the lower the sun stays and the more the length of the day changes between summer and winter.

### Sun's declination (δ)

The **declination** is the sun's angle above (+) or below (−) the equator. Earth's axis is tilted about 23.44° and keeps pointing the same way while Earth orbits the sun, so over a year the sun appears to drift between 23.44° north and 23.44° south of the equator. This is what causes the seasons.

$$\delta = -23.44^\circ \times \cos\!\left(\frac{360^\circ}{365} \times (N + 10)\right)$$

Implemented as `sunDeclination(dayOfYear)` in [`src/sun.js`](../src/sun.js).

#### Where each piece comes from

| Piece | Meaning |
| --- | --- |
| $23.44^\circ$ | Earth's axial tilt, the largest the declination can ever get. It sets the amplitude of the wave. |
| $\frac{360^\circ}{365}$ | Turns days into an angle so the cosine completes exactly one full cycle per year (about 0.986° per day). |
| $N + 10$ | Shifts the wave so its lowest point is on day $355$ (December 21st, the December solstice), since $355 + 10 = 365$ is one full cycle. |
| $\cos(\dots)$ | Gives a smooth, repeating rise and fall. $\cos(360^\circ) = 1$, so the wave peaks on the solstice. |
| leading $-$ | Flips the wave so that peak becomes the *lowest* point ($-23.44^\circ$): the sun is furthest south in December. |

#### Check against known dates

| Date | N | δ (formula) | Real-world event |
| --- | --- | --- | --- |
| Jan 1 | 1 | −23.02° | |
| Mar 20 | 79 | −0.91° | March equinox (real δ = 0°) |
| Jun 21 | 172 | +23.44° | June solstice (real δ = +23.44°) |
| Sep 22 | 265 | −0.50° | September equinox (real δ = 0°) |
| Dec 21 | 355 | −23.44° | December solstice (real δ = −23.44°) |

The formula is a simplification: it treats Earth's orbit as a perfect circle, so it can be off by about a degree near the equinoxes. That error is too small to see in the game, so the simple formula is good enough.

### Hour angle (H)

The **hour angle** is how far the sky has turned since solar noon. Earth spins $360^\circ$ in 24 hours, so the sun moves $15^\circ$ across the sky every hour.

$$H = 15^\circ \times (h - 12)$$

Implemented as `hourAngle(hourOfDay)` in [`src/sun.js`](../src/sun.js).

- $h$ is the hour of the day, including the fraction of the hour (2:30 PM is $14.5$)
- $h - 12$ makes noon the zero point: $H$ is negative in the morning, $0^\circ$ at noon and positive in the afternoon

| Time | H |
| --- | --- |
| Midnight | $-180^\circ$ |
| 6 AM | $-90^\circ$ |
| Noon | $0^\circ$ |
| 6 PM | $+90^\circ$ |

The game uses **solar time**: noon is always the moment the sun is highest. The in-game clock's UTC hour is treated as solar time, and time zones and daylight saving time are ignored.

### Sun's altitude (alt)

The **altitude** is the sun's height above (+) or below (−) the horizon: $0^\circ$ is on the horizon and $90^\circ$ is straight overhead. It combines where we are (latitude φ), the season (declination δ) and the time of day (hour angle H):

$$\sin(\text{alt}) = \sin\varphi \sin\delta + \cos\varphi \cos\delta \cos H$$

$$\text{alt} = \arcsin\!\left(\sin\varphi \sin\delta + \cos\varphi \cos\delta \cos H\right)$$

Implemented as `sunAltitude(declinationDegrees, hourAngleDegrees, latitudeDegrees)` in [`src/sun.js`](../src/sun.js). The latitude defaults to Boston's. The right-hand side is clamped to $[-1, 1]$ before $\arcsin$, so rounding error can never make it fail.

#### Where each piece comes from

| Piece | Meaning |
| --- | --- |
| $\sin\varphi \sin\delta$ | The part that doesn't change during the day. It is positive when the sun is on our side of the equator (summer), lifting the whole day's path, and negative in winter, lowering it. |
| $\cos\varphi \cos\delta$ | How big the daily up-and-down swing is. |
| $\cos H$ | The daily swing itself: $1$ at noon (highest), $-1$ at midnight (lowest). |

#### Noon altitude

At noon $H = 0^\circ$ and $\cos H = 1$, so the formula simplifies, using $\cos(a - b) = \cos a \cos b + \sin a \sin b$:

$$\sin(\text{alt}_{\text{noon}}) = \cos(\varphi - \delta) \quad\Rightarrow\quad \text{alt}_{\text{noon}} = 90^\circ - \varphi + \delta$$

#### Check at Boston (φ = 42.36°)

| Date | δ | Noon altitude | Target |
| --- | --- | --- | --- |
| Jun 21 | +23.44° | 71.08° | about 71° |
| Dec 21 | −23.44° | 24.20° | about 24° |
| Mar 20 | −0.91° | 46.73° | |
| Sep 22 | −0.50° | 47.14° | |

A higher noon sun means shorter shadows, so shadows are short in summer and long in winter.

## Temperature

The world temperature in °F, from [`src/temperature.js`](../src/temperature.js). It adds three parts together: a slow yearly curve for the seasons, a small daily curve for day and night, and noise for warm spells and cold snaps.

All the curves below use radians: $2\pi$ is one full cycle.

### Yearly curve

$$T_{\text{year}} = 50 - 42 \times \cos\!\left(2\pi \times \frac{N - 20}{365}\right)$$

| Piece | Meaning |
| --- | --- |
| $50$ | The average temperature over the year (°F), the middle of the wave. |
| $42$ | How far the seasons swing above and below the average, so $T_{\text{year}}$ runs from $8$°F to $92$°F. |
| $N - 20$ | Shifts the wave so the coldest day is day $20$, January 20th. |
| $\frac{\dots}{365}$ | Fraction of the year, so one full cycle per year. |
| leading $-$ | $\cos$ is $1$ at the start of the cycle, so subtracting it makes that point the *coldest* instead of the warmest. |

| Date | N | $T_{\text{year}}$ |
| --- | --- | --- |
| Jan 20 (coldest) | 20 | 8.0°F |
| Apr 21 | 111 | 49.8°F |
| Jul 21 (warmest, half a year later) | 202 | 92.0°F |
| Oct 20 | 293 | 50.5°F |

Because $N$ includes the fraction of the day, this curve changes smoothly instead of stepping at midnight.

### Daily curve

$$T_{\text{day}} = 4 \times \cos\!\left(2\pi \times \frac{h - 15}{24}\right)$$

- $h$ is the hour of the day (UTC), including the fraction of the current hour, from $0$ up to $24$
- $h - 15$ puts the peak at 3 PM, the warmest part of the day; the coldest is 12 hours later, at 3 AM
- $4$ means days are up to 4°F warmer and nights up to 4°F colder than the yearly curve

### Noise

$$T_{\text{noise}} = 4 \times \text{clamp}\!\left(2 \times \text{perlin}\!\left(\frac{H}{72},\ 0\right),\ -1,\ 1\right)$$

- $H$ is the total hours since January 1st, 1970 (the start of JavaScript time), so the noise never repeats from year to year
- $\frac{H}{72}$ means the noise moves through one Perlin grid cell every 72 hours (3 days): warm spells and cold snaps last a few days
- Sampling the 2D Perlin noise along the row $y = 0$ turns it into 1D noise. On a whole-number row it only returns values in $[-0.5, 0.5]$
- $\times 2$ stretches that to $[-1, 1]$, and the clamp makes sure it never goes past that
- $4$ means the weather can shift the temperature by up to 4°F either way

The noise comes from `worldNoise` in [`src/noise.js`](../src/noise.js), the same seeded noise as the terrain, so the same `WORLD_SEED` always gives the same weather on the same date.

### Total temperature

$$T = \text{clamp}\!\left(T_{\text{year}} + T_{\text{day}} + T_{\text{noise}},\ 0,\ 99\right)$$

The three parts together could reach about $0$°F to $100$°F. The clamp keeps the coldest nights at $0$°F or above and the hottest days in the 90s.
