/**
 * Comprehensive Multi-Vehicle Kinematics & Underground Mine Simulation Engine
 * Smart Mine Vehicle Safety System (SMVSS) - SIH Industrial Prototype
 * 
 * - SAME ROAD DIRECTION: All vehicles on Drift 4B travel in the SAME forward direction (Eastbound ->)
 * - V-01 (Monitored), V-02 (Front Ahead), V-03 (Rear Behind)
 * - 2-Vehicle Mode default (V-01 & V-02) with "Add Rear Vehicle" and "Add Fleet Traffic"
 * - Dynamic Front Approach: 320 -> 280 -> 240 -> 200 -> 180 -> 150 -> 130 -> 100 -> 80 -> 68 -> 45 cm
 * - Dynamic Rear Approach: 350 -> 300 -> 250 -> 200 -> 150 -> 120 -> 100 -> 80 -> 60 cm
 * - Zero vehicle overlap with calibrated safety corridor and automatic avoidance halt
 * - Road Turnings: Straight, Left Turn, Right Turn with curvature tracking
 * - Terrain Hazards: Potholes, uneven bedrock, road edges
 * - Dust, Smoke, Air-Visibility & Ventilation Physics
 * - Full Mine Safety Choreographed Demo
 */
class SimulationEngine {
  constructor(onUpdateCallback) {
    this.onUpdate = onUpdateCallback;
    this.mode = 'AUTO'; // 'AUTO', 'MANUAL', 'COLLISION_SIM', 'SCENARIO_FRONT', 'SCENARIO_REAR', 'SCENARIO_FULL', 'SCENARIO_POTHOLE', 'SCENARIO_TURN', 'SCENARIO_SMOKE'
    this.isPlaying = true;
    this.timerId = null;
    this.tickIntervalMs = 40; // 25 Hz physics tick for ultra-smooth 60 FPS visual interpolation

    // Traffic mode: 'TWO_VEHICLE' (default, V-01 & V-02), 'THREE_VEHICLE' (+ V-03), 'FLEET' (+ V-04, V-05)
    this.trafficMode = 'TWO_VEHICLE';

    // Headlight configuration
    this.ldrThreshold = 350;
    this.headlightMode = 'AUTO'; // 'AUTO', 'ON', 'OFF'

    // Core monitored vehicle profile
    this.vehicleId = 'V-01';
    this.speed = 18; // km/h (Monitored vehicle speed)
    this.zone = 'Drift 4B';
    this.tunnel = 'T-02';
    this.sector = 'Active Sector 12';
    this.worldDistance = 482; // meters along haulage road

    // Simulation physical coordinate system (in centimeters along tunnel axis)
    this.vehicleLength = 180; // cm

    // Multi-vehicle fleet model with physical position coordinates
    // IMPORTANT: ALL primary road vehicles travel in the SAME forward direction: direction = 1 (EAST ->)
    this.vehicles = {
      v01: {
        id: 'V-01',
        road: 'primary',
        role: 'MONITORED',
        x: 1000.0,
        speed: 18.0,
        direction: 1, // FORWARD (EAST ->)
        length: 180,
        status: 'SAFE'
      },
      front: {
        id: 'V-02',
        road: 'primary',
        position: 'FRONT',
        x: 1500.0, // 1000 (v01.x) + 180 (length) + 320 (gap) = 1500 cm
        speed: 18.0,
        direction: 1, // FORWARD (EAST ->) - SAME DIRECTION!
        length: 180,
        distance: 320.0,
        status: 'SAFE',
        active: true
      },
      rear: {
        id: 'V-03',
        road: 'primary',
        position: 'REAR',
        x: 470.0, // 1000 (v01.x) - 180 (length) - 350 (gap) = 470 cm
        speed: 18.0,
        direction: 1, // FORWARD (EAST ->) - SAME DIRECTION!
        length: 180,
        distance: 350.0,
        status: 'SAFE',
        active: false // Inactive in default 2-vehicle mode
      },
      left: {
        id: 'V-04',
        road: 'secondary', // Secondary parallel road (Bypass Drift 4A)
        position: 'SECONDARY_EAST',
        x: 320.0,
        speed: 22.0,
        direction: 1,
        length: 160,
        distance: 380.0,
        status: 'SAFE',
        active: false // Inactive in default 2-vehicle mode
      },
      right: {
        id: 'V-05',
        road: 'secondary', // Secondary parallel road (Bypass Drift 4A)
        position: 'SECONDARY_WEST',
        x: 1450.0,
        speed: 17.0,
        direction: 1,
        length: 150,
        distance: 400.0,
        status: 'SAFE',
        active: false // Inactive in default 2-vehicle mode
      }
    };

    // Road Geometry & Turnings
    this.roadGeometry = {
      type: 'STRAIGHT', // 'STRAIGHT', 'LEFT_TURN', 'RIGHT_TURN'
      turnAngle: 0,     // degrees of visual curvature
      turnProgress: 0.0,
      label: 'STRAIGHT HAULAGE DRIFT'
    };

    // Environmental Telemetry & Air Visibility
    this.environment = {
      dust: 22,          // mg/m³ (Normal: < 40)
      smoke: 11,         // ppm (Normal: < 25)
      temperature: 28.6, // °C
      humidity: 58       // %
    };

    this.dustSetting = 'LOW';      // 'LOW', 'MEDIUM', 'HIGH'
    this.smokeSetting = 'CLEAR';   // 'CLEAR', 'MODERATE', 'HEAVY'
    this.ventilation = 'NORMAL';   // 'NORMAL', 'REDUCED'
    this.visibilityPct = 98;       // 0 to 100%
    this.visibilityStatus = 'CLEAR'; // 'CLEAR', 'MODERATE', 'LOW', 'CRITICAL'

    // Road & Terrain Hazards
    this.hazards = {
      pothole: { detected: false, distance: 300, severity: 'NONE', action: 'NONE', label: '🕳️ POTHOLE' },
      unevenRoad: { detected: false, severity: 'NONE', action: 'NONE', label: '〰️ UNEVEN BEDROCK' },
      roadEdge: { detected: false, severity: 'NONE', action: 'NONE', label: '⚠️ ROAD EDGE' },
      valley: { detected: false, severity: 'NONE', action: 'NONE', label: '⛔ VALLEY DROP' },
      obstacle: { detected: false, severity: 'NONE', action: 'NONE', label: '🪨 OBSTACLE' }
    };

    // Sensor & System Health
    this.system = {
      esp32: 'CONNECTED',
      wifi: 'CONNECTED',
      internet: 'ONLINE',
      ultrasonic: 'ACTIVE',
      ldr: 'ACTIVE',
      oled: 'ACTIVE',
      buzzer: 'ACTIVE',
      leds: 'ACTIVE',
      headlight: 'ACTIVE'
    };

    // Distances and light sensor values
    this.distance = 320.0;
    this.rearDistance = 350.0;
    this.ldr = 620;

    // Automated Collision Avoidance State
    this.collisionAvoidanceEngaged = false;
    this.collisionAvoidedMessage = false;
    this.emergencyBrakeActive = false;
    this.simStatusMessage = 'NORMAL PATROL: SAFE ROAD CLEARANCE';

    // Scenario Timers & States
    this.scenarioTime = 0.0;
    this.fullDemoStage = 0;
    this.fullDemoTime = 0.0;

    // Continuous scenario progression phases (AUTO mode)
    this.autoPhase = 0;
    this.phaseTime = 0.0;
    this.phaseDuration = [6.0, 5.0, 4.0, 3.5, 4.5, 4.0, 4.5, 4.0, 4.0];

    this.start();
  }

