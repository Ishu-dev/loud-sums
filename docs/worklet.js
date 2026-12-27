import { Engine } from './engine.js';
registerProcessor('sums', class extends AudioWorkletProcessor {
  constructor() { super(); this.e = new Engine(sampleRate); this.last = -1;
    this.port.onmessage = ({ data: d }) => { if (d.set) this.e.set(d.set); if (d.play === true) { this.e.start(); this.last = -1; } if (d.play === false) this.e.stop(); if (d.shoot) this.e.shoot(d.shoot, d.d); }; }
  process(_, [o]) { this.e.render(o[0], o[1] || new Float32Array(o[0].length));
    if (this.e.playing && this.e.i !== this.last) { this.last = this.e.i; this.port.postMessage({ i: this.last, on: this.e.v.map((v, j) => this.e.plays(j)), at: currentTime }); }
    return true; }
});
