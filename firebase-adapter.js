/**
 * Firebase & Live Hardware Adapter for Smart Mine Vehicle Safety System
 * Manages live telemetry streaming from ESP32 edge devices via Firebase Realtime Database
 * or direct REST/WebSocket endpoints. Includes watchdog heartbeat to detect communication loss.
 */
class FirebaseHardwareAdapter {
  constructor(options = {}) {
    this.firebaseUrl = options.firebaseUrl || '';
    this.vehiclePath = options.vehiclePath || '/vehicles/V-01';
    this.pollIntervalMs = options.pollIntervalMs || 1000;
    this.heartbeatTimeoutMs = options.heartbeatTimeoutMs || 5000; // 5s timeout

    this.isLiveMode = false;
    this.timerId = null;
    this.watchdogId = null;

    this.lastPacket = null;
    this.lastReceivedTime = null;
    this.isConnectionLost = false;

    // Callbacks
    this.onData = options.onData || null;
    this.onConnectionLost = options.onConnectionLost || null;
    this.onConnectionRestored = options.onConnectionRestored || null;
  }

  setFirebaseConfig(url, path = '/vehicles/V-01') {
    // Strip trailing slash if present
    this.firebaseUrl = url.replace(/\/$/, '');
    this.vehiclePath = path.startsWith('/') ? path : `/${path}`;
  }

  enableLiveMode() {
    this.isLiveMode = true;
    this.isConnectionLost = false;
    this.startPolling();
    this.startWatchdog();
  }

  disableLiveMode() {
    this.isLiveMode = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.watchdogId) {
      clearInterval(this.watchdogId);
      this.watchdogId = null;
    }
  }

  startPolling() {
    if (this.timerId) clearInterval(this.timerId);

    // Initial immediate fetch
    this.fetchFromFirebase();

    this.timerId = setInterval(() => {
      if (this.isLiveMode && this.firebaseUrl) {
        this.fetchFromFirebase();
      }
    }, this.pollIntervalMs);
  }

  startWatchdog() {
    if (this.watchdogId) clearInterval(this.watchdogId);

    this.watchdogId = setInterval(() => {
      if (!this.isLiveMode) return;

      const now = Date.now();
      if (this.lastReceivedTime && (now - this.lastReceivedTime > this.heartbeatTimeoutMs)) {
        if (!this.isConnectionLost) {
          this.isConnectionLost = true;
          if (this.onConnectionLost) {
            this.onConnectionLost(this.lastReceivedTime, this.lastPacket);
          }
        }
      }
    }, 1000);
  }

  async fetchFromFirebase() {
    if (!this.firebaseUrl) return;

    try {
      // Firebase REST API format: https://[PROJECT_ID].firebaseio.com/[PATH].json
      const endpoint = `${this.firebaseUrl}${this.vehiclePath}.json`;
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Firebase HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data) {
        this.handleIncomingPacket(data);
      }
    } catch (err) {
      // Network or URL failure
      // Watchdog will naturally trip connection loss if not resolved within timeout
    }
  }

  /**
   * Process incoming telemetry packet from ESP32
   * @param {Object} rawData - Telemetry payload
   */
  handleIncomingPacket(rawData) {
    this.lastReceivedTime = Date.now();
    this.lastPacket = rawData;

    if (this.isConnectionLost) {
      this.isConnectionLost = false;
      if (this.onConnectionRestored) {
        this.onConnectionRestored();
      }
    }

    if (this.onData) {
      this.onData(rawData);
    }
  }

  /**
   * Manual packet injection (Used for live demonstration or hardware bridge)
   */
  injectPacket(packet) {
    this.handleIncomingPacket(packet);
  }

  /**
   * Simulate a communication drop for Hackathon demonstration
   */
  simulateDisconnect() {
    this.isConnectionLost = true;
    if (this.onConnectionLost) {
      this.onConnectionLost(this.lastReceivedTime || Date.now(), this.lastPacket);
    }
  }
}

// Global instance
window.firebaseHardwareAdapter = new FirebaseHardwareAdapter();
