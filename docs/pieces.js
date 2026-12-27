// Voices are listed from the one that changes least to the one that changes most in the Gray code arrangement.
const v = (name, y, when, note, vol, why) => ({ name, y, when, note, vol, why, on: true });
export const PIECES = [
  { name: 'Fibonacci', bpm: 134, auto: true, voices: [
    v('Kick', 'tanh(2.6 sin(2π(47t + 5(1 - e^(-34t)))) e^(-6.5t))', 'i mod 4 = 0', '0', .85, 'A sine wave whose pitch falls very fast.'),
    v('Hats', '(rand(48000t) - rand(48000t - 1)) e^(-(75 - 57(i mod 4 = 2))t)', 'i ≥ 0', '0', .2, 'Random numbers fading out. The off-beat one fades slower.'),
    v('Bass', 'tanh(2 sin(2πft) + .7 sin(4πft)) e^(-5t)', 'i mod 4 > 0', 'minor(floor((B mod 8)/6)) - 5', .42, 'Plays every step the kick leaves free.'),
    v('Acid', 'sum(k, 1, 18, sin(2πkft)/(k(1 + (k/(1.6 + 13e^(-13t)))^4))) e^(-4t)', '7i mod 16 < 7', '12 + 12(i mod 5 = 0) + minor(bits(i mod 16))', .5, 'Seven hits spread evenly over sixteen steps. The pitch counts the ones in i written in binary.'),
    v('Clap', 'noise(5200t) (sum(m, 0, 2, e^(-260abs(t - .011m))) + .5e^(-17t))', 'i mod 8 = 4', '0', .6, 'Three bursts of noise 11 ms apart.'),
    v('Bells', 'sin(2πft + s/3 + 2.2e^(-7t) sin(7πft)) e^(-6t)', 'i mod 2 = 0', '36 + minor(fib(i mod 16) mod 7)', .2, 'Fibonacci numbers mod 7 repeat after exactly 16 steps, which is one bar.'),
    v('Drone', 'sum(k, 1, 6, sin(2πkft(1 + .0025s k))/k) (1 - e^(-5u)) (1 - e^(-2t))', 'i mod 64 = 0', '12 + minor(2(floor(B/4) mod 3))', .15, 'Left and right are slightly out of tune, so they beat.'),
  ] },
  { name: 'Primes', bpm: 126, auto: true, voices: [
    v('Kick', 'tanh(2.2 sin(2π(50t + 4(1 - e^(-40t)))) e^(-7t))', 'i mod 4 = 0', '0', .85, 'Steps divisible by 4.'),
    v('Shaker', 'noise(17000t) sin(31000t) e^(-(60 + 30(i mod 2))t)', 'i ≥ 0', '0', .3, 'Noise moved up by multiplying it with a high sine.'),
    v('Bass', 'sin(2πft + 1.6e^(-9t) sin(2πft)) e^(-3.4t)', '5i mod 16 < 5', 'minor(3(floor(B/2) mod 3)) - 5', .6, 'Five hits spread evenly over sixteen steps.'),
    v('Primes', 'sin(2πft + 3e^(-16t) sin(4πft)) e^(-9t)', 'prime(i mod 64)', '24 + minor((i mod 64) mod 11)', .34, 'Only sounds when i is a prime number. Four bars, 18 primes.'),
    v('Rim', 'sin(2π 1700t + 4sin(2π 640t)) e^(-85t)', '3i mod 16 < 3', '0', .4, 'Three hits spread evenly over sixteen steps.'),
    v('Echo', 'sum(m, 0, 3, (t > .18m) .6^m sin(2πf(t - .18m) + s m) e^(-11max(0, t - .18m)))', 'i mod 16 = 3', '36 + minor(B mod 7)', .3, 'One note, added to three later and quieter copies of itself.'),
    v('Pad', 'sum(k, 1, 5, sin(2πkft + s sin(k + t))/k^1.5) (1 - e^(-3u)) (1 - e^(-1.5t))', 'i mod 32 = 0', '12 + minor(3(floor(B/2) mod 3))', .17, 'Five sine waves with slowly moving phase.'),
  ] },
  { name: 'Chaos', bpm: 142, auto: true, voices: [
    v('Kick', 'tanh(3 sin(2π(44t + 6(1 - e^(-30t)))) e^(-5t))', '3i mod 16 < 3', '0', .8, 'Three hits spread evenly over sixteen steps.'),
    v('Hats', '(rand(48000t) - rand(48000t - 1)) e^(-(40 + 80abs(sin(i)))t)', 'chaos(3.8, i mod 32) > .3', '0', .2, 'Plays when the chaotic number is above 0.3.'),
    v('Wobble', 'tanh(2sum(k, 1, 12, sin(2πkft)/(k(1 + (k/(3.5 + 3sin(9t)))^4))))e^(-1.4t)', 'i mod 16 = 0', 'minor(B mod 3) - 7', .5, 'The number of harmonics rises and falls about 1.4 times a second.'),
    v('Snare', '(noise(9000t) + .8sin(2π 185t)) e^(-15t)', 'i mod 16 = 8', '0', .6, 'Noise and one low sine.'),
    v('Chaos', '(sin(2πft) + sin(6πft)/3 + sin(10πft)/5) e^(-10t)', 'i ≥ 0', '24 + minor(floor(14chaos(3.9, i mod 32)))', .24, 'x becomes 3.9x(1 - x). Tiny rule, unpredictable tune.'),
    v('Order', 'sin(2πft + s/2 + 2e^(-5t) sin(2πft)) e^(-4t)', '5i mod 16 < 5', '36 + minor(floor(14chaos(3.5, 40 + i mod 32)))', .24, 'The same rule with 3.5 instead of 3.9 settles into four notes.'),
    v('Clicks', 'rand(9000t) e^(-190t)', 'rand(i) > .1', '0', .28, 'A coin toss on every step.'),
  ] },
];
const e = (name, y, d, why) => ({ name, y, d, why });
export const EFFECTS = [
  e('Laser', 'sin(2π 90(1 - e^(-14t)))e^(-7t) + .3sin(2π 180(1 - e^(-14t)))e^(-9t)', .6, 'Pitch falls from 1,260 Hz.'),
  e('Coin', '.6sign(sin(2π 988(1 + .335(t > .08))t)) e^(-6max(0, t - .08))', .6, 'A square wave that jumps up a fourth.'),
  e('Jump', '.6sign(sin(2π(210t + 700t^2))) e^(-9t)', .35, 'Frequency rises in a straight line.'),
  e('Explosion', 'tanh(3noise(2600(1 - e^(-1.8t))/1.8)) e^(-2.6t) + sin(2π(38t + 3(1 - e^(-12t))))e^(-4t)', 1.8, 'Noise that slows down as it fades.'),
  e('Jet engine', '.6noise(1900t)(.7 + .3noise(9t)) + .12sum(k, 1, 6, sin(2π 118k t)/k)', 3, 'Rumbling noise over a turbine hum.'),
  e('Lock-on', '.5sign(sin(2π 1150t)) ((t mod .16) < .07)', 1.12, 'A square wave, switched by t mod 0.16.'),
  e('Missile', '(.7noise(7000t) + .3sin(2π(300t + 420t^2))) (1 - e^(-20t)) e^(-1.8t)', 2, 'Noise and a rising tone.'),
  e('Power down', '.7tanh(3sin(2π 240(1 - e^(-1.6t))/1.6)) e^(-.9t)', 2.2, 'Pitch decays like a half-life.'),
  e('Geiger', 'sum(m, 0, 2, rand(12000t)(rand(floor(95t) + 1000m) > .72)) e^(-190(t mod (1/95)))', 2, 'Three random draws, 95 times a second, decide when it clicks.'),
  e('Wind', '.9noise(1300t)(.45 + .4noise(1.7t)) sin(2π(420t + 60noise(1.1t)))', 4, 'Slow noise shaping fast noise.'),
  e('Bell', 'sum(k, 1, 6, sin(2π 420t k^1.47 + s/k)/k e^(-1.1k t))', 3.2, 'Overtones that do not divide evenly.'),
  e('Drop', 'sin(2π(520t + 2600t^2)) e^(-26t)', .25, 'A rising chirp, very short.'),
];
