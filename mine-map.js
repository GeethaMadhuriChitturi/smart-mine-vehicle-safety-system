/**
 * Underground GPS / Mine Positioning Map Visualizer
 * Smart Mine Vehicle Safety System (SMVSS) - SIH Industrial Prototype
 * 
 * Provides a clear, dedicated underground positioning map:
 * - Schematic mine drift network: Drift 4B (primary), Drift 4A (secondary), Crosscuts #01-#05
 * - Real-time animated markers for V-01 (monitored vehicle), V-02 (front), V-03 (rear), V-04/V-05 (bypass)
 * - Hazard waypoints: Potholes, sharp turns, restricted zones, destination
 * - Live digital telemetry: Simulated Mine Position, Sector, Tunnel, Heading, Speed, Distance to Destination
 */
class MinePositionMap {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.width = 0;
    this.height = 0;

    // Simulation tracking data
    this.v1Progress = 0.42; // progress along Drift 4B (0.0 to 1.0)
    this.v2Progress = 0.65;
    this.v3Progress = 0.22;
    this.v4Progress = 0.35;
    this.v5Progress = 0.78;

    this.speed = 18;
    this.heading = "092° (EAST)";
    this.sector = "Drift 4B // Haulage Face";
    this.tunnel = "T-02";
    this.distToDest = 340; // meters
    this.positionMeters = 482; // meters along drift
    this.trafficMode = 'TWO_VEHICLE';

    this.hazards = {
      pothole: false,
      turning: 'NONE', // 'NONE', 'LEFT', 'RIGHT'
      lowLight: false
    };

    this.pulsePhase = 0;

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    this.startRenderLoop();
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
    this.speed = telemetry.speed || 0;
    this.sector = telemetry.zone || "Drift 4B";
    this.tunnel = telemetry.tunnel || "T-02";
    if (telemetry.trafficMode) this.trafficMode = telemetry.trafficMode;

    // Advance position smoothly based on speed
    if (telemetry.isPlaying) {
      const delta = (this.speed / 3600) * 0.08;
      this.v1Progress = (this.v1Progress + delta) % 1.0;
      this.positionMeters = Math.round(350 + this.v1Progress * 400);
      this.distToDest = Math.max(20, Math.round(750 - this.positionMeters));
    }

    // Relative offsets for front and rear vehicles
    if (telemetry.frontDistance !== undefined) {
      const frontOffset = (telemetry.frontDistance / 400) * 0.22;
      this.v2Progress = (this.v1Progress + frontOffset) % 1.0;
    }
    if (telemetry.rearDistance !== undefined) {
      const rearOffset = (telemetry.rearDistance / 400) * 0.22;
      this.v3Progress = (this.v1Progress - rearOffset + 1.0) % 1.0;
    }

