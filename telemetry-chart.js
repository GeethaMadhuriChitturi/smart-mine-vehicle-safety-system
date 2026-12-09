/**
 * High-Performance Telemetry Strip Chart (Canvas 2D)
 * Plots live rolling history of Ultrasonic Distance (cm) and LDR Luminosity.
 */
class TelemetryChart {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.maxPoints = 40;
    this.history = []; // { time: '12:00:00', distance: 300, ldr: 600 }

    // Seed initial historical points so chart starts full
    const now = Date.now();
    for (let i = this.maxPoints; i >= 0; i--) {
      const t = new Date(now - i * 1000);
      const timeStr = t.toTimeString().split(' ')[0];
      this.history.push({
        time: timeStr,
        distance: 310 + Math.sin(i * 0.3) * 20,
        ldr: 620 + Math.cos(i * 0.2) * 40
      });
    }

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    this.draw();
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

  pushPoint(distance, ldr) {
    const timeStr = new Date().toTimeString().split(' ')[0];
    this.history.push({
      time: timeStr,
      distance: Math.max(10, Math.min(400, distance)),
      ldr: Math.max(0, Math.min(1023, ldr))
    });

    if (this.history.length > this.maxPoints) {
      this.history.shift();
    }

    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    const padLeft = 44;
    const padRight = 50;
    const padTop = 18;
    const padBottom = 26;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    // 1. Threshold Background Tint Bands (Distance)
    // 0 - 100cm = Danger
    const yDanger = padTop + chartH * (1 - 100 / 400);
    const yWarning = padTop + chartH * (1 - 250 / 400);

    // Danger zone
    ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
    ctx.fillRect(padLeft, yDanger, chartW, (padTop + chartH) - yDanger);

    // Warning zone
    ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
    ctx.fillRect(padLeft, yWarning, chartW, yDanger - yWarning);

    // Safe zone
    ctx.fillStyle = 'rgba(16, 185, 129, 0.04)';
    ctx.fillRect(padLeft, padTop, chartW, yWarning - padTop);

    // 2. Horizontal Grid Lines & Y-Axis Labels
    const yTicks = [0, 100, 200, 300, 400];
    ctx.strokeStyle = '#1a2236';
    ctx.lineWidth = 1;
    ctx.font = '10px monospace';
    ctx.fillStyle = '#64748b';

    yTicks.forEach(tick => {
      const y = padTop + chartH * (1 - tick / 400);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + chartW, y);
      ctx.stroke();

      // Left axis label: Distance (cm)
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${tick}cm`, padLeft - 6, y);

      // Right axis label: LDR (ADC scaled 0-1000)
      const ldrEquivalent = Math.round((tick / 400) * 1023);
      ctx.textAlign = 'left';
      ctx.fillText(`${ldrEquivalent}`, padLeft + chartW + 6, y);
    });

    // Vertical Time Labels (every 10 points)
    const stepX = chartW / (this.maxPoints - 1);
    this.history.forEach((pt, i) => {
      if (i % 10 === 0 || i === this.history.length - 1) {
        const x = padLeft + i * stepX;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(pt.time, x, padTop + chartH + 8);
      }
    });

    // 3. Draw LDR Line (Yellow dashed line)
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    this.history.forEach((pt, i) => {
      const x = padLeft + i * stepX;
      const y = padTop + chartH * (1 - pt.ldr / 1023);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // 4. Draw Ultrasonic Distance Line & Area (Cyan glow)
    const distGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
    distGrad.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
    distGrad.addColorStop(1, 'rgba(6, 182, 212, 0.01)');

    ctx.save();
    ctx.beginPath();
    this.history.forEach((pt, i) => {
      const x = padLeft + i * stepX;
      const y = padTop + chartH * (1 - pt.distance / 400);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    // Complete fill path
    ctx.lineTo(padLeft + (this.history.length - 1) * stepX, padTop + chartH);
    ctx.lineTo(padLeft, padTop + chartH);
    ctx.closePath();
    ctx.fillStyle = distGrad;
    ctx.fill();

    // Distance line stroke
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    this.history.forEach((pt, i) => {
      const x = padLeft + i * stepX;
      const y = padTop + chartH * (1 - pt.distance / 400);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Pulse dot at current tip
    if (this.history.length > 0) {
      const lastPt = this.history[this.history.length - 1];
      const tipX = padLeft + (this.history.length - 1) * stepX;
      const tipY = padTop + chartH * (1 - lastPt.distance / 400);

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Chart Legend Header
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('— Ultrasonic Distance (cm)', padLeft, padTop - 6);

    ctx.fillStyle = '#f59e0b';
    ctx.fillText('--- LDR Light Level (ADC)', padLeft + 190, padTop - 6);
  }
}

window.TelemetryChart = TelemetryChart;
