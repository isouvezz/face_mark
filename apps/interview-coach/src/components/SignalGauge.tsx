import React from 'react';

interface SignalGaugeProps {
  label: string;
  value: number;
  max?: number;
  unit?: string;
  color?: string;
  decimals?: number;
}

function getColor(ratio: number, invert = false): string {
  const r = invert ? 1 - ratio : ratio;
  if (r >= 0.7) return 'var(--success)';
  if (r >= 0.4) return 'var(--warning)';
  return 'var(--danger)';
}

export function SignalGauge({
  label,
  value,
  max = 100,
  unit = '',
  color,
  decimals = 0,
}: SignalGaugeProps): React.JSX.Element {
  const ratio = Math.min(value / max, 1);
  const barColor = color ?? getColor(ratio);
  const display = decimals > 0 ? value.toFixed(decimals) : Math.round(value);

  return (
    <div className="gauge-card">
      <div className="gauge-label">{label}</div>
      <div className="gauge-value" style={{ color: barColor }}>
        {display}
        {unit && <span className="gauge-unit">{unit}</span>}
      </div>
      <div className="gauge-bar">
        <div
          className="gauge-bar-fill"
          style={{
            width: `${ratio * 100}%`,
            background: barColor,
          }}
        />
      </div>
    </div>
  );
}
