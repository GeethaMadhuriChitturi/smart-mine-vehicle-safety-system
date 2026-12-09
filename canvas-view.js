/**
 * Driving-Game Style Underground Mine Visualizer Engine
 * Smart Mine Vehicle Safety System (SMVSS) - SIH Industrial Prototype
 * 
 * - AUTHENTIC UNDERGROUND MINE ENVIRONMENT:
 *   - Rocky mine tunnel walls, uneven bedrock floor, ceiling rock strata
 *   - Continuous world scroll driving motion
 *   - Heavy timber & arched steel support sets with bolt rivets
 *   - Caged industrial bulkhead lamps casting warm light pools
 *   - Hanging yellow flexible ventilation duct & electrical cable conduits
 *   - Mining warning signs & reflective road edge cat-eyes
 *   - Realistic potholes with cracked bedrock edges
 *   - Road turnings (Left & Right curves with directional chevrons)
 * - SAME ROAD DIRECTION:
 *   - ALL vehicles on Drift 4B face and travel forward to the right (Eastbound ->)
 *   - V-03 (rear) -> V-01 (monitored) -> V-02 (front)
 *   - Smooth approach without head-on driving and ZERO physical overlap!
 * - Visual Red Safety Corridor at critical distance
 * - Wheel dust trail particle emitter behind moving vehicles
 * - Rolling smoke / air haze layers
 * - Headlight volumetric cone scattering off airborne dust
 */
