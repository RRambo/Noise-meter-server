import React from 'react';
import '../styles/StatsCards.css';

const inDecibels = (value) => (typeof value === 'number' && value > 0 ? `${Math.round(value)} dB` : '–');

function StatsCards({ dailyPeak, weeklyAverage }) {
  return (
    <section className="stats">
      <h2>So far</h2>
      <dl>
        <div>
          <dt>Highest today</dt>
          <dd>{inDecibels(dailyPeak)}</dd>
        </div>
        <div>
          <dt>Average this week</dt>
          <dd>{inDecibels(weeklyAverage)}</dd>
        </div>
      </dl>
    </section>
  );
}

export default StatsCards;
