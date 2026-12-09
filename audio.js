/**
 * Web Audio API - ESP32 Buzzer Sound Simulator
 * Replicates the onboard piezoelectric buzzer on the ESP32 prototype.
 * Implements deterministic buzzer patterns according to industrial mine safety rules:
 * - SAFE: No buzzer (completely silent)
 * - WARNING: Slow intermittent beep (1.2 kHz, slow intervals)
 * - DANGER: Fast repeated beep (2.2 kHz, rapid intervals)
 * - CRITICAL / STOP: High-priority urgent dual-frequency siren pattern
 */
class BuzzerAudioSystem {
  constructor() {
    this.audioCtx = null;
    this.isMuted = true; // muted by default to satisfy browser autoplay policies
    this.currentMode = 'SAFE';
    this.intervalId = null;
  }

  init() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  toggleMute() {
    this.init();
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopAlarm();
    } else {
      this.updateState(this.currentMode, true);
    }
    return !this.isMuted;
  }

  playTone(frequency, durationMs, type = 'square', gainLevel = 0.08) {
    if (this.isMuted || !this.audioCtx) return;
    try {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = type; // Square wave matches physical piezoelectric buzzers
      osc.frequency.setValueAtTime(frequency, this.audioCtx.currentTime);

      gain.gain.setValueAtTime(gainLevel, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + (durationMs / 1000));

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + (durationMs / 1000));
    } catch (e) {
      console.warn("Audio play error", e);
    }
  }

  stopAlarm() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Update buzzer state
   * @param {string} alertLevel - 'SAFE', 'WARNING', 'DANGER', 'CRITICAL'
   * @param {boolean} force - Force re-trigger even if same mode
   */
  updateState(alertLevel, force = false) {
    if (this.currentMode === alertLevel && !force) return;
    this.currentMode = alertLevel;
    this.stopAlarm();

    if (this.isMuted) return;

    if (alertLevel === 'SAFE') {
      // Per specification: SAFE = No buzzer (silent)
      return;
    } else if (alertLevel === 'WARNING') {
      // Slow intermittent beep (1.2 kHz, 150ms on, 850ms cycle)
      this.playTone(1200, 150, 'square', 0.06);
      this.intervalId = setInterval(() => {
        if (!this.isMuted && this.currentMode === 'WARNING') {
          this.playTone(1200, 150, 'square', 0.06);
        }
      }, 850);
    } else if (alertLevel === 'DANGER') {
      // Fast repeated beep (2.2 kHz, 120ms on, 280ms cycle)
      this.playTone(2200, 120, 'square', 0.09);
      this.intervalId = setInterval(() => {
        if (!this.isMuted && this.currentMode === 'DANGER') {
          this.playTone(2200, 120, 'square', 0.09);
        }
      }, 280);
    } else if (alertLevel === 'CRITICAL' || alertLevel === 'STOP') {
      // High-priority alternating dual-tone emergency siren (2.2 kHz & 2.8 kHz, urgent repetition)
      let high = false;
      const sirenTick = () => {
        if (!this.isMuted && (this.currentMode === 'CRITICAL' || this.currentMode === 'STOP')) {
          this.playTone(high ? 2800 : 2200, 90, 'sawtooth', 0.12);
          high = !high;
        }
      };
      sirenTick();
      this.intervalId = setInterval(sirenTick, 140);
    }
  }
}

// Global instance
window.buzzerSystem = new BuzzerAudioSystem();