class MineVisualizer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.width = 0;
    this.height = 0;

    // Continuous World Motion Simulation
    this.worldScrollX = 0;
    this.pulsePhase = 0;
    this.isPlaying = true;

    // Telemetry and state caches
    this.speed = 18;
    this.distanceCm = 320.0;
    this.rearDistanceCm = 350.0;
    this.ldrValue = 620;
    this.headlightActive = false;
    this.alertLevel = 'SAFE';
    this.safetyAction = 'SAFE';
    this.collisionAvoidanceEngaged = false;
    this.collisionAvoidedMessage = false;
    this.simStatusMessage = 'NORMAL PATROL';
    this.trafficMode = 'TWO_VEHICLE';

    // Road Geometry
    this.roadGeometry = {
      type: 'STRAIGHT',
      turnAngle: 0,
      turnProgress: 0,
      label: 'STRAIGHT HAULAGE DRIFT'
    };

    // Environmental state
    this.environment = { dust: 22, smoke: 11 };
    this.visibilityPct = 98;
    this.visibilityStatus = 'CLEAR';

    this.hazards = {
      pothole: { detected: false, distance: 300, label: '🕳️ POTHOLE' },
      roadEdge: { detected: false },
      valley: { detected: false },
      obstacle: { detected: false }
    };

    this.vehicles = {
      front: { id: 'V-02', position: 'FRONT', distance: 320.0, status: 'SAFE', active: true },
      rear:  { id: 'V-03', position: 'REAR',  distance: 350.0, status: 'SAFE', active: false },
      left:  { id: 'V-04', position: 'SECONDARY_EAST', distance: 380.0, status: 'SAFE', active: false },
      right: { id: 'V-05', position: 'SECONDARY_WEST', distance: 400.0, status: 'SAFE', active: false }
    };

    // Smoothed visual positions for 60 FPS interpolation
    this.v1Pos = { x: 0, y: 0 };
    this.frontVPos = { x: 0, y: 0 };
    this.rearVPos = { x: 0, y: 0 };
    this.v4Pos = { x: 250, y: 0 };
    this.v5Pos = { x: 800, y: 0 };
    this.emergencyBrakeActive = false;

    // Particle Systems
    this.ambientDust = [];
    this.wheelDust = []; // dynamic trailing wheel puffs
    this.initDustParticles(45);

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    this.startRenderLoop();
  }

  initDustParticles(count) {
    this.ambientDust = [];
    for (let i = 0; i < count; i++) {
      this.ambientDust.push({
        x: Math.random() * 1400,
        y: Math.random() * 400,
        radius: Math.random() * 1.8 + 0.6,
        speedX: -(Math.random() * 0.8 + 0.3), // drifts westward with ventilation airflow
        speedY: (Math.random() - 0.5) * 0.15,
        alpha: Math.random() * 0.35 + 0.15
      });
    }
  }

  resizeCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.resetTransform();
    this.ctx.scale(dpr, dpr);
    this.width = rect.width;
    this.height = rect.height;
  }

  updateData(telemetry) {
    if (!telemetry) return;
    this.speed = telemetry.speed !== undefined ? telemetry.speed : 18;
    this.emergencyBrakeActive = !!telemetry.emergencyBrakeActive;
    this.distanceCm = telemetry.frontDistance !== undefined ? telemetry.frontDistance : telemetry.distance;
    this.rearDistanceCm = telemetry.rearDistance !== undefined ? telemetry.rearDistance : 350;
    this.ldrValue = telemetry.ldr || 620;
    this.headlightActive = !!telemetry.headlightActive;
    this.alertLevel = telemetry.status || 'SAFE';
    this.safetyAction = telemetry.safetyAction || 'SAFE';
    if (telemetry.isPlaying !== undefined) this.isPlaying = telemetry.isPlaying;
    if (telemetry.trafficMode) this.trafficMode = telemetry.trafficMode;
    if (telemetry.collisionAvoidanceEngaged !== undefined) this.collisionAvoidanceEngaged = telemetry.collisionAvoidanceEngaged;
    if (telemetry.collisionAvoidedMessage !== undefined) this.collisionAvoidedMessage = telemetry.collisionAvoidedMessage;
    if (telemetry.simStatusMessage) this.simStatusMessage = telemetry.simStatusMessage;
    if (telemetry.roadGeometry) this.roadGeometry = telemetry.roadGeometry;
    if (telemetry.vehicles) this.vehicles = telemetry.vehicles;
    if (telemetry.hazards) this.hazards = telemetry.hazards;
    if (telemetry.environment) this.environment = telemetry.environment;
    if (telemetry.visibilityPct !== undefined) this.visibilityPct = telemetry.visibilityPct;
    if (telemetry.visibilityStatus) this.visibilityStatus = telemetry.visibilityStatus;
  }

  startRenderLoop() {
    const loop = () => {
      if (this.isPlaying) {
        this.pulsePhase += 0.055;
        // World scroll moves to the left at vehicle speed
        const scrollSpeed = (this.speed > 0) ? (this.speed / 18.0) * 2.2 : 0;
        this.worldScrollX += scrollSpeed;
      }
      this.draw();
      requestAnimationFrame(loop);
    };
    loop();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    // Dynamic Road Geometry Centerlines
    const isFleetMode = (this.trafficMode === 'FLEET');
    
    // Road 2 (Secondary Bypass Drift 4A) - Upper road
    const road2CenterY = isFleetMode ? h * 0.22 : -100;
    // Central Rock Pillar
    const rockPillarY = isFleetMode ? h * 0.42 : h * 0.18;
    // Road 1 (Primary Monitored Drift 4B) - Lower road (or full height if 2-vehicle mode)
    const road1CenterY = isFleetMode ? h * 0.72 : h * 0.58;

    // Road Curvature offset (Left/Right turns)
    const turnCurvatureY = (this.roadGeometry.type === 'LEFT_TURN') ? -18 : (this.roadGeometry.type === 'RIGHT_TURN' ? 18 : 0);

    // 1. Underground Mine Bedrock, Jagged Rock Walls & Ceiling
    this.drawMineBackground(ctx, w, h, rockPillarY, isFleetMode);

    // 2. Heavy Timber Sets & Steel Support Arches
    this.drawMineSupportArches(ctx, w, h, rockPillarY, isFleetMode);

    // 3. Hanging Ventilation Duct & Electrical Conduits
    this.drawVentilationAndCables(ctx, w, rockPillarY, isFleetMode);

    // 4. Caged Bulkhead Mine Lamps
    this.drawBulkheadLamps(ctx, w, rockPillarY, isFleetMode);

    // 5. Road Surfaces with aggregate rock texture and lane lines
    this.drawHaulageRoadways(ctx, w, h, rockPillarY, road1CenterY, road2CenterY, turnCurvatureY, isFleetMode);

    // 6. Mining Signs on Tunnel Walls
    this.drawMiningWarningSigns(ctx, w, rockPillarY, isFleetMode);

    // 7. Secondary Bypass Road Traffic (Drift 4A) - Only when FLEET mode enabled
    if (isFleetMode) {
      this.drawSecondaryRoadTraffic(ctx, w, road2CenterY);
    }

    // 8. Bedrock Hazards (Potholes, Uneven road, Verge)
    this.drawTerrainHazards(ctx, w, road1CenterY, turnCurvatureY);

    // 9. Monitored Vehicle V-01 Coordinates (Center Focus & Forward Drive Dynamics)
    const idleVibe = (this.isPlaying && this.speed > 0) ? Math.sin(this.pulsePhase * 5) * 0.6 : 0;
    
    // Dynamic forward progression along the haulage drift:
    // When vehicle drives forward (speed > 0), it advances eastward toward the front zone!
    // When high risk occurs and emergency brake hits (speed = 0), forward motion halts immediately!
    let forwardFactor = 0.35;
    if (this.speed > 0) {
      const speedRatio = Math.min(1.0, this.speed / 24.0);
      forwardFactor = 0.33 + speedRatio * 0.06 + Math.sin(this.pulsePhase * 0.7) * 0.012;
    } else {
      forwardFactor = 0.36;
    }
    const targetV1X = w * forwardFactor;
    if (!this.v1Pos.x) this.v1Pos.x = targetV1X;
    this.v1Pos.x += (targetV1X - this.v1Pos.x) * 0.14;
    const v1X = this.v1Pos.x;

    const v1Y = road1CenterY + idleVibe + turnCurvatureY * 0.2;
    const v1W = 86;
    const v1H = 46;

    // 10. Vehicle Headlights (Volumetric Beam Illumination)
    this.drawHeadlights(ctx, v1X + v1W / 2, v1Y, w);

    // 11. SAME ROAD DIRECTION: Dynamic Bumper Distances & Coordinates
    // Front Vehicle (V-02): Ahead of V-01 (to the right ->)
    // Rear Vehicle (V-03): Behind V-01 (to the left <-)
    // At Critical (45 cm): bumper gap is clamped to a safe 26px buffer with ZERO overlap!
    const frontGapPx = 26 + Math.max(0, Math.min(1, (this.distanceCm - 45) / (320 - 45))) * (Math.max(120, w * 0.42 - 26));
    const rearGapPx  = 26 + Math.max(0, Math.min(1, (this.rearDistanceCm - 45) / (350 - 45))) * (Math.max(100, v1X - 110));

    const targetFrontX = Math.min(w - 46, (v1X + v1W / 2 + frontGapPx) + 38);
    const targetRearX  = Math.max(46, (v1X - v1W / 2 - rearGapPx) - 38);

    if (!this.frontVPos.x) this.frontVPos.x = targetFrontX;
    this.frontVPos.x += (targetFrontX - this.frontVPos.x) * 0.18;

    if (!this.rearVPos.x) this.rearVPos.x = targetRearX;
    this.rearVPos.x += (targetRearX - this.rearVPos.x) * 0.18;

    // 12. Dual Ultrasonic Sonar Cone (Front) & Radar (Rear)
    this.drawFrontSonar(ctx, v1X + v1W / 2, v1Y, this.frontVPos.x - 38);
    if (this.vehicles.rear.active) {
      this.drawRearRadar(ctx, v1X - v1W / 2, v1Y, this.rearVPos.x + 38);
    }

    // 13. Critical Red Safety Corridor (When distance <= 45 cm)
    if (this.distanceCm <= 45 || this.collisionAvoidanceEngaged) {
      this.drawSafetyCorridor(ctx, v1X + v1W / 2, this.frontVPos.x - 38, v1Y, v1H);
    }

    // 14. Wheel Dust Trail Particle Generator
    this.updateAndDrawWheelDust(ctx, v1X, v1Y, v1W, v1H);

    // 15. Render Primary Corridor Vehicles (V-02 Front, V-03 Rear)
    this.drawPrimaryCorridorVehicles(ctx, v1X, v1Y, v1W, v1H, road1CenterY, turnCurvatureY);

    // 16. Central Monitored Vehicle V-01 (Golden-Amber Mining Haul Truck)
    this.drawVehicleV01(ctx, v1X, v1Y, v1W, v1H);

    // 17. Atmospheric Mine Dust & Smoke Haze
    this.drawAtmosphere(ctx, w, h);

    // 18. Driver Action Guidance Arrow & Visual Overlays
    this.drawActionGuidance(ctx, v1X, v1Y);

    // 19. Collision Avoidance & Emergency Status Overlays
    if (this.collisionAvoidanceEngaged) {
      this.drawCollisionAvoidanceBanner(ctx, w, h);
    } else if (!this.isPlaying) {
      this.drawPausedWatermark(ctx, w, h);
    }

    // 20. Environment HUD Label
    this.drawEnvironmentHud(ctx, w, h);
  }

  /**
   * 1. Underground Mine Bedrock Background with Rock Texture & Strata
   */
  drawMineBackground(ctx, w, h, rockPillarY, isFleetMode) {
    // Deep dark mine rock gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#06080e');
    bgGrad.addColorStop(0.5, '#0b0f19');
    bgGrad.addColorStop(1, '#05070c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Top Jagged Rock Ceiling (Rough Cut Strata)
    ctx.fillStyle = '#111726';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const ceilingH = isFleetMode ? 16 : 28;
    for (let x = 0; x <= w + 40; x += 35) {
      const scrollOffset = (this.worldScrollX * 0.7) % 35;
      const rockDrop = Math.sin((x + this.worldScrollX * 0.3) * 0.1) * 6 + Math.cos(x * 0.05) * 4;
      ctx.lineTo(x - scrollOffset, ceilingH + rockDrop);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();

    // Bottom Jagged Rock Wall & Drainage Culvert
    ctx.fillStyle = '#111726';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 35) {
      const scrollOffset = (this.worldScrollX * 0.7) % 35;
      const rockRise = Math.sin((x + this.worldScrollX * 0.3) * 0.1) * 6 + Math.sin(x * 0.08) * 3;
      ctx.lineTo(x - scrollOffset, h - 18 - rockRise);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Central Dividing Rock Pillar (Only in Fleet Mode)
    if (isFleetMode) {
      const pillarHeight = 28;
      const pillarTop = rockPillarY - pillarHeight / 2;
      ctx.fillStyle = '#131929';
      ctx.fillRect(0, pillarTop, w, pillarHeight);

      // Rock strata striations on pillar
      ctx.strokeStyle = '#1e2942';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = -40; x < w + 40; x += 32) {
        const sx = x - ((this.worldScrollX * 0.8) % 32);
        ctx.moveTo(sx, pillarTop);
        ctx.lineTo(sx + 16, pillarTop + pillarHeight);
      }
      ctx.stroke();

      // Hazard warning stripes along pillar edges
      this.drawHazardStriping(ctx, 0, pillarTop, w, 3);
      this.drawHazardStriping(ctx, 0, pillarTop + pillarHeight - 3, w, 3);

      // Crosscut #04 Opening
      const cutX = ((w * 0.22 - (this.worldScrollX * 0.8)) % (w + 200) + (w + 200)) % (w + 200) - 80;
      ctx.fillStyle = '#060810';
      ctx.fillRect(cutX, pillarTop - 2, 74, pillarHeight + 4);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1;
      ctx.strokeRect(cutX, pillarTop - 2, 74, pillarHeight + 4);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CROSSCUT #04', cutX + 37, pillarTop + pillarHeight / 2 + 2);
    }
  }

  drawHazardStriping(ctx, x, y, w, h) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#000000';
    for (let i = 0; i < w; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, y);
      ctx.lineTo(i + 9, y + h);
      ctx.lineTo(i + 5, y + h);
      ctx.lineTo(i - 4, y);
      ctx.fill();
    }
  }

  /**
   * 2. Heavy Mine Support Sets (Arched Steel I-Beams & Timbers)
   * Scroll smoothly with movement to create deep sense of forward speed
   */
  drawMineSupportArches(ctx, w, h, rockPillarY, isFleetMode) {
    const spacing = 190;
    const scrollOffset = (this.worldScrollX * 1.0) % spacing;

    ctx.save();
    for (let x = -spacing; x < w + spacing; x += spacing) {
      const archX = x - scrollOffset;
      const topY = isFleetMode ? rockPillarY + 14 : 26;
      const bottomY = h - 20;

      // Heavy vertical steel column (Legs of support arch)
      ctx.fillStyle = '#1e2638';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;

      // Vertical support column left
      ctx.fillRect(archX - 6, topY, 12, bottomY - topY);
      ctx.strokeRect(archX - 6, topY, 12, bottomY - topY);

      // Steel I-Beam flange rivets
      ctx.fillStyle = '#64748b';
      for (let ry = topY + 15; ry < bottomY - 15; ry += 24) {
        ctx.beginPath();
        ctx.arc(archX, ry, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Overhead arch cross-beam
      ctx.fillStyle = '#172033';
      ctx.fillRect(archX - 18, topY - 6, 36, 10);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(archX - 18, topY - 6, 36, 10);
    }
    ctx.restore();
  }

  /**
   * 3. Yellow Corrugated Mine Ventilation Duct & Utility Cables
   */
  drawVentilationAndCables(ctx, w, rockPillarY, isFleetMode) {
    const ductY = isFleetMode ? rockPillarY + 22 : 36;

    ctx.save();
    // Yellow flexible corrugated ventilation tube (Iconic underground mine equipment)
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, ductY);
    ctx.lineTo(w, ductY);
    ctx.stroke();

    // Corrugation ribs on duct
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x < w; x += 10) {
      const sx = x - ((this.worldScrollX * 1.0) % 10);
      ctx.moveTo(sx, ductY - 5);
      ctx.lineTo(sx, ductY + 5);
    }
    ctx.stroke();

    // High-voltage cables below duct
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, ductY + 9);
    ctx.lineTo(w, ductY + 9);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 4. Caged Bulkhead Industrial Mine Lamps
   */
  drawBulkheadLamps(ctx, w, rockPillarY, isFleetMode) {
    const spacing = 380; // Every 2nd arch has a lamp
    const scrollOffset = (this.worldScrollX * 1.0) % spacing;

    ctx.save();
    for (let x = -spacing; x < w + spacing; x += spacing) {
      const lampX = x - scrollOffset;
      const lampY = isFleetMode ? rockPillarY + 26 : 42;

      // Warm radial light cone on wall
      const lightGrad = ctx.createRadialGradient(lampX, lampY, 3, lampX, lampY + 40, 85);
      lightGrad.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
      lightGrad.addColorStop(0.6, 'rgba(245, 158, 11, 0.12)');
      lightGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = lightGrad;
      ctx.beginPath();
      ctx.arc(lampX, lampY + 40, 85, 0, Math.PI * 2);
      ctx.fill();

      // Protective wire cage fixture
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lampX, lampY, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.strokeRect(lampX - 5, lampY - 5, 10, 10);
    }
    ctx.restore();
  }

  /**
   * 5. Haulage Roadways (Primary Corridor Drift 4B and Secondary Drift 4A)
   */
  drawHaulageRoadways(ctx, w, h, rockPillarY, road1CenterY, road2CenterY, turnCurvatureY, isFleetMode) {
    // Primary Monitored Road Drift 4B (Bottom)
    const roadTopY = isFleetMode ? rockPillarY + 14 : 32;
    const roadBottomY = h - 20;

    // Dark crushed gravel roadbed
    const roadGrad = ctx.createLinearGradient(0, roadTopY, 0, roadBottomY);
    roadGrad.addColorStop(0, '#0a0e19');
    roadGrad.addColorStop(0.5, '#0e1422');
    roadGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, roadTopY, w, roadBottomY - roadTopY);

    // Tire tracks / haulage ruts
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, road1CenterY - 14, w, 8);
    ctx.fillRect(0, road1CenterY + 8, w, 8);

    // Reflective cat-eye markers along bottom verge
    ctx.fillStyle = '#fef08a';
    for (let x = 0; x < w; x += 60) {
      const sx = x - ((this.worldScrollX * 1.0) % 60);
      ctx.beginPath();
      ctx.arc(sx, roadBottomY - 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Road 1 Center dashed dividing line (Curved when turning!)
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -(this.worldScrollX * 1.0);

    ctx.beginPath();
    ctx.moveTo(0, road1CenterY);
    if (this.roadGeometry.type !== 'STRAIGHT') {
      ctx.quadraticCurveTo(w * 0.5, road1CenterY + turnCurvatureY, w, road1CenterY);
    } else {
      ctx.lineTo(w, road1CenterY);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Road Direction Arrows (EAST ->)
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    for (let x = 0; x < w; x += 180) {
      const ax = x - ((this.worldScrollX * 1.0) % 180);
      ctx.beginPath();
      ctx.moveTo(ax, road1CenterY - 6);
      ctx.lineTo(ax + 12, road1CenterY);
      ctx.lineTo(ax, road1CenterY + 6);
      ctx.lineTo(ax + 4, road1CenterY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Road Turn Direction Chevrons (when in turn scenario)
    if (this.roadGeometry.type !== 'STRAIGHT') {
      this.drawTurningChevrons(ctx, w, road1CenterY, turnCurvatureY);
    }
  }

  drawTurningChevrons(ctx, w, centerY, turnCurvatureY) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const isLeft = (this.roadGeometry.type === 'LEFT_TURN');
    const symbol = isLeft ? '▲ ▲ LEFT CURVE ▲ ▲' : '▼ ▼ RIGHT CURVE ▼ ▼';

    ctx.fillText(symbol, w * 0.72, centerY + turnCurvatureY - 24);
    ctx.restore();
  }

  /**
   * 6. Mining Signs on Tunnel Walls
   */
  drawMiningWarningSigns(ctx, w, rockPillarY, isFleetMode) {
    const spacing = 520;
    const scrollOffset = (this.worldScrollX * 1.0) % spacing;

    const signs = [
      { text: 'SPEED LIMIT 20', color: '#ef4444' },
      { text: 'CAUTION: DUST', color: '#f59e0b' },
      { text: 'HAULAGE DRIFT 4B', color: '#06b6d4' },
      { text: 'SOUND HORN', color: '#10b981' }
    ];

    ctx.save();
    for (let i = 0; i < signs.length; i++) {
      const sx = (i * spacing) - scrollOffset;
      if (sx < -100 || sx > w + 100) continue;
      const sy = isFleetMode ? rockPillarY + 36 : 48;

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = signs[i].color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sx - 36, sy - 9, 72, 18, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(signs[i].text, sx, sy);
    }
    ctx.restore();
  }

  /**
   * 7. Secondary Road Traffic (Drift 4A)
   */
  drawSecondaryRoadTraffic(ctx, w, road2CenterY) {
    const v04 = this.vehicles.left;
    const v05 = this.vehicles.right;

    if (this.isPlaying) {
      this.v4Pos.x += 1.4;
      if (this.v4Pos.x > w + 60) this.v4Pos.x = -60;

      this.v5Pos.x += 1.6;
      if (this.v5Pos.x > w + 60) this.v5Pos.x = -60;
    }

    if (v04.active) {
      this.drawVehicleSprite(ctx, this.v4Pos.x, road2CenterY, 'V-04', 'DRIFT 4A', 'SAFE', 380, 64, 32, '#334155', '#64748b');
      this.drawSecondaryHeadlight(ctx, this.v4Pos.x + 32, road2CenterY);
    }
    if (v05.active) {
      this.drawVehicleSprite(ctx, this.v5Pos.x, road2CenterY, 'V-05', 'DRIFT 4A', 'SAFE', 400, 60, 30, '#334155', '#64748b');
      this.drawSecondaryHeadlight(ctx, this.v5Pos.x + 30, road2CenterY);
    }
  }

  drawSecondaryHeadlight(ctx, originX, originY) {
    ctx.save();
    const beamLen = 65;
    const grad = ctx.createRadialGradient(originX, originY, 4, originX + beamLen, originY, beamLen);
    grad.addColorStop(0, 'rgba(255, 255, 200, 0.25)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX, originY - 8);
    ctx.lineTo(originX + beamLen, originY - 16);
    ctx.lineTo(originX + beamLen, originY + 16);
    ctx.lineTo(originX, originY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * 8. Bedrock Hazards (Potholes, Uneven Road, Road Edge)
   */
  drawTerrainHazards(ctx, w, road1CenterY, turnCurvatureY) {
    if (this.hazards.pothole && this.hazards.pothole.detected) {
      const px = w * 0.72;
      const py = road1CenterY + 12 + turnCurvatureY * 0.2;

      ctx.save();
      // Dark irregular crater
      ctx.fillStyle = '#020408';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 26, 12, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rock rubble debris inside
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px - 10, py - 4, 4, 4);
      ctx.fillRect(px + 4, py + 2, 5, 4);
      ctx.fillRect(px - 2, py + 3, 3, 3);

      // Floating hazard badge
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🕳️ POTHOLE HAZARD', px, py - 18);
      ctx.restore();
    }
  }

  /**
   * 9. Volumetric Vehicle Headlights with Dust Scattering
   */
  drawHeadlights(ctx, originX, originY, w) {
    if (!this.headlightActive) return;

    const darknessFactor = Math.max(0.3, 1 - (this.ldrValue / 1000));
    const beamLength = Math.min(360, (w - originX) * 0.88);
    const beamAngle = 0.32;

    const grad = ctx.createRadialGradient(
      originX, originY, 6,
      originX + beamLength * 0.65, originY, beamLength
    );
    grad.addColorStop(0, `rgba(255, 255, 210, ${0.55 * darknessFactor})`);
    grad.addColorStop(0.4, `rgba(255, 245, 170, ${0.25 * darknessFactor})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(originX, originY - 12);
    ctx.lineTo(originX + beamLength, originY - Math.tan(beamAngle) * beamLength);
    ctx.lineTo(originX + beamLength, originY + Math.tan(beamAngle) * beamLength);
    ctx.lineTo(originX, originY + 12);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  /**
   * 10. Sonar (Front) and Radar (Rear)
   */
  drawFrontSonar(ctx, originX, originY, targetBumperX) {
    const frontV = this.vehicles.front;
    let sonarColor = 'rgba(16, 185, 129, ';
    if (frontV.status === 'WARNING') sonarColor = 'rgba(245, 158, 11, ';
    if (frontV.status === 'DANGER' || frontV.status === 'CRITICAL') sonarColor = 'rgba(239, 68, 68, ';

    const maxArcDist = Math.max(16, targetBumperX - originX);

    ctx.save();
    const waveStep = Math.max(14, maxArcDist / 5);
    for (let r = 16; r <= maxArcDist + 4; r += waveStep) {
      const waveAlpha = Math.max(0.15, (1 - (r / (maxArcDist + 10))) * 0.7 + Math.sin(this.pulsePhase + r * 0.1) * 0.2);
      ctx.strokeStyle = `${sonarColor}${waveAlpha})`;
      ctx.lineWidth = (frontV.status === 'CRITICAL' || frontV.status === 'DANGER') ? 2.8 : 1.6;

      ctx.beginPath();
      ctx.arc(originX, originY, r, -0.38, 0.38);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRearRadar(ctx, originX, originY, targetBumperX) {
    const rearV = this.vehicles.rear;
    let radarColor = 'rgba(6, 182, 212, ';
    if (rearV.status === 'WARNING') radarColor = 'rgba(245, 158, 11, ';
    if (rearV.status === 'DANGER' || rearV.status === 'CRITICAL') radarColor = 'rgba(239, 68, 68, ';

    const maxArcDist = Math.max(16, originX - targetBumperX);

    ctx.save();
    const waveStep = Math.max(14, maxArcDist / 5);
    for (let r = 16; r <= maxArcDist + 4; r += waveStep) {
      const waveAlpha = Math.max(0.15, (1 - (r / (maxArcDist + 10))) * 0.65 + Math.sin(this.pulsePhase + r * 0.1) * 0.2);
      ctx.strokeStyle = `${radarColor}${waveAlpha})`;
      ctx.lineWidth = (rearV.status === 'CRITICAL' || rearV.status === 'DANGER') ? 2.8 : 1.5;

      ctx.beginPath();
      ctx.arc(originX, originY, r, Math.PI - 0.38, Math.PI + 0.38);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 11. Visual Red Safety Corridor between vehicles at Critical Proximity
   */
  drawSafetyCorridor(ctx, startX, endX, centerY, vHeight) {
    const corridorW = Math.max(18, endX - startX);
    ctx.save();

    // Pulsing Red Buffer Box
    const alpha = 0.25 + Math.sin(this.pulsePhase * 8) * 0.15;
    ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);

    ctx.strokeRect(startX, centerY - vHeight / 2 - 4, corridorW, vHeight + 8);
    ctx.fillRect(startX, centerY - vHeight / 2 - 4, corridorW, vHeight + 8);
    ctx.setLineDash([]);

    // Hazard Stripes in safety corridor
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = startX + 6; x < endX; x += 12) {
      ctx.moveTo(x, centerY - vHeight / 2 - 4);
      ctx.lineTo(x + 8, centerY + vHeight / 2 + 4);
    }
    ctx.stroke();

    // Floating Buffer Tag
    ctx.fillStyle = '#fee2e2';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CRITICAL BUFFER: 45 cm', startX + corridorW / 2, centerY - vHeight / 2 - 8);
    ctx.restore();
  }

  /**
   * 12. Wheel Dust Particle System (Trails behind moving vehicles)
   */
  updateAndDrawWheelDust(ctx, v1X, v1Y, v1W, v1H) {
    // Generate new puffs when vehicle is moving
    if (this.isPlaying && this.speed > 0) {
      if (Math.random() < 0.45) {
        this.wheelDust.push({
          x: v1X - v1W / 2 + (Math.random() - 0.5) * 6,
          y: v1Y + v1H / 2 + 2,
          radius: Math.random() * 3 + 2,
          alpha: 0.45,
          speedX: -(this.speed / 18.0) * 1.5 - Math.random() * 0.5,
          speedY: (Math.random() - 0.5) * 0.3
        });
      }
    }

    // Update and draw existing dust puffs
    ctx.save();
    for (let i = this.wheelDust.length - 1; i >= 0; i--) {
      const p = this.wheelDust[i];
      p.x += p.speedX;
      p.y += p.speedY;
      p.radius += 0.25;
      p.alpha -= 0.015;

      if (p.alpha <= 0) {
        this.wheelDust.splice(i, 1);
        continue;
      }

      ctx.fillStyle = `rgba(180, 160, 135, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * 13. Primary Corridor Vehicles (V-02 Front, V-03 Rear)
   * ALL vehicles face and travel FORWARD to the right (Eastbound ->)
   */
  drawPrimaryCorridorVehicles(ctx, v1X, v1Y, v1W, v1H, road1CenterY, turnCurvatureY) {
    const frontV = this.vehicles.front;
    const rearV  = this.vehicles.rear;

    // --- FRONT VEHICLE (V-02) ---
    if (frontV && frontV.active) {
      const isCritical = (frontV.status === 'CRITICAL');
      const isDanger   = (frontV.status === 'DANGER');
      const isWarning  = (frontV.status === 'WARNING');

      const colFill   = isCritical ? '#dc2626' : (isDanger ? '#e11d48' : (isWarning ? '#d97706' : '#475569'));
      const colStroke = isCritical ? '#ef4444' : (isDanger ? '#fb7185' : (isWarning ? '#f59e0b' : '#94a3b8'));

      // Draw V-02 facing forward to the right (direction = 1)
      this.drawVehicleSprite(
        ctx,
        this.frontVPos.x,
        road1CenterY + turnCurvatureY * 0.2,
        frontV.id,
        'FRONT VEHICLE',
        frontV.status,
        frontV.distance,
        74,
        42,
        colFill,
        colStroke,
        1, // FORWARD FACING!
        (frontV.status !== 'SAFE') // Brake lights ON when hazard!
      );

      // Distance Tether connecting V-01 front bumper to V-02 rear bumper
      this.drawTether(ctx, v1X + v1W / 2, v1Y, this.frontVPos.x - 37, road1CenterY, frontV.distance, frontV.status, 'FRONT');
    }

    // --- REAR VEHICLE (V-03) ---
    if (rearV && rearV.active) {
      const isCritical = (rearV.status === 'CRITICAL');
      const isDanger   = (rearV.status === 'DANGER');
      const isWarning  = (rearV.status === 'WARNING');

      const colFill   = isCritical ? '#dc2626' : (isDanger ? '#e11d48' : (isWarning ? '#d97706' : '#475569'));
      const colStroke = isCritical ? '#ef4444' : (isDanger ? '#fb7185' : (isWarning ? '#f59e0b' : '#94a3b8'));

      // Draw V-03 facing forward to the right (direction = 1)
      this.drawVehicleSprite(
        ctx,
        this.rearVPos.x,
        road1CenterY + turnCurvatureY * 0.2,
        rearV.id,
        'REAR VEHICLE',
        rearV.status,
        rearV.distance,
        74,
        42,
        colFill,
        colStroke,
        1, // FORWARD FACING!
        false
      );

      // Distance Tether connecting V-01 rear bumper to V-03 front bumper
      this.drawTether(ctx, v1X - v1W / 2, v1Y, this.rearVPos.x + 37, road1CenterY, rearV.distance, rearV.status, 'REAR');
    }
  }

  /**
   * Detailed Vehicle Sprite Renderer (Facing Forward Eastbound ->)
   */
  drawVehicleSprite(ctx, cx, cy, id, position, status, dist, w = 74, h = 42, fillCol = '#475569', strokeCol = '#94a3b8', dir = 1, brakeLights = false) {
    ctx.save();
    ctx.translate(cx, cy);

    const isCritical = (status === 'CRITICAL' || status === 'DANGER');

    // Danger strobe beacon halo
    if (isCritical) {
      const strobe = Math.sin(this.pulsePhase * 8) > 0;
      ctx.fillStyle = strobe ? 'rgba(239, 68, 68, 0.45)' : 'rgba(239, 68, 68, 0.12)';
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chassis body
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w/2, -h/2, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Haul Bed / Cargo Bay (Left/Rear)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-w/2 + 6, -h/2 + 6, w - 32, h - 12);

    // Driver Cab (Right/Front when dir = 1)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w/2 - 24, -h/2 + 7, 18, h - 14);

    // Front Windshield (Blue tinted)
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(w/2 - 14, -h/2 + 9, 7, h - 18);

    // Heavy Mining Tires
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-w/2 + 8, -h/2 - 6, 16, 6);
    ctx.fillRect(w/2 - 24, -h/2 - 6, 16, 6);
    ctx.fillRect(-w/2 + 8, h/2, 16, 6);
    ctx.fillRect(w/2 - 24, h/2, 16, 6);

    // Front Headlights (Pointing Right ->)
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w/2 - 2, -h/2 + 9, 3, 5);
    ctx.fillRect(w/2 - 2, h/2 - 14, 3, 5);

    // Rear Taillights (On Left/Rear)
    ctx.fillStyle = brakeLights ? '#ef4444' : '#7f1d1d';
    if (brakeLights) {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 8;
    }
    ctx.fillRect(-w/2, -h/2 + 9, 3, 6);
    ctx.fillRect(-w/2, h/2 - 15, 3, 6);
    ctx.shadowBlur = 0;

    // ID Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${id}`, -w/2 + 24, -4);

    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = isCritical ? '#fecaca' : '#cbd5e1';
    ctx.fillText(`${Math.round(dist)} cm`, -w/2 + 24, 7);

    // Overhead tag
    ctx.font = 'bold 7.5px monospace';
    ctx.fillStyle = strokeCol;
    ctx.fillText(position, 0, -h/2 - 6);

    ctx.restore();
  }

  /**
   * 14. Monitored Main Vehicle V-01 (Golden-Amber Industrial Mining Hauler)
   */
  drawVehicleV01(ctx, cx, cy, width, height) {
    ctx.save();
    ctx.translate(cx, cy);

    // 1. Monitored Safety Halo Ring (Cyan Pulsing Shield)
    const haloGlow = 8 + Math.sin(this.pulsePhase * 2.5) * 4;
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = haloGlow;
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.7)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-width/2 - 5, -height/2 - 5, width + 10, height + 10, 8);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 2. Chassis (Industrial Golden Amber Mining Truck)
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-width/2, -height/2, width, height, 6);
    ctx.fill();
    ctx.stroke();

    // 3. Haul Bed (Cargo section on left/rear)
    ctx.fillStyle = '#1c2436';
    ctx.fillRect(-width/2 + 6, -height/2 + 6, width - 34, height - 12);

    // 4. Driver Cabin (Front right - facing East ->)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(width/2 - 26, -height/2 + 7, 20, height - 14);

    // Front Windshield
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(width/2 - 15, -height/2 + 9, 8, height - 18);

    // Emergency Brake Skid Marks (Drawn behind wheels when car stops on high risk)
    const isEmergencyStop = (this.speed === 0 && (this.alertLevel === 'CRITICAL' || this.collisionAvoidanceEngaged || this.emergencyBrakeActive));
    if (isEmergencyStop) {
      ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
      ctx.fillRect(-width/2 - 44, -height/2 - 5, 46, 5);
      ctx.fillRect(-width/2 - 44, height/2, 46, 5);

      // Light tire friction smoke puff
      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.beginPath();
      ctx.arc(-width/2 - 14, -height/2 - 2, 7, 0, Math.PI * 2);
      ctx.arc(-width/2 - 14, height/2 + 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Heavy Mining Tires
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-width/2 + 10, -height/2 - 6, 18, 6);
    ctx.fillRect(width/2 - 25, -height/2 - 6, 18, 6);
    ctx.fillRect(-width/2 + 10, height/2, 18, 6);
    ctx.fillRect(width/2 - 25, height/2, 18, 6);

    // Rotating Wheel Treads & Hub Spokes (when driving forward)
    if (this.speed > 0) {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      const roll = (this.worldScrollX * 2.2) % 6;
      [-width/2 + 10, width/2 - 25].forEach(tx => {
        for (let off = 2 + roll; off < 16; off += 5) {
          ctx.beginPath();
          ctx.moveTo(tx + off, -height/2 - 6);
          ctx.lineTo(tx + off, -height/2);
          ctx.moveTo(tx + off, height/2);
          ctx.lineTo(tx + off, height/2 + 6);
          ctx.stroke();
        }
      });
    }

    // Front sensor probe (Ultrasonic HC-SR04 on Front Bumper)
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(width/2 - 2, -6, 6, 12);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(width/2 + 4, -3, 2, 0, Math.PI * 2);
    ctx.arc(width/2 + 4, 3, 2, 0, Math.PI * 2);
    ctx.fill();

    // Rear sensor probe (Radar)
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(-width/2 - 4, -5, 4, 10);

    // Headlight lenses
    ctx.fillStyle = this.headlightActive ? '#fef08a' : '#78716c';
    ctx.fillRect(width/2 - 2, -height/2 + 9, 3, 5);
    ctx.fillRect(width/2 - 2, height/2 - 14, 3, 5);

    // Emergency Brake Lights (Intense red glowing flare when stopping)
    if (isEmergencyStop || this.speed === 0) {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#ff2222';
    } else {
      ctx.fillStyle = '#991b1b';
      ctx.shadowBlur = 0;
    }
    ctx.fillRect(-width/2 - 2, -height/2 + 8, 4, 8);
    ctx.fillRect(-width/2 - 2, height/2 - 16, 4, 8);
    ctx.shadowBlur = 0;

    // Vehicle ID Label "V-01"
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('V-01', -width/2 + 25, 0);

    // Overhead Badge: "MONITORED"
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 8.5px monospace';
    ctx.fillText('MONITORED VEHICLE', -width/2 + 25, -height/2 - 8);

    // Dynamic Motion HUD Badge Above Vehicle
    if (isEmergencyStop) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 8.5px monospace';
      ctx.fillText('🛑 EMERGENCY STOP (0 km/h)', -width/2 + 25, -height/2 - 20);
    } else if (this.speed > 0) {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(`▶▶ FORWARD: ${Math.round(this.speed)} km/h`, -width/2 + 25, -height/2 - 20);
    }

    // Status Roof Beacon
    const isCrit = (this.alertLevel === 'CRITICAL' || this.alertLevel === 'DANGER' || isEmergencyStop);
    const isWarn = (this.alertLevel === 'WARNING');
    ctx.fillStyle = isCrit ? '#ef4444' : (isWarn ? '#f59e0b' : '#10b981');
    ctx.beginPath();
    ctx.arc(width/2 - 16, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawTether(ctx, startX, startY, endX, endY, dist, status, pos) {
    ctx.save();
    let col = '#10b981';
    if (status === 'WARNING') col = '#f59e0b';
    if (status === 'DANGER' || status === 'CRITICAL') col = '#ef4444';

    ctx.strokeStyle = col;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    const label = `${pos}: ${Math.round(dist)} cm`;

    ctx.font = 'bold 9px monospace';
    const textW = ctx.measureText(label).width;

    ctx.fillStyle = '#0c101d';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(midX - textW/2 - 4, midY - 18, textW + 8, 14, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, midX, midY - 11);
    ctx.restore();
  }

  /**
   * 15. Atmospheric Mine Dust & Smoke Layers
   */
  drawAtmosphere(ctx, w, h) {
    ctx.save();

    // Ambient floating dust particles
    this.ambientDust.forEach(p => {
      if (this.isPlaying) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.x < 0) p.x = w;
        if (p.y > h - 25) p.y = 25;
        if (p.y < 25) p.y = h - 25;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220, 205, 175, ${p.alpha})`;
      ctx.fill();
    });

    // Simulated Smoke / Haze Layers
    if (this.environment.smoke > 20 || this.visibilityPct < 85) {
      const smokeAlpha = Math.min(0.48, (100 - this.visibilityPct) / 130);
      ctx.fillStyle = `rgba(60, 65, 75, ${smokeAlpha})`;
      ctx.fillRect(0, 20, w, h - 40);

      // Rolling translucent smoke bands
      ctx.fillStyle = `rgba(80, 85, 95, ${smokeAlpha * 0.5})`;
      for (let y = 40; y < h - 40; y += 70) {
        ctx.fillRect(0, y, w, 35);
      }
    }
    ctx.restore();
  }

  drawActionGuidance(ctx, vX, vY) {
    if (this.alertLevel === 'SAFE') return;

    ctx.save();
    ctx.translate(vX, vY);

    if (this.safetyAction === 'MOVE LEFT') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('⬆ MOVE LEFT', -28, -36);
    } else if (this.safetyAction === 'MOVE RIGHT') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('⬇ MOVE RIGHT', -28, 46);
    } else if (this.safetyAction === 'SLOW DOWN') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('⚠️ SLOW DOWN', -34, -36);
    } else if (this.safetyAction === 'STOP' || this.safetyAction === 'DANGER') {
      ctx.fillStyle = '#ff4d4d';
      ctx.font = 'bold 14px sans-serif';
      const blink = Math.sin(this.pulsePhase * 6) > 0;
      if (blink) {
        ctx.fillText('🛑 STOP IMMEDIATELY', -64, -36);
      }
    }
    ctx.restore();
  }

  drawCollisionAvoidanceBanner(ctx, w, h) {
    ctx.save();
    const boxW = Math.min(560, w - 40);
    const boxH = 50;
    const boxX = (w - boxW) / 2;
    const boxY = 24;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ff4d4d';
    ctx.font = 'bold 12.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛑 HIGH RISK DETECTED — CAR EMERGENCY STOPPED (0 KM/H)', w / 2, boxY + 17);

    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText('V-01 HALTED // BUFFER: 45 cm (COLLISION AVERTED — SAFETY SYSTEM ENGAGED)', w / 2, boxY + 35);
    ctx.restore();
  }

  drawPausedWatermark(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 24, 0.75)';
    ctx.fillRect(w / 2 - 120, h / 2 - 22, 240, 44);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w / 2 - 120, h / 2 - 22, 240, 44);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸ SIMULATION PAUSED', w / 2, h / 2);
    ctx.restore();
  }

  drawEnvironmentHud(ctx, w, h) {
    ctx.save();
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.textAlign = 'left';
    ctx.fillText('UNDERGROUND MINE // SECTOR: DRIFT 4B // TUNNEL: T-02 // ROAD: ACTIVE', 14, h - 8);

    ctx.textAlign = 'right';
    const visCol = this.visibilityStatus === 'CLEAR' ? '#34d399' : (this.visibilityStatus === 'MODERATE' ? '#fbbf24' : '#ef4444');
    ctx.fillStyle = visCol;
    ctx.fillText(`AIR VISIBILITY: ${this.visibilityPct}% [${this.visibilityStatus}] // MINE DUST: ${this.environment.dust} mg/m³`, w - 14, h - 8);
    ctx.restore();
  }
}

window.MineVisualizer = MineVisualizer;