    if (telemetry.hazards) {
      this.hazards.pothole = !!telemetry.hazards.pothole?.detected;
    }
    if (telemetry.roadGeometry) {
      this.hazards.turning = telemetry.roadGeometry.type || 'NONE';
      if (this.hazards.turning === 'LEFT_TURN') {
        this.heading = "068° (ENE)";
      } else if (this.hazards.turning === 'RIGHT_TURN') {
        this.heading = "118° (ESE)";
      } else {
        this.heading = "092° (EAST)";
      }
    }
  }

  startRenderLoop() {
    const loop = () => {
      this.pulsePhase += 0.04;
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

    // 1. Dark Blueprint Mine Background
    ctx.fillStyle = '#080d16';
    ctx.fillRect(0, 0, w, h);

    // Gridlines (Mine Survey Grid)
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.07)';
    ctx.lineWidth = 1;
    const gridSize = 24;
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 2. Compass Rose (North Arrow)
    this.drawCompass(ctx, w - 32, 28);

    // 3. Mine Drift Geometry
    // Top: Drift 4A (Secondary Bypass Corridor)
    // Bottom: Drift 4B (Primary Monitored Haulage Corridor)
    const drift4AY = h * 0.32;
    const drift4BY = h * 0.68;
    const driftWidth = 20;

    // Road 4A (Secondary Bypass Corridor)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = driftWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, drift4AY);
    ctx.lineTo(w - 24, drift4AY);
    ctx.stroke();

    // Road 4B (Primary Monitored Corridor with turn curvature)
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = driftWidth;
    ctx.beginPath();
    ctx.moveTo(24, drift4BY);
    // Draw mild curvature in middle
    const midX = w * 0.55;
    const turnOffsetY = (this.hazards.turning === 'LEFT_TURN') ? -14 : (this.hazards.turning === 'RIGHT_TURN' ? 14 : 0);
    ctx.quadraticCurveTo(midX, drift4BY + turnOffsetY, w - 24, drift4BY);
    ctx.stroke();

    // Road 4B Centerline
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(24, drift4BY);
    ctx.quadraticCurveTo(midX, drift4BY + turnOffsetY, w - 24, drift4BY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Connecting Crosscuts (#01 to #05)
    const crosscuts = [0.15, 0.32, 0.50, 0.68, 0.85];
    crosscuts.forEach((pct, idx) => {
      const cx = 24 + pct * (w - 48);
      ctx.strokeStyle = '#131e32';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx, drift4AY);
      ctx.lineTo(cx, drift4BY);
      ctx.stroke();

      // Crosscut labels
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`XC #${idx + 1}`, cx, (drift4AY + drift4BY) / 2 + 2);
    });

    // 5. Corridor Name Labels
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DRIFT 4A // SECONDARY BYPASS', 24, drift4AY - 14);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('DRIFT 4B // PRIMARY MONITORED CORRIDOR', 24, drift4BY - 14);

    // 6. Hazard Markers on Map
    // Pothole marker
    const potholeX = 24 + 0.62 * (w - 48);
    const potholeY = drift4BY + 2;
    ctx.fillStyle = this.hazards.pothole ? '#ef4444' : '#64748b';
    ctx.beginPath();
    ctx.arc(potholeX, potholeY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 6.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🕳️', potholeX, potholeY + 3);

    // Destination Flag
    const destX = w - 34;
    const destY = drift4BY;
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏁', destX, destY + 4);

    // 7. Render Vehicles on Map
    // Helper to get coordinates on Drift 4B curve
    const getPointOnDrift4B = (progress) => {
      const x = 24 + progress * (w - 48);
      const t = progress;
      const y = (1 - t) * (1 - t) * drift4BY + 2 * (1 - t) * t * (drift4BY + turnOffsetY) + t * t * drift4BY;
      return { x, y };
    };

    // V-02 (Front Vehicle)
    const v2Pos = getPointOnDrift4B(this.v2Progress);
    this.drawVehicleBlip(ctx, v2Pos.x, v2Pos.y, 'V-02', '#ef4444', 4.5);

    // V-03 (Rear Vehicle - only if active)
    if (this.trafficMode === 'THREE_VEHICLE' || this.trafficMode === 'FLEET') {
      const v3Pos = getPointOnDrift4B(this.v3Progress);
      this.drawVehicleBlip(ctx, v3Pos.x, v3Pos.y, 'V-03', '#f59e0b', 4.5);
    }

    // Secondary Fleet Vehicles (V-04, V-05 - only if in FLEET mode)
    if (this.trafficMode === 'FLEET') {
      const v4X = 24 + this.v4Progress * (w - 48);
      this.drawVehicleBlip(ctx, v4X, drift4AY, 'V-04', '#94a3b8', 4.0);
      const v5X = 24 + this.v5Progress * (w - 48);
      this.drawVehicleBlip(ctx, v5X, drift4AY, 'V-05', '#94a3b8', 4.0);
    }

    // V-01 (Monitored Main Vehicle) - Rendered with prominent pulsing radar ring
    const v1Pos = getPointOnDrift4B(this.v1Progress);
    const haloRadius = 7 + Math.sin(this.pulsePhase * 3) * 3;
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(v1Pos.x, v1Pos.y, haloRadius, 0, Math.PI * 2);
    ctx.stroke();

    this.drawVehicleBlip(ctx, v1Pos.x, v1Pos.y, 'V-01 (YOU)', '#06b6d4', 6.0, true);

    // 8. Route Guidance Path
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(v1Pos.x, v1Pos.y);
    ctx.lineTo(destX, destY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 9. Digital Map Overlay Strip (Bottom HUD)
    this.drawMapHud(ctx, w, h);
  }

  drawVehicleBlip(ctx, x, y, label, color, radius, isMain = false) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = isMain ? 10 : 4;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Direction arrow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + radius + 1, y);
    ctx.lineTo(x + radius - 2, y - 2);
    ctx.lineTo(x + radius - 2, y + 2);
    ctx.closePath();
    ctx.fill();

    // Label tag
    ctx.fillStyle = isMain ? '#38bdf8' : '#e2e8f0';
    ctx.font = `bold ${isMain ? '8.5px' : '7.5px'} monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - radius - 3);
    ctx.restore();
  }

  drawCompass(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -13);
    ctx.restore();
  }

  drawMapHud(ctx, w, h) {
    const barY = h - 22;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.88)';
    ctx.fillRect(0, barY, w, 22);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, barY);
    ctx.lineTo(w, barY);
    ctx.stroke();

    ctx.font = 'bold 7.5px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`POS: ${this.positionMeters}m [SIMULATED MINE GPS]`, 12, barY + 11);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`ZONE: ${this.sector}`, w * 0.38, barY + 11);

    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`HDG: ${this.heading}`, w * 0.65, barY + 11);

    ctx.fillStyle = '#34d399';
    ctx.textAlign = 'right';
    ctx.fillText(`DEST: ${this.distToDest}m // 🏁 FACE #12`, w - 12, barY + 11);
  }
}

window.MinePositionMap = MinePositionMap;
