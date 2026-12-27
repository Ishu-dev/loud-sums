![Loud Sums playing: formulas in blue ink on squared paper, a red line moving through each graph](media/loud-sums.gif)

# Loud Sums

Techno with no samples. The rhythm, the tune, the sound and the arrangement are maths formulas, and you can change any of them while it plays.

**[Open Loud Sums](https://ishu-dev.github.io/loud-sums/)** (nothing to install, sound on)

![Three voices with their formulas, step patterns and graphs](media/voices.png)

## The maths doing the work

| Part | Formula | Why it works |
|---|---|---|
| Kick | `sin(2π(47t + 5(1 - e^(-34t))))` | A sine wave whose pitch falls very fast |
| Rhythm | `7i mod 16 < 7` | Spreads 7 hits as evenly as possible over 16 steps |
| Bells | `fib(i mod 16) mod 7` | Fibonacci numbers mod 7 repeat after exactly 16 steps, one bar of sixteenth notes |
| Acid | `sum(k, 1, 18, sin(2πkft)/(k(1 + (k/c)^4)))` | Adds up harmonics and fades the high ones, which does the job of a filter |
| Arrangement | Gray code | Counting this way changes one digit at a time, so one voice joins or leaves every two bars |

There are three pieces (Fibonacci, Primes, Chaos) and twelve sound effects, such as a laser, a coin, an explosion and a Geiger counter. Effects save as WAV files for games and videos. A piece saves as 32 bars of WAV, or as a link that holds your changes.

## How it works

[`docs/engine.js`](docs/engine.js) has a small parser for the formulas and a player that works out every sample, 48,000 a second on most computers, in an AudioWorklet. The same file runs in the page, on the audio thread and in Node. Formulas are parsed against a fixed list of names before they run, so a shared link cannot carry code. There is no build step and there are no libraries.

Two things are outside the formulas: a 2.5 ms blend when a note restarts, which stops clicks, and a `tanh` on the final mix, which stops clipping.

```sh
python3 -m http.server -d docs 8000                    # run it locally
node tools/render.mjs /tmp                             # render everything to WAV and print levels
PW=path/to/playwright-core node tools/check.mjs /tmp   # drive the real page in Chrome
```

## Limits

- Checked in Chrome on a Mac. Not yet tried in Safari, Firefox or on a real phone.
- One formula can use at most 400 function calls per sample.

The idea of hearing a formula as techno came from a [reel by thel.ab67](https://www.instagram.com/reel/DebxdxQCO6O/) about a reactor meltdown. The code, pieces and formulas here are my own.

MIT licence. The Kalam and STIX Two Math fonts are under the [SIL Open Font License](https://openfontlicense.org).