  start() {
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this.tick(), this.tickIntervalMs);
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  play() {
    this.isPlaying = true;
    this.dispatchUpdate();
  }

  pause() {
    this.isPlaying = false;
    this.dispatchUpdate();
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    this.dispatchUpdate();
    return this.isPlaying;
  }

  reset() {
    this.autoPhase = 0;
    this.phaseTime = 0.0;
    this.mode = 'AUTO';
    this.collisionAvoidanceEngaged = false;
    this.collisionAvoidedMessage = false;
    this.emergencyBrakeActive = false;
    this.simStatusMessage = 'NORMAL PATROL: SAFE DISTANCE MAINTAINED';

    // Reset vehicle physical positions
    this.setFrontDistance(320.0);
    this.setRearDistance(350.0);
    this.vehicles.left.distance = 380.0;
    this.vehicles.right.distance = 400.0;

    this.speed = 18;
    this.ldr = 620;
    this.resetHazards();
    this.roadGeometry = { type: 'STRAIGHT', turnAngle: 0, turnProgress: 0, label: 'STRAIGHT HAULAGE DRIFT' };

    this.dustSetting = 'LOW';
    this.smokeSetting = 'CLEAR';
    this.ventilation = 'NORMAL';
    this.environment.dust = 22;
    this.environment.smoke = 11;
    this.updateAirVisibility();

    this.system.esp32 = 'CONNECTED';
    this.system.wifi = 'CONNECTED';
    this.system.internet = 'ONLINE';
    this.isPlaying = true;
    this.dispatchUpdate();
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'AUTO') {
      this.collisionAvoidanceEngaged = false;
      this.emergencyBrakeActive = false;
      if (this.speed === 0) this.speed = 18;
      this.isPlaying = true;
    }
  }

  setTrafficMode(mode) {
    this.trafficMode = mode;
    if (mode === 'TWO_VEHICLE') {
      this.vehicles.front.active = true;
      this.vehicles.rear.active = false;
      this.vehicles.left.active = false;
      this.vehicles.right.active = false;
      this.simStatusMessage = 'TRAFFIC MODE: 2-VEHICLE PRIMARY DEMO';
    } else if (mode === 'THREE_VEHICLE') {
      this.vehicles.front.active = true;
      this.vehicles.rear.active = true;
      this.vehicles.left.active = false;
      this.vehicles.right.active = false;
      this.simStatusMessage = 'TRAFFIC MODE: 3-VEHICLE CORRIDOR (FRONT & REAR)';
    } else if (mode === 'FLEET') {
      this.vehicles.front.active = true;
      this.vehicles.rear.active = true;
      this.vehicles.left.active = true;
      this.vehicles.right.active = true;
      this.simStatusMessage = 'TRAFFIC MODE: MULTI-VEHICLE MINE FLEET (DRIFT 4A & 4B)';
    }
    this.dispatchUpdate();
  }

  setHeadlightMode(mode) {
    this.headlightMode = mode;
    this.dispatchUpdate();
  }

  setLdrThreshold(thresh) {
    this.ldrThreshold = parseInt(thresh, 10);
    this.dispatchUpdate();
  }

  setManualDistance(dist) {
    this.mode = 'MANUAL';
    const d = parseFloat(dist);
    this.setFrontDistance(d);
    if (d <= 50.0) {
      this.speed = 0;
      this.emergencyBrakeActive = true;
      this.collisionAvoidanceEngaged = true;
      this.simStatusMessage = `MANUAL OVERRIDE: CRITICAL DISTANCE (${Math.round(d)} cm) — EMERGENCY BRAKE ENGAGED`;
    } else {
      if (this.emergencyBrakeActive) {
        this.emergencyBrakeActive = false;
        this.collisionAvoidanceEngaged = false;
        this.speed = 18;
      }
      this.simStatusMessage = `MANUAL OVERRIDE: DISTANCE ${Math.round(d)} cm`;
    }
    this.dispatchUpdate();
  }

  setManualLdr(ldrVal) {
    this.mode = 'MANUAL';
    this.ldr = parseInt(ldrVal, 10);
    this.dispatchUpdate();
  }

  /**
   * Helper to set physical positions derived from exact distances
   * Both vehicles travel in the SAME forward direction (v01 -> vFront)
   */
  setFrontDistance(distCm) {
    const v01 = this.vehicles.v01;
    this.vehicles.front.x = v01.x + this.vehicleLength + distCm;
    this.updatePhysicalDistances();
  }

  setRearDistance(distCm) {
    const v01 = this.vehicles.v01;
    this.vehicles.rear.x = v01.x - this.vehicleLength - distCm;
    this.updatePhysicalDistances();
  }

  /**
   * Recomputes real distances directly from physical simulated coordinates
   */
  updatePhysicalDistances() {
    const v01 = this.vehicles.v01;
    const front = this.vehicles.front;
    const rear = this.vehicles.rear;

    // Front Distance = (Front Vehicle Rear Bumper) - (V-01 Front Bumper)
    const frontGap = Math.max(0, front.x - (v01.x + this.vehicleLength));
    front.distance = Math.round(frontGap * 10) / 10;
    this.distance = front.distance;

    // Rear Distance = (V-01 Rear Bumper) - (Rear Vehicle Front Bumper)
    const rearGap = Math.max(0, v01.x - (rear.x + this.vehicleLength));
    rear.distance = Math.round(rearGap * 10) / 10;
    this.rearDistance = rear.distance;
  }

  // --- DUST, SMOKE & VENTILATION CONTROLS ---

  setDustLevel(level) {
    this.dustSetting = level;
    if (level === 'LOW') this.environment.dust = 22;
    else if (level === 'MEDIUM') this.environment.dust = 65;
    else if (level === 'HIGH') this.environment.dust = 135;
    this.updateAirVisibility();
    this.dispatchUpdate();
  }

  setSmokeLevel(level) {
    this.smokeSetting = level;
    if (level === 'CLEAR') this.environment.smoke = 11;
    else if (level === 'MODERATE') this.environment.smoke = 45;
    else if (level === 'HEAVY') this.environment.smoke = 95;
    this.updateAirVisibility();
    this.dispatchUpdate();
  }

  setVentilation(status) {
    this.ventilation = status;
    this.updateAirVisibility();
    this.dispatchUpdate();
  }

  updateAirVisibility() {
    // Air visibility percentage calculated from dust, smoke and ventilation
    let penalty = (this.environment.dust / 160) * 45 + (this.environment.smoke / 120) * 45;
    if (this.ventilation === 'REDUCED') {
      penalty *= 1.35;
    }
    const vis = Math.max(10, Math.min(100, Math.round(100 - penalty)));
    this.visibilityPct = vis;

    if (vis > 80) {
      this.visibilityStatus = 'CLEAR';
    } else if (vis > 55) {
      this.visibilityStatus = 'MODERATE';
    } else if (vis > 28) {
      this.visibilityStatus = 'LOW';
    } else {
      this.visibilityStatus = 'CRITICAL';
    }
  }

  // --- SCENARIO TRIGGERS ---

  startFrontApproachScenario() {
    this.mode = 'SCENARIO_FRONT';
    this.scenarioTime = 0.0;
    this.collisionAvoidanceEngaged = false;
    this.collisionAvoidedMessage = false;
    this.emergencyBrakeActive = false;
    this.setFrontDistance(320.0);
    this.setRearDistance(350.0);
    this.vehicles.rear.active = false; // keep clean 2-vehicle focus
    this.speed = 22; // Monitored vehicle driving forward at 22 km/h
    this.isPlaying = true;
    this.simStatusMessage = '💥 FRONT RUSH SCENARIO: V-01 DRIVING FORWARD (22 KM/H) // V-02 AHEAD';
    this.dispatchUpdate();
  }

  startRearApproachScenario() {
    this.mode = 'SCENARIO_REAR';
    this.scenarioTime = 0.0;
    this.collisionAvoidanceEngaged = false;
    this.collisionAvoidedMessage = false;
    this.emergencyBrakeActive = false;
    this.setFrontDistance(320.0);
    this.setRearDistance(350.0);
    this.vehicles.rear.active = true;
    this.speed = 18;
    this.isPlaying = true;
    this.simStatusMessage = 'SCENARIO: REAR VEHICLE (V-03) APPROACHING FROM BEHIND';
    this.dispatchUpdate();
  }

  startPotholeScenario() {
    this.mode = 'SCENARIO_POTHOLE';
    this.scenarioTime = 0.0;
    this.resetHazards();
    this.hazards.pothole = { detected: true, distance: 45, severity: 'WARNING', action: 'SLOW DOWN', label: '🕳️ POTHOLE' };
    this.speed = 8;
    this.isPlaying = true;
    this.simStatusMessage = 'SCENARIO: ROADBED POTHOLE DETECTED — SPEED REDUCED';
    this.dispatchUpdate();
  }

  startTurningScenario() {
    this.mode = 'SCENARIO_TURN';
    this.scenarioTime = 0.0;
    this.roadGeometry = { type: 'LEFT_TURN', turnAngle: -18, turnProgress: 0.5, label: 'LEFT TURN AHEAD // SHARP CURVE' };
    this.speed = 12;
    this.isPlaying = true;
    this.simStatusMessage = 'SCENARIO: MINE ROAD TURNING AHEAD (LEFT DRIFT)';
    this.dispatchUpdate();
  }

  startLowLightScenario() {
    this.mode = 'SCENARIO_LOWLIGHT';
    this.scenarioTime = 0.0;
    this.ldr = 70;
    this.speed = 16;
    this.isPlaying = true;
    this.simStatusMessage = 'SCENARIO: UNLIT SHAFT — AUTOMATIC HEADLIGHTS ACTIVATED';
    this.dispatchUpdate();
  }

  startSmokeScenario() {
    this.mode = 'SCENARIO_SMOKE';
    this.scenarioTime = 0.0;
    this.setSmokeLevel('HEAVY');
    this.setDustLevel('MEDIUM');
    this.setVentilation('REDUCED');
    this.isPlaying = true;
    this.simStatusMessage = 'SCENARIO: SMOKE & DUST HAZARD — VISIBILITY REDUCED';
    this.dispatchUpdate();
  }

  startCollisionSimulation() {
    this.mode = 'COLLISION_SIM';
    this.scenarioTime = 0.0;
    this.collisionAvoidanceEngaged = false;
    this.collisionAvoidedMessage = false;
    this.emergencyBrakeActive = false;
    this.isPlaying = true;
    this.resetHazards();
    this.setFrontDistance(320.0);
    this.setRearDistance(350.0);
    this.speed = 22; // Monitored vehicle driving forward at 22 km/h
    this.simStatusMessage = '💥 COLLISION APPROACH SCENARIO: V-01 DRIVING FORWARD (22 KM/H)';
    this.dispatchUpdate();
  }

  startFullSafetyDemo() {
    this.mode = 'SCENARIO_FULL';
    this.fullDemoStage = 0;
    this.fullDemoTime = 0.0;
    this.isPlaying = true;
    this.reset();
    this.vehicles.rear.active = true;
    this.simStatusMessage = '💥 FULL MINE SAFETY DEMO: STAGE 1 — NORMAL DRIFT PATROL';
    this.dispatchUpdate();
  }

  resetHazards() {
    this.hazards.pothole = { detected: false, distance: 300, severity: 'NONE', action: 'NONE', label: '🕳️ POTHOLE' };
    this.hazards.unevenRoad = { detected: false, severity: 'NONE', action: 'NONE', label: '〰️ UNEVEN BEDROCK' };
    this.hazards.roadEdge = { detected: false, severity: 'NONE', action: 'NONE', label: '⚠️ ROAD EDGE' };
    this.hazards.valley = { detected: false, severity: 'NONE', action: 'NONE', label: '⛔ VALLEY DROP' };
    this.hazards.obstacle = { detected: false, severity: 'NONE', action: 'NONE', label: '🪨 OBSTACLE' };
  }

  /**
   * Main Simulation Engine Tick (25 Hz)
   */
  tick() {
    if (!this.isPlaying) return;
    const dt = this.tickIntervalMs / 1000.0;

    // Advance world distance traveled
    if (this.speed > 0) {
      this.worldDistance += (this.speed / 3600.0) * 1000 * dt;
    }

    // Secondary bypass road movement
    this.updateSecondaryRoadVehicles(dt);

    // Dispatch by active mode
    if (this.mode === 'COLLISION_SIM') {
      this.advanceCollisionSimulation(dt);
    } else if (this.mode === 'SCENARIO_FRONT') {
      this.advanceFrontScenario(dt);
    } else if (this.mode === 'SCENARIO_REAR') {
      this.advanceRearScenario(dt);
    } else if (this.mode === 'SCENARIO_FULL') {
      this.advanceFullSafetyDemo(dt);
    } else if (this.mode === 'AUTO') {
      this.advanceContinuousAutoCycle(dt);
    } else if (this.mode === 'SCENARIO_POTHOLE') {
      this.scenarioTime += dt;
      if (this.scenarioTime > 8.0) this.reset();
      else this.dispatchUpdate();
    } else if (this.mode === 'SCENARIO_TURN') {
      this.scenarioTime += dt;
      if (this.scenarioTime > 8.0) this.reset();
      else this.dispatchUpdate();
    } else if (this.mode === 'SCENARIO_SMOKE') {
      this.scenarioTime += dt;
      if (this.scenarioTime > 10.0) this.reset();
      else this.dispatchUpdate();
    } else {
      // Manual mode micro-jitter
      const jitter = (Math.random() - 0.5) * 0.2;
      this.setFrontDistance(Math.max(15.0, Math.min(400.0, this.distance + jitter)));
      this.dispatchUpdate();
    }
  }

  updateSecondaryRoadVehicles(dt) {
    const v04 = this.vehicles.left;
    const v05 = this.vehicles.right;

    if (v04.active) {
      v04.x += (v04.speed * 2.5) * dt;
      if (v04.x > 1800) v04.x = 200;
    }
    if (v05.active) {
      v05.x += (v05.speed * 2.2) * dt;
      if (v05.x > 1800) v05.x = 200;
    }
  }

  /**
   * Dedicated Controlled Collision Simulation Mode ("SIMULATE COLLISION" button)
   * Progressive distance reduction:
   * 320 -> 280 -> 240 -> 200 -> 180 -> 150 -> 130 -> 100 -> 80 -> 68 -> 45 cm
   * Both vehicles travel FORWARD in SAME lane direction!
   * Monitored vehicle V-01 drives forward (22 km/h), vehicle ahead closes in rapidly.
   * At High Risk (45 cm): Automatic Emergency Brake engages, car stops immediately (0 km/h)!
   */
  advanceCollisionSimulation(dt) {
    this.scenarioTime += dt;
    const t = this.scenarioTime;

    if (t <= 2.2) {
      // STAGE 1: SAFE -> WARNING (320 cm -> 180 cm) — V-01 actively driving forward!
      const p = t / 2.2;
      const frontDist = 320.0 - p * (320.0 - 180.0);
      const rearDist  = 350.0 - p * (350.0 - 180.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = 22; // V-01 driving forward along the mine haulage drift!
      this.emergencyBrakeActive = false;
      this.collisionAvoidanceEngaged = false;
      this.simStatusMessage = `STAGE 1: FORWARD DRIVE (22 KM/H) — CLOSING ON V-02 (${Math.round(frontDist)} cm)`;
    } else if (t <= 4.6) {
      // STAGE 2: WARNING -> DANGER (180 cm -> 85 cm) — Collision alert active!
      const p = (t - 2.2) / 2.4;
      const frontDist = 180.0 - p * (180.0 - 85.0);
      const rearDist  = 180.0 - p * (180.0 - 85.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = 20; // Continuing forward motion while collision hazard builds
      this.simStatusMessage = `STAGE 2: RAPID APPROACH — COLLISION ALERT ACTIVE (${Math.round(frontDist)} cm)`;
    } else if (t <= 6.2) {
      // STAGE 3: DANGER -> HIGH RISK IMMINENT (85 cm -> 45 cm)
      const p = (t - 4.6) / 1.6;
      const frontDist = 85.0 - p * (85.0 - 45.0);
      const rearDist  = 85.0 - p * (85.0 - 45.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = Math.max(0, 16 - p * 16);
      this.simStatusMessage = `STAGE 3: HIGH RISK IMMINENT — EMERGENCY BRAKE TRIGGERING (${Math.round(frontDist)} cm)`;
    } else {
      // STAGE 4: HIGH RISK REACHED — CAR EMERGENCY BRAKE ENGAGED (0 KM/H FULL STOP)!
      this.setFrontDistance(45.0);
      this.setRearDistance(45.0);
      this.speed = 0; // FULL STOP!
      this.emergencyBrakeActive = true;
      this.collisionAvoidanceEngaged = true;
      this.collisionAvoidedMessage = true;
      this.simStatusMessage = '🛑 HIGH RISK DETECTED — CAR EMERGENCY STOPPED AT 45 CM (0 KM/H)';

      if (t >= 13.5) {
        this.reset();
        return;
      }
    }

    this.dispatchUpdate();
  }

  /**
   * Front Vehicle Approach & Collision Rush Scenario:
   * 1. Our vehicle V-01 actively drives forward along the haulage drift (speed = 22 km/h).
   * 2. V-02 ahead suddenly slows / rushes into V-01's corridor (distance shrinks: 320 -> 240 -> 160 -> 90 -> 45 cm).
   * 3. Collision warning alarms and voice announcements trigger.
   * 4. At 45 cm (High Risk), V-01 Automatic Emergency Brake (AEB) engages:
   *    - V-01 comes to a full stop: speed = 0 km/h.
   *    - Red brake lights flare, skid marks burn into pavement, collision avoidance engages.
   *    - Safety action displays STOP (EMERGENCY BRAKE ACTIVE).
   *    - Safe 26px bumper cushion preserved (zero collision).
   */
  advanceFrontScenario(dt) {
    this.scenarioTime += dt;
    const t = this.scenarioTime;

    if (t <= 2.0) {
      // Stage 1: Cruising forward (320 cm -> 250 cm, Safe)
      const p = t / 2.0;
      const frontDist = 320.0 - p * (320.0 - 250.0);
      this.setFrontDistance(frontDist);
      this.speed = 22; // Our vehicle goes forward at 22 km/h!
      this.emergencyBrakeActive = false;
      this.collisionAvoidanceEngaged = false;
      this.simStatusMessage = `FORWARD CRUISE: V-01 DRIVING FORWARD (22 KM/H) // V-02 DISTANCE ${Math.round(frontDist)} cm`;
    } else if (t <= 4.2) {
      // Stage 2: Front Vehicle Rushes / Decelerates Rapidly (250 cm -> 140 cm, Warning)
      const p = (t - 2.0) / 2.2;
      const frontDist = 250.0 - p * (250.0 - 140.0);
      this.setFrontDistance(frontDist);
      this.speed = 21; // Continuing forward while gap rapidly collapses!
      this.simStatusMessage = `⚠️ COLLISION RISK: V-02 RUSHING AHEAD — DISTANCE ${Math.round(frontDist)} cm`;
    } else if (t <= 6.0) {
      // Stage 3: Imminent Threat (140 cm -> 45 cm, Danger -> High Risk)
      const p = (t - 4.2) / 1.8;
      const frontDist = 140.0 - p * (140.0 - 45.0);
      this.setFrontDistance(frontDist);
      this.speed = Math.max(8, 20 - p * 12);
      this.simStatusMessage = `🚨 COLLISION IMMINENT: RAPID APPROACH — DISTANCE ${Math.round(frontDist)} cm`;
    } else {
      // Stage 4: High Risk Reached — CAR EMERGENCY STOPS (0 km/h)!
      this.setFrontDistance(45.0);
      this.speed = 0; // FULL STOP
      this.emergencyBrakeActive = true;
      this.collisionAvoidanceEngaged = true;
      this.collisionAvoidedMessage = true;
      this.simStatusMessage = '🛑 HIGH RISK DETECTED — CAR EMERGENCY STOPPED AT 45 CM (0 KM/H)';
      if (t >= 12.0) {
        this.reset();
        return;
      }
    }
    this.dispatchUpdate();
  }

  /**
   * Rear Vehicle Approach Scenario (V-03 closes from behind)
   * 350 -> 300 -> 250 -> 200 -> 150 -> 120 -> 100 -> 80 -> 60 cm
   * V-03 travels forward in same lane direction!
   */
  advanceRearScenario(dt) {
    this.scenarioTime += dt;
    const t = this.scenarioTime;

    if (t <= 6.0) {
      const p = t / 6.0;
      const rearDist = 350.0 - p * (350.0 - 60.0);
      this.setRearDistance(rearDist);
      this.simStatusMessage = `REAR APPROACH: V-03 DISTANCE ${Math.round(rearDist)} cm (TAILGATING)`;
    } else {
      this.setRearDistance(60.0);
      this.simStatusMessage = 'REAR VEHICLE TOO CLOSE — COLLISION RISK FROM BEHIND';
      if (t >= 11.0) {
        this.reset();
        return;
      }
    }
    this.dispatchUpdate();
  }

  /**
   * Choreographed FULL MINE SAFETY DEMO:
   * 1. Normal driving with dust trails (SAFE, 18 km/h)
   * 2. Turn ahead ("LEFT TURN AHEAD", road bends)
   * 3. Pothole detected ("ROAD HAZARD AHEAD", slows down)
   * 4. Low light shaft (LDR plunges, headlights ON)
   * 5. Smoke & dust event (visibility drops, warning)
   * 6. Front vehicle closes (320 -> 180 -> 90 -> 45 cm)
   * 7. Rear vehicle closes in (350 -> 90 -> 60 cm)
   * 8. Critical alert! Emergency stop engaged at 45 cm
   * 9. Collision avoided, safety system engaged
   * 10. Ventilation clears smoke, visibility returns to normal.
   */
  advanceFullSafetyDemo(dt) {
    this.fullDemoTime += dt;
    const t = this.fullDemoTime;

    if (t < 4.0) {
      // Stage 1: Normal Mine Patrol
      this.simStatusMessage = 'STAGE 1/8: NORMAL MINE PATROL — ROAD CLEAR (18 km/h)';
      this.speed = 18;
      this.roadGeometry = { type: 'STRAIGHT', turnAngle: 0, turnProgress: 0, label: 'STRAIGHT HAULAGE DRIFT' };
      this.setFrontDistance(320.0);
      this.setRearDistance(350.0);
    } else if (t < 8.0) {
      // Stage 2: Road Turning
      this.simStatusMessage = 'STAGE 2/8: MINE ROAD TURNING — LEFT CURVE AHEAD';
      this.roadGeometry = { type: 'LEFT_TURN', turnAngle: -16, turnProgress: (t - 4.0) / 4.0, label: 'LEFT TURN AHEAD // SHARP DRIFT' };
      this.speed = 14;
    } else if (t < 12.0) {
      // Stage 3: Pothole & Terrain Hazard
      this.simStatusMessage = 'STAGE 3/8: ROAD HAZARD AHEAD — POTHOLE DETECTED';
      this.roadGeometry = { type: 'STRAIGHT', turnAngle: 0, turnProgress: 0, label: 'STRAIGHT HAULAGE DRIFT' };
      this.hazards.pothole = { detected: true, distance: 35, severity: 'WARNING', action: 'SLOW DOWN', label: '🕳️ POTHOLE' };
      this.speed = 8;
    } else if (t < 16.0) {
      // Stage 4: Low Light Shaft & Headlights ON
      this.simStatusMessage = 'STAGE 4/8: UNLIT SHAFT — AUTOMATIC HEADLIGHTS ACTIVE';
      this.resetHazards();
      this.ldr = 85;
      this.speed = 16;
    } else if (t < 20.0) {
      // Stage 5: Smoke & Dust Event
      this.simStatusMessage = 'STAGE 5/8: AIR QUALITY WARNING — SMOKE & DUST DETECTED';
      this.setSmokeLevel('HEAVY');
      this.setDustLevel('HIGH');
      this.setVentilation('REDUCED');
    } else if (t < 25.0) {
      // Stage 6: Front Vehicle Closes in (320 -> 45 cm)
      const p = (t - 20.0) / 5.0;
      const frontDist = 320.0 - p * (320.0 - 45.0);
      const rearDist  = 350.0 - p * (350.0 - 60.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = Math.max(0, 16 - p * 16);
      this.simStatusMessage = `STAGE 6/8: COLLISION RISK — DISTANCE DECREASING (${Math.round(frontDist)} cm)`;
    } else if (t < 30.0) {
      // Stage 7: Critical Alert & Emergency Stop at 45 cm
      this.setFrontDistance(45.0);
      this.setRearDistance(60.0);
      this.speed = 0;
      this.collisionAvoidanceEngaged = true;
      this.collisionAvoidedMessage = true;
      this.simStatusMessage = 'STAGE 7/8: COLLISION AVOIDED — SAFETY SYSTEM ENGAGED (45 cm)';
    } else if (t < 35.0) {
      // Stage 8: Ventilation Clears Smoke, Safe Corridor Restored
      this.simStatusMessage = 'STAGE 8/8: VENTILATION RESTORED — AIR VISIBILITY RECOVERED';
      this.setSmokeLevel('CLEAR');
      this.setDustLevel('LOW');
      this.setVentilation('NORMAL');
      const p = (t - 30.0) / 5.0;
      this.setFrontDistance(45.0 + p * (320.0 - 45.0));
      this.setRearDistance(60.0 + p * (350.0 - 60.0));
      this.collisionAvoidanceEngaged = false;
      this.speed = Math.min(18, p * 18);
    } else {
      // Finish Demo and Return to Auto Patrol
      this.reset();
      return;
    }

    this.dispatchUpdate();
  }

  /**
   * Continuous realistic multi-vehicle mine kinematics scenario progression
   */
  advanceContinuousAutoCycle(dt) {
    this.phaseTime += dt;
    const maxPhaseTime = this.phaseDuration[this.autoPhase] || 5.0;
    const progress = Math.min(1.0, this.phaseTime / maxPhaseTime);
    const easeInOut = 0.5 - Math.cos(progress * Math.PI) / 2.0;

    if (this.autoPhase === 0) {
      // --- PHASE 0: Safe Patrol (Clear Tunnel, V-01 at 18 km/h) ---
      this.resetHazards();
      this.collisionAvoidanceEngaged = false;
      this.collisionAvoidedMessage = false;
      this.simStatusMessage = 'NORMAL PATROL: SAFE DISTANCE MAINTAINED';

      const frontDist = 320.0 + Math.sin(this.phaseTime * 1.5) * 10.0;
      const rearDist  = 350.0 + Math.cos(this.phaseTime * 1.2) * 8.0;
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = 18;
      this.ldr = 620 + Math.sin(this.phaseTime * 2.0) * 20;

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 1;
        this.phaseTime = 0.0;
      }
    } else if (this.autoPhase === 1) {
      // --- PHASE 1: Front Vehicle V-02 Approaching -> WARNING (180 cm) ---
      this.simStatusMessage = 'VEHICLES CLOSING: DISTANCE DECREASING (WARNING 180 cm)';
      const frontDist = 320.0 - easeInOut * (320.0 - 180.0);
      const rearDist  = 350.0 - easeInOut * (350.0 - 180.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = Math.max(10, 18 - easeInOut * 8);

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 2;
        this.phaseTime = 0.0;
      }
    } else if (this.autoPhase === 2) {
      // --- PHASE 2: Dangerous Distance Reduction (180 cm -> 90 cm DANGER) ---
      this.simStatusMessage = 'HAZARD CLOSING: DANGER PROXIMITY (90 cm)';
      const frontDist = 180.0 - easeInOut * (180.0 - 90.0);
      const rearDist  = 180.0 - easeInOut * (180.0 - 90.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = Math.max(5, 10 - easeInOut * 5);

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 3;
        this.phaseTime = 0.0;
      }
    } else if (this.autoPhase === 3) {
      // --- PHASE 3: Critical Collision Imminent (90 cm -> 45 cm CRITICAL) ---
      this.simStatusMessage = 'CRITICAL PROXIMITY: COLLISION IMMINENT (45 cm)';
      const frontDist = 90.0 - easeInOut * (90.0 - 45.0);
      const rearDist  = 90.0 - easeInOut * (90.0 - 45.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = Math.max(0, 5 - easeInOut * 5);

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 4;
        this.phaseTime = 0.0;
      }
    } else if (this.autoPhase === 4) {
      // --- PHASE 4: Collision Avoidance Engaged (Halted at 45 cm) ---
      this.collisionAvoidanceEngaged = true;
      this.collisionAvoidedMessage = true;
      this.simStatusMessage = 'SIMULATION STOPPED — COLLISION AVOIDANCE ENGAGED';
      this.setFrontDistance(45.0);
      this.setRearDistance(45.0);
      this.speed = 0; // Halted completely

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 5;
        this.phaseTime = 0.0;
        this.collisionAvoidanceEngaged = false;
      }
    } else if (this.autoPhase === 5) {
      // --- PHASE 5: Traffic Disperses & Clearance Recovers (45 cm -> 320 cm) ---
      this.simStatusMessage = 'TRAFFIC CLEARING: SAFE CORRIDOR RESTORED';
      const frontDist = 45.0 + easeInOut * (320.0 - 45.0);
      const rearDist  = 45.0 + easeInOut * (350.0 - 45.0);
      this.setFrontDistance(frontDist);
      this.setRearDistance(rearDist);
      this.speed = Math.min(18, 0 + easeInOut * 18);

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 6;
        this.phaseTime = 0.0;
      }
    } else if (this.autoPhase === 6) {
      // --- PHASE 6: Road Turning Section ---
      this.simStatusMessage = 'ROAD GEOMETRY: LEFT CURVE IN HAULAGE DRIFT';
      this.roadGeometry = { type: 'LEFT_TURN', turnAngle: -15, turnProgress: easeInOut, label: 'LEFT TURN AHEAD // SHARP CURVE' };
      this.speed = 12;

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 7;
        this.phaseTime = 0.0;
        this.roadGeometry = { type: 'STRAIGHT', turnAngle: 0, turnProgress: 0, label: 'STRAIGHT HAULAGE DRIFT' };
      }
    } else if (this.autoPhase === 7) {
      // --- PHASE 7: Bedrock Pothole Hazard Encounter ---
      this.simStatusMessage = 'TERRAIN ALERT: POTHOLE HAZARD DETECTED';
      this.hazards.pothole = { detected: true, distance: 35, severity: 'WARNING', action: 'SLOW DOWN', label: '🕳️ POTHOLE' };
      this.setFrontDistance(280.0);
      this.setRearDistance(340.0);
      this.speed = 8;

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 8;
        this.phaseTime = 0.0;
        this.resetHazards();
      }
    } else if (this.autoPhase === 8) {
      // --- PHASE 8: Dark Shaft Section (LDR drops to 65 ADC -> Auto Headlights ON) ---
      this.simStatusMessage = 'LOW-LIGHT GALLERY: AUTOMATIC HEADLIGHTS ACTIVE';
      this.ldr = 620 - easeInOut * (620 - 65);
      this.setFrontDistance(320.0);
      this.setRearDistance(350.0);
      this.speed = 16;

      if (this.phaseTime >= maxPhaseTime) {
        this.autoPhase = 0;
        this.phaseTime = 0.0;
        this.ldr = 620;
      }
    }

    this.dispatchUpdate();
  }

  /**
   * Deterministic Safety Rules & Priority Arbiter
   */
  dispatchUpdate() {
    // 1. Calculate status for all surrounding vehicles using strict SIH thresholds:
    // SAFE: > 250 cm | WARNING: 100-250 cm | DANGER: 46-99 cm | CRITICAL: <= 45 cm
    const updateVehicleStatus = (v) => {
      v.distance = Math.round(v.distance * 10) / 10;
      if (v.distance <= 45) {
        v.status = 'CRITICAL';
      } else if (v.distance < 100) {
        v.status = 'DANGER';
      } else if (v.distance <= 250) {
        v.status = 'WARNING';
      } else {
        v.status = 'SAFE';
      }
    };

    updateVehicleStatus(this.vehicles.front);
    updateVehicleStatus(this.vehicles.rear);
    updateVehicleStatus(this.vehicles.left);
    updateVehicleStatus(this.vehicles.right);

    // 2. Hardware Headlight Evaluation
    let headlightActive = false;
    let headlightLabel = 'OFF';
    if (this.headlightMode === 'ON') {
      headlightActive = true;
      headlightLabel = 'ON';
    } else if (this.headlightMode === 'OFF') {
      headlightActive = false;
      headlightLabel = 'OFF';
    } else {
      // AUTO mode: triggers below configurable ldrThreshold
      if (this.ldr < this.ldrThreshold) {
        headlightActive = true;
        headlightLabel = 'AUTO (ON)';
      } else {
        headlightActive = false;
        headlightLabel = 'OFF';
      }
    }

    // 3. Multi-Vehicle Context & Path Clearance Evaluation
    const frontV = this.vehicles.front;
    const rearV = this.vehicles.rear;
    const leftV = this.vehicles.left;
    const rightV = this.vehicles.right;

    const isBothFrontAndRearHazard = (frontV.active && rearV.active && frontV.status !== 'SAFE' && rearV.status !== 'SAFE');
    const isLeftClear = (leftV.status === 'SAFE') && (leftV.distance > 250) && !this.hazards.roadEdge.detected;
    const isRightClear = (rightV.status === 'SAFE') && (rightV.distance > 250);

    let overallStatus = 'SAFE';
    let alertHeadline = 'System normal. Road clear.';
    let primaryHazardVehicle = null;
    let safetyAction = 'SAFE';
    let actionExplanation = 'Maintain regular haul speed & corridor alignment.';
    let isMultiVehicleConflict = false;

    // --- PRIORITY ARBITRATION HIERARCHY ---

    // 1. Extreme Drop-Off / Valley Hazard
    if (this.hazards.valley.detected) {
      overallStatus = 'CRITICAL';
      alertHeadline = 'Valley / Drop-Off Hazard Detected Ahead';
      safetyAction = 'STOP';
      actionExplanation = 'HALT IMMEDIATELY! Deep drop-off detected on current haulage trajectory.';
    }
    // 2. Critical Air Visibility Hazard
    else if (this.visibilityStatus === 'CRITICAL') {
      overallStatus = 'CRITICAL';
      alertHeadline = 'CRITICAL VISIBILITY — STOP / PROCEED WITH EXTREME CAUTION';
      safetyAction = 'STOP';
      actionExplanation = 'Visibility severely reduced by dense smoke/dust. Halt vehicle.';
    }
    // 3. Critical Collision Avoidance Halt (<= 45 cm front and/or rear)
    else if (this.collisionAvoidanceEngaged || (frontV.status === 'CRITICAL' && (!rearV.active || rearV.status === 'CRITICAL'))) {
      overallStatus = 'CRITICAL';
      primaryHazardVehicle = (rearV.active && rearV.status === 'CRITICAL') ? `${frontV.id} & ${rearV.id}` : frontV.id;
      alertHeadline = 'CRITICAL ALERT: VEHICLE TOO CLOSE AHEAD — COLLISION IMMINENT';
      safetyAction = 'STOP';
      actionExplanation = isBothFrontAndRearHazard ? 'FRONT AND REAR HAZARD — STOP' : 'COLLISION IMMINENT — STOP / REDUCE SPEED';
      isMultiVehicleConflict = isBothFrontAndRearHazard;
    }
    // 4. Single Front Vehicle Critical (<= 45 cm)
    else if (frontV.status === 'CRITICAL') {
      overallStatus = 'CRITICAL';
      primaryHazardVehicle = frontV.id;
      alertHeadline = `CRITICAL ALERT: Vehicle ${frontV.id} Too Close Ahead (${Math.round(frontV.distance)} cm)`;
      safetyAction = 'STOP';
      actionExplanation = 'Vehicle directly ahead in critical collision distance. Stop immediately.';
    }
    // 5. Simultaneous Front & Rear Conflict (Danger level < 100 cm)
    else if (frontV.status === 'DANGER' && rearV.active && rearV.status === 'DANGER') {
      overallStatus = 'DANGER';
      primaryHazardVehicle = `${frontV.id} & ${rearV.id}`;
      alertHeadline = `DANGER: Multi-Vehicle Approach Ahead (${Math.round(frontV.distance)} cm) & Behind (${Math.round(rearV.distance)} cm)`;
      safetyAction = 'STOP';
      actionExplanation = 'FRONT AND REAR HAZARD — STOP';
      isMultiVehicleConflict = true;
    }
    // 6. Front Vehicle in DANGER range (< 100 cm)
    else if (frontV.status === 'DANGER') {
      overallStatus = 'DANGER';
      primaryHazardVehicle = frontV.id;
      alertHeadline = `DANGER: Vehicle ${frontV.id} Too Close Ahead (${Math.round(frontV.distance)} cm)`;
      safetyAction = 'STOP';
      actionExplanation = 'Front vehicle too close. Stop immediately to prevent collision.';
    }
    // 7. Rear Vehicle in DANGER range (< 100 cm)
    else if (rearV.active && (rearV.status === 'DANGER' || rearV.status === 'CRITICAL')) {
      overallStatus = 'DANGER';
      primaryHazardVehicle = rearV.id;
      alertHeadline = `REAR VEHICLE TOO CLOSE — COLLISION RISK FROM BEHIND (${Math.round(rearV.distance)} cm)`;
      safetyAction = isLeftClear ? 'MOVE LEFT' : 'STOP';
      actionExplanation = 'Vehicle approaching at high velocity from rear. Evacuate or stop.';
    }
    // 8. Road Edge Verge Hazard
    else if (this.hazards.roadEdge.detected) {
      overallStatus = 'CRITICAL';
      alertHeadline = 'Road Edge Hazard Detected';
      safetyAction = isRightClear ? 'MOVE RIGHT' : 'STOP';
      actionExplanation = isRightClear ? 'Steer away from unsupported road verge immediately.' : 'Road edge hazard. Halt vehicle.';
    }
    // 9. Front Vehicle in WARNING range (100 - 250 cm)
    else if (frontV.status === 'WARNING') {
      overallStatus = 'WARNING';
      primaryHazardVehicle = frontV.id;
      alertHeadline = `Warning: Vehicle ${frontV.id} Approaching Ahead (${Math.round(frontV.distance)} cm)`;

      if (rearV.active && rearV.status === 'WARNING') {
        safetyAction = 'STOP';
        actionExplanation = 'FRONT AND REAR HAZARD — STOP';
        isMultiVehicleConflict = true;
      } else if (isLeftClear) {
        safetyAction = 'MOVE LEFT';
        actionExplanation = 'Left haulage corridor clear. Steer left to maintain clearance.';
      } else if (isRightClear) {
        safetyAction = 'MOVE RIGHT';
        actionExplanation = 'Left corridor blocked; right clear. Steer right to maintain safe cushion.';
      } else {
        safetyAction = 'STOP';
        actionExplanation = 'Clearance insufficient on both sides. Stop vehicle.';
      }
    }
    // 10. Rear Vehicle in WARNING range (100 - 250 cm)
    else if (rearV.active && rearV.status === 'WARNING') {
      overallStatus = 'WARNING';
      primaryHazardVehicle = rearV.id;
      alertHeadline = `Warning: Vehicle ${rearV.id} Approaching From Behind (${Math.round(rearV.distance)} cm)`;
      safetyAction = 'WARNING';
      actionExplanation = 'Maintain steady forward pace. Vehicle closing from behind.';
    }
    // 11. Low Air Visibility Warning
    else if (this.visibilityStatus === 'LOW') {
      overallStatus = 'WARNING';
      alertHeadline = 'LOW VISIBILITY — REDUCE SPEED';
      safetyAction = 'SLOW DOWN';
      actionExplanation = 'Visibility degraded by mine dust & smoke. Reduce haul speed.';
    }
    // 12. Pothole / Bedrock Hazard
    else if (this.hazards.pothole.detected) {
      overallStatus = 'WARNING';
      alertHeadline = 'Road Hazard Ahead — Pothole Detected';
      safetyAction = 'SLOW DOWN';
      actionExplanation = 'Rough terrain detected on drift haulage path. Reduce speed to 8 km/h.';
    }
    // 13. Road Turning Ahead
    else if (this.roadGeometry.type !== 'STRAIGHT') {
      overallStatus = 'SAFE';
      alertHeadline = `${this.roadGeometry.label}`;
      safetyAction = 'SAFE';
      actionExplanation = 'Follow curved tunnel roadbed. Maintain safe cornering speed.';
    }
    // 14. Low Tunnel Lighting
    else if (this.ldr < this.ldrThreshold) {
      overallStatus = 'SAFE';
      alertHeadline = 'Low Tunnel Lighting Detected — Headlights ON';
      safetyAction = 'SAFE';
      actionExplanation = 'Headlights switched on automatically. Forward path clear.';
    }

    // 3b. Enforce car emergency stop on High Risk / Stop Action
    if (this.collisionAvoidanceEngaged || overallStatus === 'CRITICAL' || this.vehicles.front.distance <= 45.0 || safetyAction === 'STOP') {
      this.speed = 0;
      this.emergencyBrakeActive = true;
    } else if (this.emergencyBrakeActive && this.vehicles.front.distance > 80.0 && safetyAction !== 'STOP') {
      this.emergencyBrakeActive = false;
      if (this.speed === 0 && this.isPlaying) {
        this.speed = 18; // resume forward drive once clear!
      }
    }

    // 4. Construct Telemetry State Packet
    const packet = {
      vehicleId: this.vehicleId,
      distance: Math.round(this.distance * 10) / 10,
      frontDistance: Math.round(this.vehicles.front.distance * 10) / 10,
      rearDistance: Math.round(this.vehicles.rear.distance * 10) / 10,
      ldr: Math.round(this.ldr),
      headlight: headlightLabel,
      headlightActive: headlightActive,
      status: overallStatus,
      alertText: alertHeadline,
      primaryHazardVehicle: primaryHazardVehicle,
      safetyAction: safetyAction,
      actionExplanation: actionExplanation,
      speed: this.speed,
      emergencyBrakeActive: this.emergencyBrakeActive,
      worldDistance: Math.round(this.worldDistance),
      zone: this.zone,
      tunnel: this.tunnel,
      sector: this.sector,
      vehicles: this.vehicles,
      hazards: this.hazards,
      roadGeometry: this.roadGeometry,
      environment: this.environment,
      dustSetting: this.dustSetting,
      smokeSetting: this.smokeSetting,
      ventilation: this.ventilation,
      visibilityPct: this.visibilityPct,
      visibilityStatus: this.visibilityStatus,
      system: this.system,
      mode: this.mode,
      trafficMode: this.trafficMode,
      isPlaying: this.isPlaying,
      autoPhase: this.autoPhase,
      isMultiVehicleConflict: isMultiVehicleConflict,
      collisionAvoidanceEngaged: this.collisionAvoidanceEngaged,
      collisionAvoidedMessage: this.collisionAvoidedMessage,
      simStatusMessage: this.simStatusMessage,
      timestamp: Date.now()
    };

    if (this.onUpdate) {
      this.onUpdate(packet);
    }
  }
}

window.SimulationEngine = SimulationEngine;
