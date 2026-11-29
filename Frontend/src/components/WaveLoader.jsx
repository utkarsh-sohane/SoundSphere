import React from 'react';
import LevelMeter from './LevelMeter';

// Shared loading indicator for the AI tools, built from the same level meter as playback.
export default function WaveLoader({ label }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10" role="status">
      <LevelMeter className="scale-150" />
      {label && <p className="text-sm text-sphere-subtext">{label}</p>}
    </div>
  );
}
