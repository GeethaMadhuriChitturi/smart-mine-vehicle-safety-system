/**
 * Main Application Orchestrator for Smart Mine Vehicle Safety System
 * Connects UI, Simulation Engine, Firebase Live Adapter, Canvas Visualizer,
 * Telemetry Chart, OLED Twin, Hardware LEDs, Voice Alerts & Buzzer.
 */
document.addEventListener('DOMContentLoaded', () => {
  // --- UI References ---

  // System Mode Switcher
  const btnModeDemo = document.getElementById('btnModeDemo');
  const btnModeLive = document.getElementById('btnModeLive');
  const modeStatusBadge = document.getElementById('modeStatusBadge');
  const btnOpenFirebaseModal = document.getElementById('btnOpenFirebaseModal');
  const firebaseModal = document.getElementById('firebaseModal');
  const btnCloseFirebaseModal = document.getElementById('btnCloseFirebaseModal');
  const btnSaveFirebaseConfig = document.getElementById('btnSaveFirebaseConfig');
  const inputFirebaseUrl = document.getElementById('inputFirebaseUrl');

  // Header Status
  const headerStatusDot = document.getElementById('headerStatusDot');
  const headerStatusText = document.getElementById('headerStatusText');
  const headerRssi = document.getElementById('headerRssi');
  const headerClock = document.getElementById('headerClock');
  const btnAudioToggle = document.getElementById('btnAudioToggle');
  const audioStatusText = document.getElementById('audioStatusText');
  const visualBuzzerPill = document.getElementById('visualBuzzerPill');
  const soundwaveBars = document.getElementById('soundwaveBars');
  const visualBuzzerStatus = document.getElementById('visualBuzzerStatus');

  // Simulation Kinematics Transport Controls
  const btnPlay = document.getElementById('btnPlay');
  const btnPause = document.getElementById('btnPause');
  const btnReset = document.getElementById('btnReset');
  const btnPresetPlay = document.getElementById('btnPresetPlay');
  const btnPresetPause = document.getElementById('btnPresetPause');
  const btnPresetReset = document.getElementById('btnPresetReset');
  const btnSimulateCollision = document.getElementById('btnSimulateCollision');
  const btnPresetSimulateCollision = document.getElementById('btnPresetSimulateCollision');
  const btnSimulateCollisionHero = document.getElementById('btnSimulateCollisionHero');
  const btnPresetFullDemo = document.getElementById('btnPresetFullDemo');

  // Traffic Mode Controls (2-Vehicle Default vs Rear vs Fleet)
  const btnModeTwoVehicle = document.getElementById('btnModeTwoVehicle');
  const btnModeThreeVehicle = document.getElementById('btnModeThreeVehicle');
  const btnModeFleet = document.getElementById('btnModeFleet');

  // Voice Alert Controls
  const btnVoiceToggle = document.getElementById('btnVoiceToggle');
  const btnVoiceFilterAll = document.getElementById('btnVoiceFilterAll');
  const btnVoiceFilterCritical = document.getElementById('btnVoiceFilterCritical');
  const btnVoiceFilterMute = document.getElementById('btnVoiceFilterMute');
  const voiceVolumeSlider = document.getElementById('voiceVolumeSlider');
  const voiceVolumeVal = document.getElementById('voiceVolumeVal');
  const btnVoiceSilence = document.getElementById('btnVoiceSilence');
  const btnVoiceTest = document.getElementById('btnVoiceTest');
  const lastVoiceText = document.getElementById('lastVoiceText');

  // Primary Alert & Safety Action
  const currentAlertCard = document.getElementById('currentAlertCard');
  const alertHeadline = document.getElementById('alertHeadline');
  const alertCategory = document.getElementById('alertCategory');
  const alertDetail = document.getElementById('alertDetail');
  const alertBadgeIcon = document.getElementById('alertBadgeIcon');
  const alertLevelBadge = document.getElementById('alertLevelBadge');
  const btnAcknowledge = document.getElementById('btnAcknowledge');

  const actionDisplayBox = document.getElementById('actionDisplayBox');
  const actionText = document.getElementById('actionText');
  const actionIconAnim = document.getElementById('actionIconAnim');
  const actionFooterNote = document.getElementById('actionFooterNote');

  // Vehicle Monitoring V-01
  const vehicleStatusTag = document.getElementById('vehicleStatusTag');
  const gaugeDistanceNum = document.getElementById('gaugeDistanceNum');
  const gaugeFillArc = document.getElementById('gaugeFillArc');
  const statSpeed = document.getElementById('statSpeed');
  const statObstacleBearing = document.getElementById('statObstacleBearing');
  const statZone = document.getElementById('statZone');
  const statTunnel = document.getElementById('statTunnel');

  // Dual Front & Rear Distance Strip
  const cardFrontDistMini = document.getElementById('cardFrontDistMini');
  const valFrontDistMini = document.getElementById('valFrontDistMini');
  const statusFrontDistMini = document.getElementById('statusFrontDistMini');
  const targetFrontMini = document.getElementById('targetFrontMini');

  const cardRearDistMini = document.getElementById('cardRearDistMini');
  const valRearDistMini = document.getElementById('valRearDistMini');
  const statusRearDistMini = document.getElementById('statusRearDistMini');
  const targetRearMini = document.getElementById('targetRearMini');

  // Multi-Vehicle Fleet Matrix
  const fleetFrontDist = document.getElementById('fleetFrontDist');
  const fleetFrontStatus = document.getElementById('fleetFrontStatus');
  const fleetRearDist = document.getElementById('fleetRearDist');
  const fleetRearStatus = document.getElementById('fleetRearStatus');
  const fleetLeftDist = document.getElementById('fleetLeftDist');
  const fleetLeftStatus = document.getElementById('fleetLeftStatus');
  const fleetRightDist = document.getElementById('fleetRightDist');
  const fleetRightStatus = document.getElementById('fleetRightStatus');

  // Physical LED Indicators Twin
  const ledGreen = document.getElementById('ledGreen');
  const ledYellow = document.getElementById('ledYellow');
  const ledRed = document.getElementById('ledRed');
  const ledHeadlight = document.getElementById('ledHeadlight');

  // LDR & Headlight Controls
  const sensorDistCm = document.getElementById('sensorDistCm');
  const sensorDistM = document.getElementById('sensorDistM');
  const sensorDistBar = document.getElementById('sensorDistBar');
  const sensorLdrAdc = document.getElementById('sensorLdrAdc');
  const sensorLdrLux = document.getElementById('sensorLdrLux');
  const sensorLdrBar = document.getElementById('sensorLdrBar');
  const sensorLdrRating = document.getElementById('sensorLdrRating');
  const sensorHeadlight = document.getElementById('sensorHeadlight');
  const sliderLdrThresh = document.getElementById('sliderLdrThresh');
  const valLdrThresh = document.getElementById('valLdrThresh');
  const btnHlAuto = document.getElementById('btnHlAuto');
  const btnHlOn = document.getElementById('btnHlOn');
  const btnHlOff = document.getElementById('btnHlOff');

  // OLED Display Emulator
  const oledDistText = document.getElementById('oledDistText');
  const oledActionText = document.getElementById('oledActionText');
  const oledStatusText = document.getElementById('oledStatusText');
  const oledLightText = document.getElementById('oledLightText');

  // System Health
  const esp32ConnectionLostBanner = document.getElementById('esp32ConnectionLostBanner');
  const lastSyncTimeLost = document.getElementById('lastSyncTimeLost');
  const healthEsp32 = document.getElementById('healthEsp32');
  const healthWifi = document.getElementById('healthWifi');
  const healthInternet = document.getElementById('healthInternet');
  const healthUltrasonic = document.getElementById('healthUltrasonic');
  const healthLdr = document.getElementById('healthLdr');
  const healthOled = document.getElementById('healthOled');
  const healthBuzzer = document.getElementById('healthBuzzer');
  const healthLed = document.getElementById('healthLed');
  const lastSyncTime = document.getElementById('lastSyncTime');

  // Road & Terrain Hazards Table
  const hazardPotholeStatus = document.getElementById('hazardPotholeStatus');
  const hazardPotholeAction = document.getElementById('hazardPotholeAction');
  const hazardEdgeStatus = document.getElementById('hazardEdgeStatus');
  const hazardEdgeAction = document.getElementById('hazardEdgeAction');
  const hazardValleyStatus = document.getElementById('hazardValleyStatus');
  const hazardValleyAction = document.getElementById('hazardValleyAction');
  const hazardObstacleStatus = document.getElementById('hazardObstacleStatus');
  const hazardObstacleAction = document.getElementById('hazardObstacleAction');
  const hazardTurnStatus = document.getElementById('hazardTurnStatus');
  const hazardTurnAction = document.getElementById('hazardTurnAction');

  // Environmental Telemetry & Controls
  const leftDustVal = document.getElementById('leftDustVal');
  const leftSmokeVal = document.getElementById('leftSmokeVal');
  const envDustVal = document.getElementById('envDustVal');
  const envDustBadge = document.getElementById('envDustBadge');
  const envSmokeVal = document.getElementById('envSmokeVal');
  const envSmokeBadge = document.getElementById('envSmokeBadge');
  const envTempVal = document.getElementById('envTempVal');
  const envHumidityVal = document.getElementById('envHumidityVal');

  const envVisBadge = document.getElementById('envVisBadge');
  const envVisVal = document.getElementById('envVisVal');
  const envVisSub = document.getElementById('envVisSub');
  const envVentBadge = document.getElementById('envVentBadge');
  const envVentVal = document.getElementById('envVentVal');
  const envVentSub = document.getElementById('envVentSub');

  const btnDustLow = document.getElementById('btnDustLow');
  const btnDustMed = document.getElementById('btnDustMed');
  const btnDustHigh = document.getElementById('btnDustHigh');
  const btnSmokeClear = document.getElementById('btnSmokeClear');
  const btnSmokeMod = document.getElementById('btnSmokeMod');
  const btnSmokeHeavy = document.getElementById('btnSmokeHeavy');
  const btnVentNormal = document.getElementById('btnVentNormal');
  const btnVentReduced = document.getElementById('btnVentReduced');
  const btnSimulateSmoke = document.getElementById('btnSimulateSmoke');

  // Underground Mine GPS Map Telemetry Readouts
  const gpsValPos = document.getElementById('gpsValPos');
  const gpsValSector = document.getElementById('gpsValSector');
  const gpsValTunnel = document.getElementById('gpsValTunnel');
  const gpsValHeading = document.getElementById('gpsValHeading');
  const gpsValSpeed = document.getElementById('gpsValSpeed');
  const gpsValDest = document.getElementById('gpsValDest');

  // Daily Statistics Counters
  const statTotalAlerts = document.getElementById('statTotalAlerts');
  const statWarnings = document.getElementById('statWarnings');
  const statCritical = document.getElementById('statCritical');
  const statVehicles = document.getElementById('statVehicles');
  const statPotholes = document.getElementById('statPotholes');
  const statObstacles = document.getElementById('statObstacles');
  const statLowLight = document.getElementById('statLowLight');

  // Simulation Controls
  const btnSimCycle = document.getElementById('btnSimCycle');
  const btnSimManual = document.getElementById('btnSimManual');
  const sliderDistance = document.getElementById('sliderDistance');
  const valSliderDistance = document.getElementById('valSliderDistance');
  const sliderLdr = document.getElementById('sliderLdr');
  const valSliderLdr = document.getElementById('valSliderLdr');
  const simPhaseBadge = document.getElementById('simPhaseBadge');

  // Alert History & Logs
  const historyTableBody = document.getElementById('historyTableBody');
  const filterBtns = document.querySelectorAll('.btn-filter');
  const btnExportCsv = document.getElementById('btnExportCsv');
  const btnClearLogs = document.getElementById('btnClearLogs');

  // --- Subsystems ---
  const visualizer = new window.MineVisualizer('mineVisualizerCanvas');
  const mineMap = new window.MinePositionMap('mineGpsCanvas');
  const chart = new window.TelemetryChart('telemetryChartCanvas');
  const buzzer = window.buzzerSystem;
  const voice = window.voiceAlertSystem;
  const firebaseAdapter = window.firebaseHardwareAdapter;

  // --- Operational State ---
  let operationalMode = 'DEMO'; // 'DEMO' or 'LIVE'
  let currentAlertAcknowledged = true;
  let activeAlertSeverity = 'SAFE';
  let activeAlertTitle = 'No nearby vehicle detected';
  let activeAvoidanceState = false;

  // Statistics counters
  const dailyStats = {
    totalAlerts: 14,
    warnings: 9,
    critical: 5,
    vehiclesDetected: 4,
    potholes: 2,
    obstacles: 3,
    lowLightEvents: 6
  };

  // Alert History Store
  let alertHistory = [
    { time: '15:10:12', vehicle: 'V-01', alert: 'Vehicle Ahead', distance: '78 cm', severity: 'CRITICAL', action: 'STOP', status: 'Acknowledged' },
    { time: '15:08:45', vehicle: 'V-01', alert: 'Pothole Hazard', distance: '280 cm', severity: 'WARNING', action: 'SLOW DOWN', status: 'Resolved' },
    { time: '15:06:20', vehicle: 'V-01', alert: 'Low Tunnel Light', distance: '-', severity: 'WARNING', action: 'Headlight ON', status: 'Resolved' },
    { time: '15:02:11', vehicle: 'V-01', alert: 'Vehicle Approaching', distance: '185 cm', severity: 'WARNING', action: 'MOVE RIGHT', status: 'Resolved' },
    { time: '14:58:30', vehicle: 'V-01', alert: 'System Check', distance: '340 cm', severity: 'SAFE', action: 'ALL CLEAR', status: 'Logged' }
  ];
  let currentFilter = 'ALL';
  let lastLoggedAlert = 'SAFE';
  let lastLoggedTime = Date.now();

  // --- Live System Clock ---
  function updateClock() {
    const now = new Date();
    if (headerClock) {
      headerClock.textContent = now.toLocaleTimeString();
    }
  }
  setInterval(updateClock, 1000);
  updateClock();

  // --- Internet Online/Offline Listener ---
  function updateInternetStatus() {
    const isOnline = navigator.onLine;
    if (healthInternet) {
      healthInternet.textContent = isOnline ? 'ONLINE' : 'OFFLINE';
      healthInternet.className = isOnline ? 'node-v node-active' : 'node-v node-offline';
    }
  }
  window.addEventListener('online', updateInternetStatus);
  window.addEventListener('offline', updateInternetStatus);
  updateInternetStatus();

  // --- Voice Alert Listener ---
  voice.onVoiceSpoken = (msg) => {
    if (lastVoiceText) {
      lastVoiceText.textContent = `"${msg}"`;
    }
  };

  // --- Voice Controls ---
  if (btnVoiceToggle) {
    btnVoiceToggle.addEventListener('click', () => {
      const enabled = voice.toggle();
      btnVoiceToggle.classList.toggle('active', enabled);
      btnVoiceToggle.textContent = enabled ? '🔊 VOICE: ON' : '🔇 VOICE: OFF';
    });
  }

  // Filter mode buttons: All Alerts, High Risk Only, Mute All
  const vFilterButtons = [btnVoiceFilterAll, btnVoiceFilterCritical, btnVoiceFilterMute].filter(Boolean);
  vFilterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-vmode');
      voice.setFilterMode(mode);
      vFilterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (lastVoiceText) {
        lastVoiceText.textContent = `"[Voice Mode: ${btn.textContent.trim()}]"`;
      }
    });
  });

  // Volume Slider
  if (voiceVolumeSlider) {
    voiceVolumeSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      voice.setVolume(val / 100);
      if (voiceVolumeVal) voiceVolumeVal.textContent = `${val}%`;
    });
  }

  // Instant Silence Button
  if (btnVoiceSilence) {
    btnVoiceSilence.addEventListener('click', () => {
      voice.cancel();
      if (lastVoiceText) {
        lastVoiceText.textContent = '"[Speech Silenced by Operator]"';
      }
    });
  }

  if (btnVoiceTest) {
    btnVoiceTest.addEventListener('click', () => {
      voice.test();
    });
  }

  // --- Audio Buzzer Toggle ---
  btnAudioToggle.addEventListener('click', () => {
    const isUnmuted = buzzer.toggleMute();
    if (isUnmuted) {
      btnAudioToggle.classList.add('active');
      audioStatusText.textContent = 'ALARM BUZZER ON';
      if (visualBuzzerStatus) visualBuzzerStatus.textContent = 'BUZZER ARMED';
    } else {
      btnAudioToggle.classList.remove('active');
      audioStatusText.textContent = 'BUZZER MUTED';
      if (visualBuzzerStatus) {
        visualBuzzerStatus.textContent = 'MUTED (WEB SIM)';
        visualBuzzerStatus.style.color = 'var(--text-dim)';
      }
      if (soundwaveBars) soundwaveBars.className = 'soundwave-bars';
    }
  });

  // --- Alert Acknowledgement Handler ---
  btnAcknowledge.addEventListener('click', () => {
    currentAlertAcknowledged = true;
    btnAcknowledge.classList.add('acknowledged');
    btnAcknowledge.innerHTML = `✓ Alert acknowledged by Control Room`;

    // Stop continuous siren once acknowledged, downgrade to gentle reminder
    if (activeAlertSeverity === 'CRITICAL') {
      buzzer.stopAlarm();
    }

    // Update history table with acknowledgement
    if (alertHistory.length > 0) {
      alertHistory[0].status = 'Acknowledged';
      renderHistoryTable();
    }
  });

  // --- Simulation Engine Setup ---
  const simulation = new window.SimulationEngine((data) => {
    if (operationalMode === 'DEMO') {
      updateDashboardUI(data);
    }
  });

  // --- Firebase Hardware Adapter Setup ---
  firebaseAdapter.onData = (packet) => {
    if (operationalMode === 'LIVE') {
      updateDashboardUI(packet);
    }
  };

  firebaseAdapter.onConnectionLost = (lostTime, lastPacket) => {
    if (operationalMode === 'LIVE') {
      handleConnectionLost(lostTime, lastPacket);
    }
  };

  firebaseAdapter.onConnectionRestored = () => {
    if (esp32ConnectionLostBanner) {
      esp32ConnectionLostBanner.style.display = 'none';
    }
    headerStatusDot.className = 'status-indicator status-online';
    headerStatusText.textContent = 'ESP32 TELEMETRY ONLINE';
    headerStatusText.style.color = 'var(--color-safe)';
    if (healthEsp32) {
      healthEsp32.textContent = 'CONNECTED';
      healthEsp32.className = 'node-v node-active';
    }
  };

  function handleConnectionLost(lostTime, lastData) {
    if (esp32ConnectionLostBanner) {
      esp32ConnectionLostBanner.style.display = 'flex';
      const timeStr = new Date(lostTime).toLocaleTimeString();
      lastSyncTimeLost.textContent = timeStr;
    }
    headerStatusDot.className = 'status-indicator status-offline';
    headerStatusText.textContent = 'ESP32 CONNECTION LOST';
    headerStatusText.style.color = 'var(--color-danger)';
    if (healthEsp32) {
      healthEsp32.textContent = 'DISCONNECTED';
      healthEsp32.className = 'node-v node-offline';
    }
    if (healthWifi) {
      healthWifi.textContent = 'DISCONNECTED';
      healthWifi.className = 'node-v node-offline';
    }

    // Voice announcement for connection loss
    voice.speak("Warning! Control room communication lost with ESP32 edge node V-01. Displaying last cached telemetry.", 'WARNING');
  }

  // --- Mode Switcher (DEMO vs LIVE) ---
  btnModeDemo.addEventListener('click', () => {
    operationalMode = 'DEMO';
    btnModeDemo.classList.add('active');
    btnModeLive.classList.remove('active');
    modeStatusBadge.textContent = 'DEMO / SIMULATION MODE';
    modeStatusBadge.className = 'badge-sim-indicator';
    firebaseAdapter.disableLiveMode();
    simulation.start();
  });

  btnModeLive.addEventListener('click', () => {
    operationalMode = 'LIVE';
    btnModeLive.classList.add('active');
    btnModeDemo.classList.remove('active');
    modeStatusBadge.textContent = 'LIVE HARDWARE MODE';
    modeStatusBadge.className = 'badge-live-indicator';
    simulation.stop();
    firebaseAdapter.enableLiveMode();
  });

  // --- Firebase Config Modal ---
  if (btnOpenFirebaseModal) {
    btnOpenFirebaseModal.addEventListener('click', () => {
      firebaseModal.classList.remove('hidden');
    });
  }
  if (btnCloseFirebaseModal) {
    btnCloseFirebaseModal.addEventListener('click', () => {
      firebaseModal.classList.add('hidden');
    });
  }
  if (btnSaveFirebaseConfig) {
    btnSaveFirebaseConfig.addEventListener('click', () => {
      const url = inputFirebaseUrl.value.trim();
      if (url) {
        firebaseAdapter.setFirebaseConfig(url);
        alert(`Firebase endpoint configured: ${url}`);
      }
      firebaseModal.classList.add('hidden');
    });
  }

  // --- Headlight Mode Buttons ---
  btnHlAuto.addEventListener('click', () => {
    btnHlAuto.classList.add('active');
    btnHlOn.classList.remove('active');
    btnHlOff.classList.remove('active');
    simulation.setHeadlightMode('AUTO');
  });
  btnHlOn.addEventListener('click', () => {
    btnHlOn.classList.add('active');
    btnHlAuto.classList.remove('active');
    btnHlOff.classList.remove('active');
    simulation.setHeadlightMode('ON');
  });
  btnHlOff.addEventListener('click', () => {
    btnHlOff.classList.add('active');
    btnHlAuto.classList.remove('active');
    btnHlOn.classList.remove('active');
    simulation.setHeadlightMode('OFF');
  });

  // LDR Threshold Slider
  if (sliderLdrThresh) {
    sliderLdrThresh.addEventListener('input', (e) => {
      valLdrThresh.textContent = e.target.value;
      simulation.setLdrThreshold(e.target.value);
    });
  }

  // --- SIH Preset Scenario Triggers ---
  document.querySelectorAll('.btn-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = btn.getAttribute('data-preset');
      if (preset === 'SIMULATE_COLLISION') {
        handleSimulateCollision();
        return;
      }
      if (preset === 'FULL_SAFETY_DEMO') {
        handleFullSafetyDemo();
        return;
      }
      if (preset === 'FRONT_APPROACH') {
        simulation.startFrontApproachScenario();
        setTransportState(true);
        if (simPhaseBadge) {
          simPhaseBadge.textContent = 'FRONT APPROACH SCENARIO';
          simPhaseBadge.style.color = '#ef4444';
        }
        return;
      }
      if (preset === 'REAR_APPROACH') {
        simulation.startRearApproachScenario();
        setTransportState(true);
        if (simPhaseBadge) {
          simPhaseBadge.textContent = 'REAR APPROACH SCENARIO';
          simPhaseBadge.style.color = '#f59e0b';
        }
        return;
      }
      if (preset === 'POTHOLE_ALERT') {
        simulation.startPotholeScenario();
        setTransportState(true);
        if (simPhaseBadge) {
          simPhaseBadge.textContent = 'POTHOLE HAZARD SCENARIO';
          simPhaseBadge.style.color = '#f59e0b';
        }
        return;
      }
      if (preset === 'TURNING_SCENARIO') {
        simulation.startTurningScenario();
        setTransportState(true);
        if (simPhaseBadge) {
          simPhaseBadge.textContent = 'ROAD CURVE / TURNING SCENARIO';
          simPhaseBadge.style.color = '#38bdf8';
        }
        return;
      }
      if (preset === 'SIMULATE_SMOKE') {
        handleSimulateSmoke();
        return;
      }
      simulation.setPreset(preset);
      btnSimManual.classList.add('active');
      btnSimCycle.classList.remove('active');
      if (simPhaseBadge) simPhaseBadge.textContent = `PRESET: ${preset}`;
    });
  });

  // Manual Sliders
  sliderDistance.addEventListener('input', (e) => {
    simulation.setManualDistance(e.target.value);
    btnSimManual.classList.add('active');
    btnSimCycle.classList.remove('active');
    if (simPhaseBadge) simPhaseBadge.textContent = 'MANUAL DISTANCE';
  });

  sliderLdr.addEventListener('input', (e) => {
    simulation.setManualLdr(e.target.value);
    btnSimManual.classList.add('active');
    btnSimCycle.classList.remove('active');
    if (simPhaseBadge) simPhaseBadge.textContent = 'MANUAL LDR';
  });

  btnSimCycle.addEventListener('click', () => {
    simulation.setMode('AUTO');
    btnSimCycle.classList.add('active');
    btnSimManual.classList.remove('active');
    if (simPhaseBadge) simPhaseBadge.textContent = 'AUTO PATROL ACTIVE';
  });

  btnSimManual.addEventListener('click', () => {
    simulation.setMode('MANUAL');
    btnSimManual.classList.add('active');
    btnSimCycle.classList.remove('active');
    if (simPhaseBadge) simPhaseBadge.textContent = 'MANUAL OVERRIDE';
  });

  // --- Simulation Transport Handlers (PLAY, PAUSE, RESET) ---
  function setTransportState(isPlaying) {
    if (isPlaying) {
      if (btnPlay) btnPlay.classList.add('active');
      if (btnPause) {
        btnPause.classList.remove('active');
        btnPause.classList.remove('paused-state');
      }
      if (btnPresetPlay) btnPresetPlay.classList.add('active');
      if (btnPresetPause) {
        btnPresetPause.classList.remove('active');
        btnPresetPause.classList.remove('paused-state');
      }
    } else {
      if (btnPlay) btnPlay.classList.remove('active');
      if (btnPause) {
        btnPause.classList.add('active');
        btnPause.classList.add('paused-state');
      }
      if (btnPresetPlay) btnPresetPlay.classList.remove('active');
      if (btnPresetPause) {
        btnPresetPause.classList.add('active');
        btnPresetPause.classList.add('paused-state');
      }
    }
  }

  function handlePlayAction() {
    simulation.play();
    setTransportState(true);
    if (simPhaseBadge) simPhaseBadge.textContent = 'SIMULATION RUNNING';
  }

  function handlePauseAction() {
    simulation.pause();
    setTransportState(false);
    if (simPhaseBadge) simPhaseBadge.textContent = 'SIMULATION PAUSED';
  }

  function handleResetAction() {
    simulation.reset();
    setTransportState(true);
    btnSimCycle.classList.add('active');
    btnSimManual.classList.remove('active');
    if (btnSimulateCollision) btnSimulateCollision.classList.remove('active');
    if (btnPresetSimulateCollision) btnPresetSimulateCollision.classList.remove('active');
    if (btnSimulateCollisionHero) btnSimulateCollisionHero.classList.remove('active');
    if (simPhaseBadge) {
      simPhaseBadge.textContent = 'AUTO PATROL ACTIVE';
      simPhaseBadge.style.color = '';
    }
  }

  function handleSimulateCollision() {
    simulation.startCollisionSimulation();
    setTransportState(true);
    btnSimCycle.classList.remove('active');
    btnSimManual.classList.add('active');
    if (btnSimulateCollision) btnSimulateCollision.classList.add('active');
    if (btnPresetSimulateCollision) btnPresetSimulateCollision.classList.add('active');
    if (simPhaseBadge) {
      simPhaseBadge.textContent = 'COLLISION APPROACH SIMULATION IN PROGRESS';
      simPhaseBadge.style.color = '#ef4444';
    }
  }

  function handleFullSafetyDemo() {
    simulation.startFullSafetyDemo();
    setTransportState(true);
    btnSimCycle.classList.remove('active');
    btnSimManual.classList.add('active');
    if (simPhaseBadge) {
      simPhaseBadge.textContent = 'FULL 8-STAGE MINE SAFETY DEMO RUNNING';
      simPhaseBadge.style.color = '#38bdf8';
    }
  }

  function handleSimulateSmoke() {
    simulation.startSmokeScenario();
    setTransportState(true);
    updateSmokeButtons('HEAVY');
    if (btnVentReduced) {
      btnVentReduced.classList.add('active');
      btnVentNormal.classList.remove('active');
    }
    if (simPhaseBadge) {
      simPhaseBadge.textContent = 'SMOKE / VISIBILITY HAZARD RUNNING';
      simPhaseBadge.style.color = '#ef4444';
    }
  }

  // --- Traffic Mode Controls ---
  function updateTrafficModeButtons(activeMode) {
    if (btnModeTwoVehicle) btnModeTwoVehicle.classList.toggle('active', activeMode === 'TWO_VEHICLE');
    if (btnModeThreeVehicle) btnModeThreeVehicle.classList.toggle('active', activeMode === 'THREE_VEHICLE');
    if (btnModeFleet) btnModeFleet.classList.toggle('active', activeMode === 'FLEET');
  }

  if (btnModeTwoVehicle) {
    btnModeTwoVehicle.addEventListener('click', () => {
      simulation.setTrafficMode('TWO_VEHICLE');
      updateTrafficModeButtons('TWO_VEHICLE');
    });
  }
  if (btnModeThreeVehicle) {
    btnModeThreeVehicle.addEventListener('click', () => {
      simulation.setTrafficMode('THREE_VEHICLE');
      updateTrafficModeButtons('THREE_VEHICLE');
    });
  }
  if (btnModeFleet) {
    btnModeFleet.addEventListener('click', () => {
      simulation.setTrafficMode('FLEET');
      updateTrafficModeButtons('FLEET');
    });
  }

  // --- Atmospheric & Mine Ventilation Controls ---
  function updateDustButtons(level) {
    if (btnDustLow) btnDustLow.classList.toggle('active', level === 'LOW');
    if (btnDustMed) btnDustMed.classList.toggle('active', level === 'MEDIUM');
    if (btnDustHigh) btnDustHigh.classList.toggle('active', level === 'HIGH');
  }
  if (btnDustLow) btnDustLow.addEventListener('click', () => { simulation.setDustLevel('LOW'); updateDustButtons('LOW'); });
  if (btnDustMed) btnDustMed.addEventListener('click', () => { simulation.setDustLevel('MEDIUM'); updateDustButtons('MEDIUM'); });
  if (btnDustHigh) btnDustHigh.addEventListener('click', () => { simulation.setDustLevel('HIGH'); updateDustButtons('HIGH'); });

  function updateSmokeButtons(level) {
    if (btnSmokeClear) btnSmokeClear.classList.toggle('active', level === 'CLEAR');
    if (btnSmokeMod) btnSmokeMod.classList.toggle('active', level === 'MODERATE');
    if (btnSmokeHeavy) btnSmokeHeavy.classList.toggle('active', level === 'HEAVY');
  }
  if (btnSmokeClear) btnSmokeClear.addEventListener('click', () => { simulation.setSmokeLevel('CLEAR'); updateSmokeButtons('CLEAR'); });
  if (btnSmokeMod) btnSmokeMod.addEventListener('click', () => { simulation.setSmokeLevel('MODERATE'); updateSmokeButtons('MODERATE'); });
  if (btnSmokeHeavy) btnSmokeHeavy.addEventListener('click', () => { simulation.setSmokeLevel('HEAVY'); updateSmokeButtons('HEAVY'); });

  if (btnVentNormal) {
    btnVentNormal.addEventListener('click', () => {
      simulation.setVentilation(true);
      btnVentNormal.classList.add('active');
      if (btnVentReduced) btnVentReduced.classList.remove('active');
      voice.speak("Ventilation restored. Visibility improving.", 'SAFE');
    });
  }
  if (btnVentReduced) {
    btnVentReduced.addEventListener('click', () => {
      simulation.setVentilation(false);
      btnVentReduced.classList.add('active');
      if (btnVentNormal) btnVentNormal.classList.remove('active');
      voice.speak("Warning. Mine ventilation reduced. Air visibility decreasing.", 'WARNING');
    });
  }
  if (btnSimulateSmoke) {
    btnSimulateSmoke.addEventListener('click', handleSimulateSmoke);
  }
  if (btnPresetFullDemo) {
    btnPresetFullDemo.addEventListener('click', handleFullSafetyDemo);
  }

  if (btnPlay) btnPlay.addEventListener('click', handlePlayAction);
  if (btnPause) btnPause.addEventListener('click', handlePauseAction);
  if (btnReset) btnReset.addEventListener('click', handleResetAction);
  if (btnPresetPlay) btnPresetPlay.addEventListener('click', handlePlayAction);
  if (btnPresetPause) btnPresetPause.addEventListener('click', handlePauseAction);
  if (btnPresetReset) btnPresetReset.addEventListener('click', handleResetAction);
  if (btnSimulateCollision) btnSimulateCollision.addEventListener('click', handleSimulateCollision);
  if (btnPresetSimulateCollision) btnPresetSimulateCollision.addEventListener('click', handleSimulateCollision);
  if (btnSimulateCollisionHero) btnSimulateCollisionHero.addEventListener('click', handleSimulateCollision);

  // =========================================================
  // PRIMARY DASHBOARD UI UPDATE DISPATCHER
  // =========================================================
  function updateDashboardUI(data) {
    const {
      vehicleId, distance, frontDistance, rearDistance, ldr, headlight, headlightActive,
      status, alertText, safetyAction, actionExplanation, primaryHazardVehicle,
      speed, zone, tunnel, sector, vehicles, hazards, environment,
      system, mode, collisionAvoidanceEngaged, simStatusMessage, isMultiVehicleConflict
    } = data;

    // 1. ESP32 Connection & Failsafe Handling
    const isEsp32Connected = (system && system.esp32 === 'CONNECTED');
    if (!isEsp32Connected) {
      handleConnectionLost(Date.now(), data);
    } else {
      if (esp32ConnectionLostBanner) esp32ConnectionLostBanner.style.display = 'none';
      headerStatusDot.className = 'status-indicator status-online';
      headerStatusText.textContent = 'ESP32 TELEMETRY ONLINE';
      headerStatusText.style.color = 'var(--color-safe)';
      headerRssi.textContent = '-62 dBm';
      if (healthEsp32) {
        healthEsp32.textContent = 'CONNECTED';
        healthEsp32.className = 'node-v node-active';
      }
    }

    // 2. Critical Alert Banner & Acknowledgement Logic
    const isNewSeverity = (status !== activeAlertSeverity);
    const isNewAlertText = (alertText !== activeAlertTitle);
    const isAvoidanceTriggered = !!collisionAvoidanceEngaged && !activeAvoidanceState;
    activeAvoidanceState = !!collisionAvoidanceEngaged;

    if (isNewSeverity || isNewAlertText || isAvoidanceTriggered) {
      activeAlertSeverity = status;
      activeAlertTitle = alertText;

      // Reset acknowledgement for newly elevated critical/warning alerts
      if (status === 'CRITICAL' || status === 'WARNING' || status === 'DANGER' || collisionAvoidanceEngaged) {
        currentAlertAcknowledged = false;
        btnAcknowledge.classList.remove('acknowledged');
        btnAcknowledge.innerHTML = `[ ACKNOWLEDGE ALERT ]`;
      } else {
        currentAlertAcknowledged = true;
        btnAcknowledge.classList.add('acknowledged');
        btnAcknowledge.innerHTML = `✓ System Safe`;
      }

      // Voice Alert Trigger
      triggerVoiceAlert(status, alertText, safetyAction, isAvoidanceTriggered, data);
    }

    currentAlertCard.className = `current-alert-card state-${status.toLowerCase()}`;
    alertHeadline.textContent = alertText;
    alertLevelBadge.textContent = status;

    if (collisionAvoidanceEngaged) {
      currentAlertCard.className = 'current-alert-card state-critical';
      alertLevelBadge.textContent = 'STOPPED';
      alertCategory.textContent = 'COLLISION AVOIDANCE ENGAGED';
      alertHeadline.textContent = 'SIMULATION STOPPED — COLLISION AVOIDANCE ENGAGED';
      alertDetail.textContent = 'FRONT AND REAR HAZARD — STOP. Zero-impact collision avoidance protocol successfully triggered at 45 cm critical threshold.';
      alertBadgeIcon.innerHTML = `
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
      `;
    } else if (status === 'SAFE') {
      alertCategory.textContent = 'SYSTEM CLEAR';
      alertDetail.textContent = 'Continuous forward ultrasonic sweep active. Normal haulage corridor speed permitted.';
      alertBadgeIcon.innerHTML = `
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <path d="m9 12 2 2 4-4"/>
        </svg>
      `;
    } else if (status === 'WARNING') {
      alertCategory.textContent = 'PROXIMITY & TERRAIN CAUTION';
      alertDetail.textContent = actionExplanation || `Reduced safe clearance detected. Obey driver guidance immediately.`;
      alertBadgeIcon.innerHTML = `
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      `;
    } else {
      // CRITICAL / DANGER
      alertCategory.textContent = 'CRITICAL COLLISION IMMINENT';
      alertDetail.textContent = actionExplanation || `Extreme collision or terrain drop-off hazard detected! Immediate driver halt required!`;
      alertBadgeIcon.innerHTML = `
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
      `;
    }

    // 3. Immediate Safety Action HUD
    if (collisionAvoidanceEngaged) {
      actionText.textContent = 'STOP';
      actionFooterNote.textContent = 'FRONT AND REAR HAZARD — STOP';
      actionDisplayBox.className = 'action-display-box action-box-stop';
      actionIconAnim.innerHTML = '🛑';
    } else {
      actionText.textContent = safetyAction;
      actionFooterNote.textContent = actionExplanation || 'Maintain standard speed & lane alignment.';
      actionDisplayBox.className = 'action-display-box';

      if (safetyAction === 'MOVE LEFT') {
        actionDisplayBox.classList.add('action-box-left');
        actionIconAnim.innerHTML = '⬅️';
      } else if (safetyAction === 'MOVE RIGHT') {
        actionDisplayBox.classList.add('action-box-right');
        actionIconAnim.innerHTML = '➡️';
      } else if (safetyAction === 'SLOW DOWN') {
        actionDisplayBox.classList.add('action-box-slow');
        actionIconAnim.innerHTML = '⚠️';
      } else if (safetyAction === 'STOP' || safetyAction === 'DANGER') {
        actionDisplayBox.classList.add('action-box-stop');
        actionIconAnim.innerHTML = '🛑';
      } else {
        actionDisplayBox.classList.add('action-box-clear');
        actionIconAnim.innerHTML = '🟢';
      }
    }

    // 4. Vehicle Monitoring V-01 & Radial Distance Gauge
    vehicleStatusTag.className = `vehicle-status-tag tag-${status.toLowerCase()}`;
    vehicleStatusTag.textContent = status;
    gaugeDistanceNum.textContent = Math.round(distance);

    const maxDist = 400;
    const arcLength = 251.3;
    const ratio = Math.min(1, Math.max(0, distance / maxDist));
    gaugeFillArc.style.strokeDasharray = `${ratio * arcLength} ${arcLength}`;

    if (status === 'SAFE') {
      gaugeFillArc.style.stroke = 'var(--color-safe)';
    } else if (status === 'WARNING') {
      gaugeFillArc.style.stroke = 'var(--color-warn)';
    } else {
      gaugeFillArc.style.stroke = 'var(--color-danger)';
    }

    // Dual Front & Rear Distance Strip Update
    const actualFrontDist = (frontDistance !== undefined) ? frontDistance : (vehicles && vehicles.front ? vehicles.front.distance : distance);
    const actualRearDist = (rearDistance !== undefined) ? rearDistance : (vehicles && vehicles.rear ? vehicles.rear.distance : 350);
    const frontStatus = (vehicles && vehicles.front) ? vehicles.front.status : status;
    const rearStatus = (vehicles && vehicles.rear) ? vehicles.rear.status : 'SAFE';

    if (valFrontDistMini) valFrontDistMini.textContent = Math.round(actualFrontDist);
    if (statusFrontDistMini) {
      statusFrontDistMini.textContent = frontStatus;
      statusFrontDistMini.className = `badge-table tag-${frontStatus.toLowerCase()}`;
    }
    if (cardFrontDistMini) {
      cardFrontDistMini.className = 'dual-dist-card';
      if (frontStatus === 'CRITICAL' || frontStatus === 'DANGER') cardFrontDistMini.classList.add('card-danger');
      else if (frontStatus === 'WARNING') cardFrontDistMini.classList.add('card-warn');
    }
    if (targetFrontMini) {
      targetFrontMini.textContent = (vehicles && vehicles.front) ? `${vehicles.front.id} Ahead` : 'V-02 Ahead';
    }

    if (valRearDistMini) valRearDistMini.textContent = Math.round(actualRearDist);
    if (statusRearDistMini) {
      statusRearDistMini.textContent = rearStatus;
      statusRearDistMini.className = `badge-table tag-${rearStatus.toLowerCase()}`;
    }
    if (cardRearDistMini) {
      cardRearDistMini.className = 'dual-dist-card';
      if (rearStatus === 'CRITICAL' || rearStatus === 'DANGER') cardRearDistMini.classList.add('card-danger');
      else if (rearStatus === 'WARNING') cardRearDistMini.classList.add('card-warn');
    }
    if (targetRearMini) {
      targetRearMini.textContent = (vehicles && vehicles.rear) ? `${vehicles.rear.id} Behind` : 'V-03 Behind';
    }

    if (data && (data.emergencyBrakeActive || (speed === 0 && (status === 'CRITICAL' || data.collisionAvoidanceEngaged)))) {
      statSpeed.innerHTML = `<span style="color:#ef4444; font-weight:800;">0 km/h [EMERGENCY STOP]</span>`;
    } else {
      statSpeed.innerHTML = `<span style="color:#34d399; font-weight:700;">${Math.round(speed || 0)} km/h</span>`;
    }
    statZone.textContent = zone || 'Drift 4B';
    statTunnel.textContent = tunnel || 'T-02';

    // Obstacle bearing
    if (vehicles && vehicles.front && vehicles.front.status !== 'SAFE') {
      statObstacleBearing.textContent = 'Ahead (Front)';
    } else if (vehicles && vehicles.rear && vehicles.rear.status !== 'SAFE') {
      statObstacleBearing.textContent = 'Behind (Rear)';
    } else if (hazards && hazards.pothole && hazards.pothole.detected) {
      statObstacleBearing.textContent = 'Road Bedrock';
    } else {
      statObstacleBearing.textContent = 'None';
    }

    // 5. Multi-Vehicle Proximity Matrix Table
    if (vehicles) {
      updateFleetRow(fleetFrontDist, fleetFrontStatus, vehicles.front);
      updateFleetRow(fleetRearDist, fleetRearStatus, vehicles.rear);
      updateFleetRow(fleetLeftDist, fleetLeftStatus, vehicles.left);
      updateFleetRow(fleetRightDist, fleetRightStatus, vehicles.right);
    }

    // 6. Physical Hardware LED Indicators Twin
    updatePhysicalLeds(status, headlightActive);

    // 7. Sensor Data Panel
    sensorDistCm.textContent = Math.round(distance);
    sensorDistM.textContent = (distance / 100).toFixed(2);
    const distPct = Math.min(100, Math.round((distance / 400) * 100));
    sensorDistBar.style.width = `${distPct}%`;
    sensorDistBar.style.background = status === 'CRITICAL' ? 'var(--color-danger)' : (status === 'WARNING' ? 'var(--color-warn)' : 'var(--color-safe)');

    sensorLdrAdc.textContent = ldr;
    const lux = Math.round((ldr / 1023) * 500);
    sensorLdrLux.textContent = `${lux} Lux`;
    const ldrPct = Math.min(100, Math.round((ldr / 1023) * 100));
    if (!sensorLdrBar || !sensorLdrRating) return;
    sensorLdrBar.style.width = `${ldrPct}%`;
  
    if (ldr < 150) {
      sensorLdrRating.textContent = 'CRITICAL DARKNESS';
      sensorLdrRating.style.color = '#ef4444';
    } else if (ldr < 380) {
      sensorLdrRating.textContent = 'LOW LIGHT DRIFT';
      sensorLdrRating.style.color = '#f59e0b';
    } else {
      sensorLdrRating.textContent = 'NORMAL LIGHTING';
      sensorLdrRating.style.color = '#10b981';
    }

    sensorHeadlight.textContent = `HEADLIGHT: ${headlight || 'OFF'}`;
    sensorHeadlight.style.color = headlightActive ? '#38bdf8' : 'var(--text-dim)';
    lastSyncTime.textContent = new Date().toLocaleTimeString();

    // 8. Driver OLED 128x64 Micro-Display Twin
    oledDistText.textContent = `DIST: ${Math.round(distance)} cm`;
    oledActionText.textContent = safetyAction;
    oledStatusText.textContent = `ST: ${status}`;
    oledLightText.textContent = `LDR: ${ldr}`;

    // 9. Road & Terrain Hazards Table
    if (hazards) {
      updateHazardRow(hazardPotholeStatus, hazardPotholeAction, hazards.pothole);
      updateHazardRow(hazardEdgeStatus, hazardEdgeAction, hazards.roadEdge);
      updateHazardRow(hazardValleyStatus, hazardValleyAction, hazards.valley);
      updateHazardRow(hazardObstacleStatus, hazardObstacleAction, hazards.obstacle);
    }
    if (hazardTurnStatus && hazardTurnAction) {
      const geom = data.roadGeometry;
      if (geom && geom.type === 'LEFT_TURN') {
        hazardTurnStatus.textContent = 'LEFT TURN';
        hazardTurnStatus.className = 'badge-table tag-warning';
        hazardTurnAction.textContent = 'SPEED <15 KM/H // CURVE LEFT';
        hazardTurnAction.style.color = '#f59e0b';
      } else if (geom && geom.type === 'RIGHT_TURN') {
        hazardTurnStatus.textContent = 'RIGHT TURN';
        hazardTurnStatus.className = 'badge-table tag-warning';
        hazardTurnAction.textContent = 'SPEED <15 KM/H // CURVE RIGHT';
        hazardTurnAction.style.color = '#f59e0b';
      } else {
        hazardTurnStatus.textContent = 'STRAIGHT';
        hazardTurnStatus.className = 'badge-table tag-safe';
        hazardTurnAction.textContent = 'MAINTAIN COURSE';
        hazardTurnAction.style.color = 'var(--text-dim)';
      }
    }

    // 10. Environmental Monitoring
    if (environment) {
      const dustStr = `${Math.round(environment.dust)} mg/m³`;
      const smokeStr = `${Math.round(environment.smoke)} ppm`;
      envDustVal.textContent = dustStr;
      if (leftDustVal) leftDustVal.textContent = dustStr;
      envDustBadge.textContent = environment.dust > 100 ? 'CRITICAL' : (environment.dust > 40 ? 'WARNING' : 'NORMAL');
      envDustBadge.className = `env-status-badge tag-${envDustBadge.textContent.toLowerCase()}`;

      envSmokeVal.textContent = smokeStr;
      if (leftSmokeVal) leftSmokeVal.textContent = smokeStr;
      envSmokeBadge.textContent = environment.smoke > 80 ? 'CRITICAL' : (environment.smoke > 25 ? 'WARNING' : 'NORMAL');
      envSmokeBadge.className = `env-status-badge tag-${envSmokeBadge.textContent.toLowerCase()}`;

      envTempVal.textContent = `${environment.temperature.toFixed(1)} °C`;
      envHumidityVal.textContent = `${Math.round(environment.humidity)} %`;

      // Live Visibility Meter
      const visPct = environment.visibilityPct !== undefined ? environment.visibilityPct : 92;
      const visStat = environment.visibilityStatus || 'CLEAR';
      if (envVisVal) envVisVal.textContent = `${Math.round(visPct)} %`;
      if (envVisBadge) {
        envVisBadge.textContent = visStat;
        envVisBadge.className = `env-status-badge tag-${visStat.toLowerCase()}`;
      }
      if (envVisSub) {
        envVisSub.textContent = visStat === 'CRITICAL' ? 'SEVERE HAZE - STOP' : (visStat === 'LOW' ? 'REDUCE SPEED' : (visStat === 'MODERATE' ? 'Moderate Dust / Haze' : 'Tunnel Optics Normal'));
      }

      // Ventilation Status
      const ventOk = environment.ventilation !== undefined ? environment.ventilation : true;
      if (envVentBadge) {
        envVentBadge.textContent = ventOk ? 'NORMAL' : 'REDUCED';
        envVentBadge.className = `env-status-badge tag-${ventOk ? 'safe' : 'danger'}`;
      }
      if (envVentVal) {
        envVentVal.textContent = ventOk ? 'ACTIVE' : 'FAULT / REDUCED';
        envVentVal.style.color = ventOk ? '#34d399' : '#ef4444';
      }
      if (envVentSub) {
        envVentSub.textContent = ventOk ? 'Main Fan Shaft #3' : 'Reduced Airflow Flow';
      }
    }

    // 11. System Health Status Nodes
    if (system) {
      if (healthWifi) {
        healthWifi.textContent = system.wifi;
        healthWifi.className = system.wifi === 'CONNECTED' ? 'node-v node-active' : 'node-v node-offline';
      }
      if (healthUltrasonic) {
        healthUltrasonic.textContent = system.ultrasonic;
        healthUltrasonic.className = system.ultrasonic === 'ACTIVE' ? 'node-v node-active' : 'node-v node-offline';
      }
      if (healthLdr) {
        healthLdr.textContent = system.ldr;
        healthLdr.className = system.ldr === 'ACTIVE' ? 'node-v node-active' : 'node-v node-offline';
      }
    }

    // 12. Update Sliders if in Demo Auto Mode
    if (mode === 'AUTO') {
      sliderDistance.value = distance;
      valSliderDistance.textContent = `${Math.round(distance)} cm`;
      sliderLdr.value = ldr;
      valSliderLdr.textContent = `${ldr}`;
    }

    if (simPhaseBadge) {
      if (mode === 'COLLISION_SIM') {
        simPhaseBadge.textContent = simStatusMessage || 'COLLISION SIMULATION RUNNING';
        simPhaseBadge.style.color = collisionAvoidanceEngaged ? '#ef4444' : '#f59e0b';
      } else if (mode === 'AUTO') {
        simPhaseBadge.textContent = simStatusMessage || 'AUTO PATROL ACTIVE';
        simPhaseBadge.style.color = collisionAvoidanceEngaged ? '#ef4444' : 'var(--color-telemetry)';
      }
    }

    // 13. Visualizer Canvas, Strip Chart & Underground GPS Map
    visualizer.updateData(data);
    if (mineMap) mineMap.updateData(data);
    chart.pushPoint(distance, ldr);

    // Update Underground Mine GPS Telemetry Sidebar
    if (mineMap) {
      if (gpsValPos) gpsValPos.textContent = `X: ${Math.round(mineMap.positionMeters)}m, Y: -120m`;
      if (gpsValSector) gpsValSector.textContent = `${data.zone || 'Drift 4B'} // Haulage Face`;
      if (gpsValTunnel) gpsValTunnel.textContent = `Tunnel ${data.tunnel || 'T-02'} (Level -350m)`;
      if (gpsValHeading) gpsValHeading.textContent = mineMap.heading || '092° (EASTBOUND)';
      if (gpsValSpeed) gpsValSpeed.textContent = `${data.speed || 0} km/h`;
      if (gpsValDest) gpsValDest.textContent = `${mineMap.distToDest}m [Face #12]`;
    }

    if (data.trafficMode) {
      updateTrafficModeButtons(data.trafficMode);
    }

    // 14. Audible & Visual Buzzer Update (silent on safe, beep on warning, fast on danger)
    buzzer.updateState(status);

    if (visualBuzzerStatus && soundwaveBars) {
      if (operationalMode === 'LIVE') {
        if (status === 'CRITICAL' || status === 'DANGER') {
          visualBuzzerStatus.textContent = 'HARDWARE SIREN (GPIO 25)';
          visualBuzzerStatus.style.color = 'var(--color-danger)';
          soundwaveBars.className = 'soundwave-bars active-critical';
        } else if (status === 'WARNING') {
          visualBuzzerStatus.textContent = 'HARDWARE PULSE (GPIO 25)';
          visualBuzzerStatus.style.color = 'var(--color-warn)';
          soundwaveBars.className = 'soundwave-bars active-warn';
        } else {
          visualBuzzerStatus.textContent = 'STANDBY (SILENT)';
          visualBuzzerStatus.style.color = 'var(--text-dim)';
          soundwaveBars.className = 'soundwave-bars';
        }
      } else {
        // DEMO MODE
        if (!buzzer.isAudioEnabled) {
          visualBuzzerStatus.textContent = 'MUTED (WEB SIM)';
          visualBuzzerStatus.style.color = 'var(--text-dim)';
          soundwaveBars.className = 'soundwave-bars';
        } else if (status === 'CRITICAL' || status === 'DANGER') {
          visualBuzzerStatus.textContent = 'CRITICAL SIREN (880Hz)';
          visualBuzzerStatus.style.color = 'var(--color-danger)';
          soundwaveBars.className = 'soundwave-bars active-critical';
        } else if (status === 'WARNING') {
          visualBuzzerStatus.textContent = 'BEEP PULSE (1.2Hz)';
          visualBuzzerStatus.style.color = 'var(--color-warn)';
          soundwaveBars.className = 'soundwave-bars active-warn';
        } else {
          visualBuzzerStatus.textContent = 'STANDBY (SILENT)';
          visualBuzzerStatus.style.color = 'var(--text-dim)';
          soundwaveBars.className = 'soundwave-bars';
        }
      }
    }

    // 15. Auto-Log to Alert History Table
    logAlertEventIfNeeded(vehicleId, distance, status, safetyAction, alertText);
  }

  // --- Voice Alert Dispatcher ---
  let lastSpokenCategory = '';
  let lastSpokenTime = 0;

  function triggerVoiceAlert(status, headline, action, isCollisionAvoidance = false, data = null) {
    const now = Date.now();
    let textToSpeak = '';
    let category = status;
    let force = false;

    if (data && (data.emergencyBrakeActive || (status === 'CRITICAL' && data.speed === 0))) {
      textToSpeak = "Critical alert! High collision risk ahead! Emergency brake engaged! Vehicle stopped at 45 centimeters!";
      category = 'EMERGENCY_STOP';
      force = true;
    } else if (isCollisionAvoidance) {
      textToSpeak = "Collision avoided. Safety system engaged.";
      category = 'COLLISION_AVOIDED';
      force = true;
    } else if (data && data.mode === 'SCENARIO_FRONT' && data.speed > 0 && (status === 'DANGER' || status === 'CRITICAL')) {
      textToSpeak = "Danger! Rapid front vehicle approach! Collision alert active!";
      category = 'FRONT_DANGER_RUSH';
      force = true;
    } else if (data && data.isMultiVehicleConflict) {
      textToSpeak = "Critical alert. Vehicles detected ahead and behind. Stop immediately.";
      category = 'MULTI_VEHICLE';
      force = true;
    } else if (data && data.hazards && data.hazards.pothole && data.hazards.pothole.detected) {
      textToSpeak = "Road hazard ahead. Pothole detected.";
      category = 'POTHOLE';
      force = true;
    } else if (data && data.roadGeometry && data.roadGeometry.type === 'LEFT_TURN') {
      textToSpeak = "Left turn ahead.";
      category = 'LEFT_TURN';
    } else if (data && data.roadGeometry && data.roadGeometry.type === 'RIGHT_TURN') {
      textToSpeak = "Right turn ahead.";
      category = 'RIGHT_TURN';
    } else if (data && data.environment && data.environment.visibilityStatus === 'CRITICAL') {
      textToSpeak = "Critical alert. Visibility severely reduced. Stop immediately.";
      category = 'VIS_CRITICAL';
      force = true;
    } else if (data && data.environment && data.environment.visibilityStatus === 'LOW') {
      textToSpeak = "Warning. Low visibility. Reduce vehicle speed.";
      category = 'VIS_LOW';
    } else if ((data && data.primaryHazardVehicle === 'V-03') || (headline && headline.toLowerCase().includes('rear'))) {
      if (status === 'CRITICAL' || status === 'DANGER') {
        textToSpeak = "Critical alert. Rear collision risk. Stop immediately.";
        category = 'REAR_CRITICAL';
        force = true;
      } else if (status === 'WARNING') {
        textToSpeak = "Warning. Vehicle approaching from behind.";
        category = 'REAR_WARNING';
      }
    } else if ((data && data.primaryHazardVehicle === 'V-02') || (headline && (headline.toLowerCase().includes('ahead') || headline.toLowerCase().includes('front')))) {
      if (status === 'CRITICAL' || status === 'DANGER') {
        textToSpeak = "Critical alert. Vehicle too close ahead. Stop immediately.";
        category = 'FRONT_CRITICAL';
        force = true;
      } else if (status === 'WARNING') {
        textToSpeak = "Warning. Vehicle ahead is approaching.";
        category = 'FRONT_WARNING';
      }
    } else if (status === 'CRITICAL' || status === 'DANGER') {
      textToSpeak = "Critical alert. Collision imminent. Stop immediately.";
      category = 'CRITICAL';
      force = true;
    } else if (status === 'WARNING') {
      textToSpeak = `Warning: ${headline}. Instruction: ${action}.`;
      category = 'WARNING';
    } else if (status === 'SAFE') {
      textToSpeak = "System normal. Road clear.";
      category = 'SAFE';
    }

    if (textToSpeak) {
      if (category !== lastSpokenCategory || (now - lastSpokenTime) > 7000 || force) {
        lastSpokenCategory = category;
        lastSpokenTime = now;
        voice.speak(textToSpeak, status, force);
      }
    }
  }

  // --- Fleet Matrix Helper ---
  function updateFleetRow(distEl, statusEl, vData) {
    if (!vData || !distEl || !statusEl) return;
    distEl.textContent = `${Math.round(vData.distance)} cm`;
    statusEl.textContent = vData.status;
    statusEl.className = `badge-table tag-${vData.status.toLowerCase()}`;
  }

  // --- Hazard Row Helper ---
  function updateHazardRow(statusEl, actionEl, hazard) {
    if (!statusEl || !actionEl || !hazard) return;
    if (hazard.detected) {
      statusEl.textContent = hazard.severity;
      statusEl.className = `badge-table tag-${hazard.severity.toLowerCase()}`;
      actionEl.textContent = hazard.action;
      actionEl.style.color = (hazard.severity === 'CRITICAL') ? '#ef4444' : '#f59e0b';
    } else {
      statusEl.textContent = 'CLEAR';
      statusEl.className = 'badge-table tag-safe';
      actionEl.textContent = 'NONE';
      actionEl.style.color = 'var(--text-dim)';
    }
  }

  // --- Physical LEDs Helper ---
  function updatePhysicalLeds(status, headlightActive) {
    ledGreen.className = 'led-lens';
    ledYellow.className = 'led-lens';
    ledRed.className = 'led-lens';
    ledHeadlight.className = 'led-lens';

    if (status === 'SAFE') {
      ledGreen.classList.add('active-green');
    } else if (status === 'WARNING') {
      ledYellow.classList.add('active-yellow');
    } else {
      // CRITICAL / DANGER
      ledRed.classList.add('active-red');
    }

    if (headlightActive) {
      ledHeadlight.classList.add('active-headlight');
    }
  }

  // --- Alert History Logger ---
  function logAlertEventIfNeeded(vehicleId, distance, status, action, headline) {
    const now = Date.now();
    const isStatusChanged = (status !== lastLoggedAlert);
    const isTimedInterval = (now - lastLoggedTime) > 6000;

    if (isStatusChanged || (status !== 'SAFE' && isTimedInterval)) {
      lastLoggedAlert = status;
      lastLoggedTime = now;

      // Increment stats
      dailyStats.totalAlerts++;
      if (status === 'WARNING') dailyStats.warnings++;
      if (status === 'CRITICAL') dailyStats.critical++;
      updateStatsDisplay();

      const logEntry = {
        time: new Date().toLocaleTimeString(),
        vehicle: vehicleId,
        alert: headline,
        distance: `${Math.round(distance)} cm`,
        severity: status,
        action: action,
        status: currentAlertAcknowledged ? 'Acknowledged' : 'Active'
      };

      alertHistory.unshift(logEntry);
      if (alertHistory.length > 35) alertHistory.pop();
      renderHistoryTable();
    }
  }

  function updateStatsDisplay() {
    if (statTotalAlerts) statTotalAlerts.textContent = dailyStats.totalAlerts;
    if (statWarnings) statWarnings.textContent = dailyStats.warnings;
    if (statCritical) statCritical.textContent = dailyStats.critical;
    if (statVehicles) statVehicles.textContent = dailyStats.vehiclesDetected;
    if (statPotholes) statPotholes.textContent = dailyStats.potholes;
    if (statObstacles) statObstacles.textContent = dailyStats.obstacles;
    if (statLowLight) statLowLight.textContent = dailyStats.lowLightEvents;
  }
  updateStatsDisplay();

  // --- Render History Table ---
  function renderHistoryTable() {
    if (!historyTableBody) return;

    const filtered = alertHistory.filter(item => {
      if (currentFilter === 'ALL') return true;
      if (currentFilter === 'ACKNOWLEDGED') return item.status === 'Acknowledged';
      return item.severity === currentFilter;
    });

    historyTableBody.innerHTML = '';

    if (filtered.length === 0) {
      historyTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:16px; color:var(--text-dim);">No alerts matching filter "${currentFilter}"</td></tr>`;
      return;
    }

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      const badgeClass = item.severity === 'SAFE' ? 'tag-safe' : (item.severity === 'WARNING' ? 'tag-warning' : 'tag-danger');

      tr.innerHTML = `
        <td>${item.time}</td>
        <td style="color:#fff; font-weight:700;">${item.vehicle}</td>
        <td>${item.alert}</td>
        <td>${item.distance}</td>
        <td><span class="badge-table ${badgeClass}">${item.severity}</span></td>
        <td style="font-weight:700; color:${item.action === 'STOP' ? '#ff4d4d' : (item.action.includes('MOVE') || item.action === 'SLOW DOWN' ? '#fbbf24' : '#34d399')}">${item.action}</td>
        <td><span style="font-size:0.7rem; color:${item.status === 'Acknowledged' ? '#34d399' : '#f59e0b'}">${item.status}</span></td>
      `;
      historyTableBody.appendChild(tr);
    });
  }

  // Filter Buttons
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      renderHistoryTable();
    });
  });

  // Clear Logs
  if (btnClearLogs) {
    btnClearLogs.addEventListener('click', () => {
      alertHistory = [];
      renderHistoryTable();
    });
  }

  // Export CSV
  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', () => {
      if (alertHistory.length === 0) {
        alert("No logs to export!");
        return;
      }
      let csv = "Time,Vehicle,Alert,Distance,Severity,Action,Status\n";
      alertHistory.forEach(row => {
        csv += `"${row.time}","${row.vehicle}","${row.alert}","${row.distance}","${row.severity}","${row.action}","${row.status}"\n`;
      });

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mine_safety_blackbox_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Initial table render
  renderHistoryTable();
});
