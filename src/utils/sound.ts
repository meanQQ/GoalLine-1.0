class SoundEffects {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambienceNodes: {
    source: AudioBufferSourceNode;
    filterLfo: OscillatorNode;
    ampLfo: OscillatorNode;
    masterGain: GainNode;
  } | null = null;
  private ambienceWanted = false;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (!value) {
      this.stopAmbienceOnly();
    } else if (this.ambienceWanted) {
      this.startStadiumAmbience();
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, warm = false): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (warm) {
        // Gentle brownian noise for warm, low-frequency wind texture
        lastOut = (lastOut + 0.024 * white) / 1.024;
        data[i] = lastOut * 2.8;
      } else {
        data[i] = white;
      }
    }

    // Crossfade loop seam so continuous wind buffer loops seamlessly without clicks
    if (warm && length > 4096) {
      const fadeSamples = Math.min(2048, Math.floor(length * 0.08));
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const startVal = data[i];
        const endVal = data[length - fadeSamples + i];
        data[i] = startVal * t + endVal * (1 - t);
      }
    }

    return buffer;
  }

  startStadiumAmbience() {
    this.ambienceWanted = true;
    const ctx = this.getContext();
    if (!ctx || this.ambienceNodes) return;

    const now = ctx.currentTime;
    const windBuffer = this.createNoiseBuffer(ctx, 6, true);
    const source = ctx.createBufferSource();
    source.buffer = windBuffer;
    source.loop = true;

    // Warm band-pass sweep for smooth undulating stadium evening breeze
    const windBandpass = ctx.createBiquadFilter();
    windBandpass.type = 'bandpass';
    windBandpass.frequency.setValueAtTime(175, now);
    windBandpass.Q.setValueAtTime(0.85, now);

    // Gentle low-pass shelf to strip any upper hiss and keep the breeze silky
    const windLowpass = ctx.createBiquadFilter();
    windLowpass.type = 'lowpass';
    windLowpass.frequency.setValueAtTime(340, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.032, now + 1.1);

    // Slow LFO 1: sweeps bandpass cutoff gently up and down like a drifting breeze
    const filterLfo = ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.setValueAtTime(0.11, now);
    const filterLfoDepth = ctx.createGain();
    filterLfoDepth.gain.setValueAtTime(68, now);
    filterLfo.connect(filterLfoDepth);
    filterLfoDepth.connect(windBandpass.frequency);

    // Slow LFO 2: subtle amplitude swell out of phase with filter sweep
    const ampLfo = ctx.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.setValueAtTime(0.075, now);
    const ampLfoDepth = ctx.createGain();
    ampLfoDepth.gain.setValueAtTime(0.011, now);
    ampLfo.connect(ampLfoDepth);
    ampLfoDepth.connect(masterGain.gain);

    source.connect(windBandpass);
    windBandpass.connect(windLowpass);
    windLowpass.connect(masterGain);
    masterGain.connect(ctx.destination);

    source.start(now);
    filterLfo.start(now);
    ampLfo.start(now);

    this.ambienceNodes = { source, filterLfo, ampLfo, masterGain };
  }

  private stopAmbienceOnly() {
    if (!this.ambienceNodes || !this.ctx) {
      this.ambienceNodes = null;
      return;
    }
    const { source, filterLfo, ampLfo, masterGain } = this.ambienceNodes;
    this.ambienceNodes = null;

    try {
      const now = this.ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      source.stop(now + 0.31);
      filterLfo.stop(now + 0.31);
      ampLfo.stop(now + 0.31);
    } catch {
      // ignore if already stopped
    }
  }

  stopStadiumAmbience() {
    this.ambienceWanted = false;
    this.stopAmbienceOnly();
  }

  playKickAndFlight(distanceMeters: number, totalDurationMs = 2400, impactDelayMs = 624) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const totalSec = Math.max(1.0, totalDurationMs / 1000);
    const impactDelaySec = Math.min(totalSec * 0.5, Math.max(0, impactDelayMs / 1000));
    const impactTime = now + impactDelaySec;
    const flightSec = Math.max(0.7, totalSec - impactDelaySec);
    const powerRatio = Math.min(1, Math.max(0.1, distanceMeters / 100));

    // Subtle pre-strike grass scuffle / approach step during wind-up
    if (impactDelaySec > 0.15) {
      const stepTime = now + impactDelaySec * 0.35;
      const stepBuf = this.createNoiseBuffer(ctx, 0.08, true);
      const stepSrc = ctx.createBufferSource();
      stepSrc.buffer = stepBuf;
      const stepFilter = ctx.createBiquadFilter();
      stepFilter.type = 'lowpass';
      stepFilter.frequency.setValueAtTime(620, stepTime);
      const stepGain = ctx.createGain();
      stepGain.gain.setValueAtTime(0.0001, stepTime);
      stepGain.gain.linearRampToValueAtTime(0.055, stepTime + 0.015);
      stepGain.gain.exponentialRampToValueAtTime(0.001, stepTime + 0.075);
      stepSrc.connect(stepFilter);
      stepFilter.connect(stepGain);
      stepGain.connect(ctx.destination);
      stepSrc.start(stepTime);
      stepSrc.stop(stepTime + 0.08);
    }

    // 1. Deeper, rounder leather-ball thump at exact boot-to-ball impact
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(126 + powerRatio * 18, impactTime);
    subOsc.frequency.exponentialRampToValueAtTime(34, impactTime + 0.16);
    subGain.gain.setValueAtTime(0.0001, impactTime);
    subGain.gain.linearRampToValueAtTime(0.28 + powerRatio * 0.06, impactTime + 0.006);
    subGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.18);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(impactTime);
    subOsc.stop(impactTime + 0.19);

    // Warm hollow leather resonance
    const bodyOsc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(215 + powerRatio * 35, impactTime);
    bodyOsc.frequency.exponentialRampToValueAtTime(66, impactTime + 0.1);
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(360, impactTime);
    bodyGain.gain.setValueAtTime(0.0001, impactTime);
    bodyGain.gain.linearRampToValueAtTime(0.15, impactTime + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.11);
    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(impactTime);
    bodyOsc.stop(impactTime + 0.12);

    // Crisp transient boot-contact snap
    const snapBuf = this.createNoiseBuffer(ctx, 0.045, false);
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = snapBuf;
    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(1750 + powerRatio * 450, impactTime);
    snapFilter.Q.setValueAtTime(1.7, impactTime);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.16 + powerRatio * 0.05, impactTime);
    snapGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.038);
    snapSrc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapSrc.start(impactTime);
    snapSrc.stop(impactTime + 0.045);

    // 2. Smooth rising air-rush + subtle distance-scaled flight shimmer
    const whooshStart = impactTime + 0.015;
    const whooshBuf = this.createNoiseBuffer(ctx, flightSec + 0.12, false);
    const whooshSrc = ctx.createBufferSource();
    whooshSrc.buffer = whooshBuf;

    const whooshFilter = ctx.createBiquadFilter();
    whooshFilter.type = 'bandpass';
    whooshFilter.Q.setValueAtTime(2.2, whooshStart);
    const peakWhooshFreq = 660 + powerRatio * 1240;
    const apexTime = whooshStart + flightSec * 0.42;
    whooshFilter.frequency.setValueAtTime(240, whooshStart);
    whooshFilter.frequency.exponentialRampToValueAtTime(peakWhooshFreq, apexTime);
    whooshFilter.frequency.exponentialRampToValueAtTime(320, whooshStart + flightSec);

    const whooshGain = ctx.createGain();
    const peakWhooshGain = 0.032 + powerRatio * 0.052;
    whooshGain.gain.setValueAtTime(0.0001, whooshStart);
    whooshGain.gain.linearRampToValueAtTime(peakWhooshGain, whooshStart + flightSec * 0.24);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, whooshStart + flightSec);

    whooshSrc.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(ctx.destination);
    whooshSrc.start(whooshStart);
    whooshSrc.stop(whooshStart + flightSec + 0.05);

    // Distance-scaled subtle harmonic shimmer rising through the arc
    const shimmerOsc = ctx.createOscillator();
    const shimmerFilter = ctx.createBiquadFilter();
    const shimmerGain = ctx.createGain();
    shimmerOsc.type = 'sine';
    const shimmerStartFreq = 260 + powerRatio * 60;
    const shimmerPeakFreq = 410 + powerRatio * 520;
    shimmerOsc.frequency.setValueAtTime(shimmerStartFreq, whooshStart);
    shimmerOsc.frequency.exponentialRampToValueAtTime(shimmerPeakFreq, whooshStart + flightSec * 0.72);
    shimmerOsc.frequency.exponentialRampToValueAtTime(
      shimmerPeakFreq * 0.86,
      whooshStart + flightSec,
    );
    shimmerFilter.type = 'lowpass';
    shimmerFilter.frequency.setValueAtTime(1200, whooshStart);
    shimmerGain.gain.setValueAtTime(0.0001, whooshStart);
    shimmerGain.gain.linearRampToValueAtTime(0.016 + powerRatio * 0.022, whooshStart + flightSec * 0.35);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0008, whooshStart + flightSec);
    shimmerOsc.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmerOsc.start(whooshStart);
    shimmerOsc.stop(whooshStart + flightSec + 0.04);

    // 3. Soft stadium crowd swell peaking as the ball touches down
    const landTime = now + totalSec * 0.94;
    const swellStart = impactTime + flightSec * 0.55;
    const swellDur = 1.25;
    const swellBuf = this.createNoiseBuffer(ctx, swellDur, true);
    const swellSrc = ctx.createBufferSource();
    swellSrc.buffer = swellBuf;

    const swellFilter = ctx.createBiquadFilter();
    swellFilter.type = 'bandpass';
    swellFilter.Q.setValueAtTime(0.75, swellStart);
    swellFilter.frequency.setValueAtTime(340, swellStart);
    swellFilter.frequency.linearRampToValueAtTime(520 + powerRatio * 340, landTime);
    swellFilter.frequency.linearRampToValueAtTime(360, swellStart + swellDur);

    const swellGain = ctx.createGain();
    const peakSwellGain = 0.03 + powerRatio * 0.06;
    swellGain.gain.setValueAtTime(0.0001, swellStart);
    swellGain.gain.linearRampToValueAtTime(peakSwellGain, landTime + 0.05);
    swellGain.gain.exponentialRampToValueAtTime(0.0008, swellStart + swellDur);

    swellSrc.connect(swellFilter);
    swellFilter.connect(swellGain);
    swellGain.connect(ctx.destination);
    swellSrc.start(swellStart);
    swellSrc.stop(swellStart + swellDur + 0.02);

    // 4. Crisp landing confirmation chime (richer chord for GOAT & Worldie)
    const notes =
      distanceMeters >= 99
        ? [523.25, 659.25, 783.99, 1174.66]
        : distanceMeters >= 80
        ? [523.25, 659.25, 783.99, 1046.5]
        : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, landTime + idx * 0.045);
      gain.gain.setValueAtTime(0.052, landTime + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, landTime + idx * 0.045 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(landTime + idx * 0.045);
      osc.stop(landTime + idx * 0.045 + 0.3);
    });
  }

  playTap() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  playCorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.07, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.21);
    });
  }

  playWrong() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  private scheduleWhistleBlast(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    peakGain = 0.048,
  ) {
    const endTime = startTime + durationSec;

    // Master blast gain node feeding dry output + 3-tap stadium reverb
    const blastBus = ctx.createGain();
    blastBus.gain.setValueAtTime(0.0001, startTime);
    blastBus.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    blastBus.gain.setValueAtTime(peakGain * 0.92, Math.max(startTime + 0.024, endTime - 0.04));
    blastBus.gain.exponentialRampToValueAtTime(0.0006, endTime);

    // Dual-tone whistle oscillators (authentic referee pea-whistle dissonance)
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(2520, startTime);
    oscA.frequency.exponentialRampToValueAtTime(2710, startTime + 0.024);
    oscA.frequency.setValueAtTime(2710, Math.max(startTime + 0.028, endTime - 0.045));
    oscA.frequency.exponentialRampToValueAtTime(2580, endTime);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(2760, startTime);
    oscB.frequency.exponentialRampToValueAtTime(2950, startTime + 0.024);
    oscB.frequency.setValueAtTime(2950, Math.max(startTime + 0.028, endTime - 0.045));
    oscB.frequency.exponentialRampToValueAtTime(2820, endTime);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.48, startTime);

    // Cork pea-trill LFO (41 Hz rapid flutter on pitch and amplitude)
    const peaLfo = ctx.createOscillator();
    peaLfo.type = 'sine';
    peaLfo.frequency.setValueAtTime(41, startTime);

    const pitchTrillDepth = ctx.createGain();
    pitchTrillDepth.gain.setValueAtTime(72, startTime);
    peaLfo.connect(pitchTrillDepth);
    pitchTrillDepth.connect(oscA.frequency);
    pitchTrillDepth.connect(oscB.frequency);

    const ampTrillDepth = ctx.createGain();
    ampTrillDepth.gain.setValueAtTime(peakGain * 0.22, startTime);
    peaLfo.connect(ampTrillDepth);
    ampTrillDepth.connect(blastBus.gain);

    // Smooth whistle harmonic edge
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(4400, startTime);

    oscA.connect(toneFilter);
    oscB.connect(oscBGain);
    oscBGain.connect(toneFilter);
    toneFilter.connect(blastBus);

    // Breathy air-rush noise layer through whistle chamber
    const airBuf = this.createNoiseBuffer(ctx, durationSec + 0.04, false);
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = airBuf;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.setValueAtTime(2800, startTime);
    airFilter.Q.setValueAtTime(1.8, startTime);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.24, startTime);
    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(blastBus);

    // Dry stadium mix
    blastBus.connect(ctx.destination);

    // Subtle multi-tap open-air stadium grandstand echo
    const echoes: Array<[number, number, number]> = [
      [0.09, 1650, 0.2],
      [0.21, 1100, 0.11],
      [0.35, 780, 0.05],
    ];
    echoes.forEach(([delaySec, cutoffHz, echoGainVal]) => {
      const delay = ctx.createDelay(0.5);
      delay.delayTime.setValueAtTime(delaySec, startTime);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutoffHz, startTime);
      const eg = ctx.createGain();
      eg.gain.setValueAtTime(echoGainVal, startTime);
      blastBus.connect(delay);
      delay.connect(lp);
      lp.connect(eg);
      eg.connect(ctx.destination);
    });

    oscA.start(startTime);
    oscB.start(startTime);
    peaLfo.start(startTime);
    airSrc.start(startTime);

    oscA.stop(endTime + 0.02);
    oscB.stop(endTime + 0.02);
    peaLfo.stop(endTime + 0.02);
    airSrc.stop(endTime + 0.02);
  }

  playKickoffWhistle() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp single referee whistle for Kick Off (balanced stadium volume)
    this.scheduleWhistleBlast(ctx, now + 0.02, 0.44, 0.048);
  }

  playFullTimeWhistle() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Classic triple final referee whistle: short - short - long (balanced stadium volume)
    this.scheduleWhistleBlast(ctx, now + 0.03, 0.16, 0.045);
    this.scheduleWhistleBlast(ctx, now + 0.29, 0.16, 0.045);
    this.scheduleWhistleBlast(ctx, now + 0.56, 0.54, 0.052);
  }

  playFullTime() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.06, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.3);
    });
  }
}

export const soundFX = new SoundEffects();
