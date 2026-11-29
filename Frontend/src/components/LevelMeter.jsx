import React from 'react';

// Signature detail: three amber bars that move only while audio is playing.
const LevelMeter = ({ playing = true, className = '' }) => (
  <span className={`level-meter ${playing ? '' : 'paused'} ${className}`} aria-hidden="true">
    <span />
    <span />
    <span />
  </span>
);

export default LevelMeter;
