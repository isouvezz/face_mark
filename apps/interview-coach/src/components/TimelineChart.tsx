import React, { useRef, useEffect } from 'react';
import type { TimelineEntry } from '@face-mark/interview-coach';

interface TimelineChartProps {
  entries: TimelineEntry[];
  questionBoundaries?: Array<{ ts: number; label: string }>;
}

const COLORS = {
  attention: '#6366f1',
  volume: '#22c55e',
  speakingRatio: '#f59e0b',
  pitchVariance: '#ef4444',
};

export function TimelineChart({ entries, questionBoundaries }: TimelineChartProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || entries.length < 2) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const pad = { top: 20, right: 20, bottom: 30, left: 40 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Time range
    const tMin = entries[0].ts;
    const tMax = entries[entries.length - 1].tsEnd;
    const tRange = tMax - tMin || 1;

    const xOf = (t: number) => pad.left + ((t - tMin) / tRange) * plotW;
    const yOf = (v: number, max: number) => pad.top + plotH - (v / max) * plotH;

    // Grid
    ctx.strokeStyle = '#2a2a3e';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (plotH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();
    }

    // Question boundaries
    if (questionBoundaries) {
      ctx.strokeStyle = '#555570';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (const qb of questionBoundaries) {
        const x = xOf(qb.ts);
        ctx.beginPath();
        ctx.moveTo(x, pad.top);
        ctx.lineTo(x, h - pad.bottom);
        ctx.stroke();

        ctx.fillStyle = '#8888aa';
        ctx.font = '10px sans-serif';
        ctx.fillText(qb.label, x + 4, pad.top + 12);
      }
      ctx.setLineDash([]);
    }

    // Draw line
    const drawLine = (
      getValue: (e: TimelineEntry) => number,
      max: number,
      color: string,
    ) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      entries.forEach((e, i) => {
        const x = xOf((e.ts + e.tsEnd) / 2);
        const y = yOf(Math.min(getValue(e), max), max);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    drawLine((e) => e.attentionScore, 100, COLORS.attention);
    drawLine((e) => e.volume * 500, 100, COLORS.volume); // scaled for visibility
    drawLine((e) => e.speakingRatio * 100, 100, COLORS.speakingRatio);
    drawLine((e) => e.pitchVariance * 100, 100, COLORS.pitchVariance);

    // Time labels
    ctx.fillStyle = '#8888aa';
    ctx.font = '10px sans-serif';
    const totalSeconds = Math.ceil(tRange / 1000);
    const step = Math.max(Math.ceil(totalSeconds / 10), 1);
    for (let s = 0; s <= totalSeconds; s += step) {
      const x = xOf(tMin + s * 1000);
      const m = Math.floor(s / 60);
      const sec = s % 60;
      ctx.fillText(
        `${m}:${sec.toString().padStart(2, '0')}`,
        x - 12,
        h - pad.bottom + 16,
      );
    }

    // Legend
    const legends = [
      { label: 'Attention', color: COLORS.attention },
      { label: 'Volume', color: COLORS.volume },
      { label: 'Speaking', color: COLORS.speakingRatio },
      { label: 'Pitch Var.', color: COLORS.pitchVariance },
    ];
    let lx = pad.left;
    ctx.font = '11px sans-serif';
    for (const leg of legends) {
      ctx.fillStyle = leg.color;
      ctx.fillRect(lx, 4, 12, 3);
      ctx.fillStyle = '#8888aa';
      ctx.fillText(leg.label, lx + 16, 10);
      lx += ctx.measureText(leg.label).width + 28;
    }
  }, [entries, questionBoundaries]);

  if (entries.length < 2) {
    return (
      <div className="timeline-container">
        <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
          타임라인 데이터가 충분하지 않습니다
        </p>
      </div>
    );
  }

  return (
    <div className="timeline-container">
      <canvas ref={canvasRef} className="timeline-canvas" />
    </div>
  );
}
