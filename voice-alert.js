/**
 * Voice Alert System (Web Speech API Text-to-Speech)
 * Provides automatic, natural vocal hazard warnings for the Control Room operator.
 * Includes anti-spam debounce logic so identical alerts are not repeated incessantly.
 */
class VoiceAlertSystem {
  constructor() {
    this.synth = window.speechSynthesis || null;
    this.isEnabled = true;
    this.isMuted = false;
    this.volume = 1.0; // 0.0 to 1.0
    this.filterMode = 'ALL'; // 'ALL', 'CRITICAL_ONLY', 'MUTED'
    this.lastSpokenText = '';
    this.lastSpokenTime = 0;
    this.minRepeatIntervalMs = 7000; // minimum 7s between exact identical announcements
    this.selectedVoice = null;

    this.initVoices();
    if (this.synth && this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => this.initVoices();
    }
  }

  initVoices() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    // Prioritize clear English voices (Google US English, Samantha, Microsoft Zira/David)
    this.selectedVoice = voices.find(v => 
      v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Zira') || v.name.includes('Samantha'))
    ) || voices.find(v => v.lang.startsWith('en')) || voices[0];
  }

  setVolume(vol) {
    this.volume = Math.max(0.0, Math.min(1.0, parseFloat(vol)));
    if (this.volume === 0) {
      this.cancel();
    }
    return this.volume;
  }

  setFilterMode(mode) {
    this.filterMode = mode; // 'ALL', 'CRITICAL_ONLY', 'MUTED'
    if (mode === 'MUTED') {
      this.cancel();
    }
    return this.filterMode;
  }

  toggle(enable) {
    this.isEnabled = (enable !== undefined) ? enable : !this.isEnabled;
    if (!this.isEnabled) {
      this.cancel();
    }
    return this.isEnabled;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.cancel();
    }
    return this.isMuted;
  }

  cancel() {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  /**
   * Speak a control room announcement.
   * @param {string} text - Message to vocalize
   * @param {string} severity - 'CRITICAL', 'WARNING', 'INFO'
   * @param {boolean} force - Skip repeat check if true
   */
  speak(text, severity = 'INFO', force = false) {
    if (!this.synth || !this.isEnabled || this.isMuted || this.volume <= 0.001 || this.filterMode === 'MUTED') {
      return;
    }

    // Filter by user preference: High Risk / Critical Only
    if (this.filterMode === 'CRITICAL_ONLY') {
      const isHighRisk = (severity === 'CRITICAL' || severity === 'DANGER' || text.toLowerCase().includes('stop') || text.toLowerCase().includes('collision'));
      if (!isHighRisk) {
        return;
      }
    }

    const now = Date.now();
    const isSame = (text === this.lastSpokenText);
    const timeSinceLast = now - this.lastSpokenTime;

    // Do not spam identical messages unless forced or interval elapsed
    if (isSame && timeSinceLast < this.minRepeatIntervalMs && !force) {
      return;
    }

    // Cancel currently speaking message if critical
    if (severity === 'CRITICAL') {
      this.synth.cancel();
    } else if (this.synth.speaking) {
      // Don't interrupt if already speaking non-critical
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      if (this.selectedVoice) {
        utter.voice = this.selectedVoice;
      }
      utter.rate = severity === 'CRITICAL' ? 1.08 : 1.0;
      utter.pitch = severity === 'CRITICAL' ? 1.1 : 1.0;
      utter.volume = this.volume;

      utter.onend = () => {
        // finished speaking
      };

      this.lastSpokenText = text;
      this.lastSpokenTime = now;
      this.synth.speak(utter);

      // Trigger UI callback if registered
      if (this.onVoiceSpoken) {
        this.onVoiceSpoken(text);
      }
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  }

  test() {
    this.speak("Attention control room: Voice alert system test successful. Vehicle V-01 safety telemetry active.", 'INFO', true);
  }
}

// Global instance
window.voiceAlertSystem = new VoiceAlertSystem();
