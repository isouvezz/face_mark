import React from 'react';

interface AudioMeterProps {
  volume: number; // 0-1
}

export function AudioMeter({ volume }: AudioMeterProps): React.JSX.Element {
  // Scale up for visibility (typical RMS is 0-0.3)
  const height = Math.min(volume * 500, 100);

  return (
    <div className="audio-meter">
      <div
        className="audio-meter-fill"
        style={{ height: `${height}%` }}
      />
    </div>
  );
}
