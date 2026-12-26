import React from 'react';
import { noiseState, shareBetween } from '../utils/noiseState';
import '../styles/NoiseMeter.css';

// The gauge is three quarters of a circle, open at the bottom, and runs from 30 to 120 dB
const CENTRE = 160;
const RADIUS = 128;
const STROKE = 32;
const START = 135;
const SWEEP = 270;
const onGauge = (level) => shareBetween(level, 30, 120);

const pointAt = (share, radius) => {
  const angle = ((START + SWEEP * share) * Math.PI) / 180;
  return [CENTRE + radius * Math.cos(angle), CENTRE + radius * Math.sin(angle)];
};

const ARC = `M${pointAt(0, RADIUS).join(' ')}A${RADIUS} ${RADIUS} 0 1 1 ${pointAt(1, RADIUS).join(' ')}`;

// The bars show the range a room really moves in, so a rise is easy to see
const barHeight = (level) => 14 + shareBetween(level, 40, 90) * 86;

function NoiseMeter({ currentLevel, threshold, roomName, recentLevels, slots }) {
  const state = noiseState(currentLevel, threshold);
  const level = currentLevel === null ? null : Math.round(currentLevel);
  const difference = level === null ? 0 : Math.abs(Math.round(level - threshold));

  const limitAt = onGauge(threshold);
  const [x1, y1] = pointAt(limitAt, RADIUS - STROKE / 2 - 5);
  const [x2, y2] = pointAt(limitAt, RADIUS + STROKE / 2);
  const [labelX, labelY] = pointAt(limitAt, RADIUS - STROKE / 2 - 19);

  // The newest reading stands at the right end, the caption close above the first bars
  const bars = [...Array(slots - recentLevels.length).fill(0), ...recentLevels].map(barHeight);
  const captionAt = Math.max(...bars.slice(0, 6));

  return (
    <section className={`noise-meter ${state.key}`}>
      <div className="noise-meter-inner">
        <header>
          <h1>Kindergarten Noise Meter</h1>
          <p>{roomName}</p>
        </header>

        <svg
          className="gauge"
          viewBox="16 16 288 252"
          role="img"
          aria-label={level === null ? 'No reading from the sensor yet' : `${level} decibels, the limit is ${threshold}`}
        >
          <path className="gauge-track" d={ARC} strokeWidth={STROKE} />
          {level !== null && (
            <path
              className="gauge-level"
              d={ARC}
              strokeWidth={STROKE}
              pathLength="100"
              strokeDasharray={`${onGauge(level) * 100} 200`}
            />
          )}
          <line className="gauge-limit-gap" x1={x1} y1={y1} x2={x2} y2={y2} />
          <line className="gauge-limit" x1={x1} y1={y1} x2={x2} y2={y2} />
          <text className="gauge-limit-label" x={labelX} y={labelY}>{threshold}</text>
          <text className="gauge-number" x={CENTRE} y={CENTRE + 10}>{level === null ? '–' : level}</text>
          <text className="gauge-unit" x={CENTRE} y={CENTRE + 68}>dB</text>
        </svg>

        <div className="noise-meter-words">
          <p className="noise-meter-state" role="status">{state.label}</p>
          <p className="noise-meter-difference">
            {level === null
              ? 'No reading from the sensor yet'
              : difference === 0
                ? `Right at the limit of ${threshold} dB`
                : `${difference} dB ${level > threshold ? 'over' : 'under'} the limit of ${threshold} dB`}
          </p>
        </div>

        <div className="recent" aria-hidden="true">
          <p style={{ bottom: `${captionAt}%` }}>Last minute</p>
          {bars.map((height, index) => (
            <span
              key={index}
              className={height > barHeight(threshold) ? 'over' : undefined}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default NoiseMeter;
