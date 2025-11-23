import { useEffect, useMemo, useState } from 'react';
import './ProtectionOfferings.css';

interface RiskSpeedometerProps {
  score: number;
  label?: string;
}

const START_ANGLE = -120;
const END_ANGLE = 120;
const RADIUS = 120;

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

function describeArc(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(x, y, radius, endAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return ['M', start.x, start.y, 'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y].join(' ');
}

function mapScoreToAngle(score: number) {
  const clamped = Math.min(100, Math.max(0, score));
  return START_ANGLE + ((END_ANGLE - START_ANGLE) * clamped) / 100;
}

function getBandColor(score: number) {
  if (score <= 30) return '#00c46a';
  if (score <= 70) return '#ffb703';
  return '#ff4f4f';
}

export default function RiskSpeedometer({ score, label }: RiskSpeedometerProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const targetAngle = useMemo(() => mapScoreToAngle(animatedScore), [animatedScore]);
  const progressLength = useMemo(() => {
    const circumference = Math.PI * RADIUS * ((END_ANGLE - START_ANGLE) / 180);
    return {
      pathLength: circumference,
      dash: (Math.min(100, Math.max(0, animatedScore)) / 100) * circumference,
    };
  }, [animatedScore]);

  useEffect(() => {
    const timeout = setTimeout(() => setAnimatedScore(score), 100);
    return () => clearTimeout(timeout);
  }, [score]);

  const color = getBandColor(animatedScore);

  return (
    <div className="risk-meter">
      <svg viewBox="0 0 320 200" className="risk-meter__svg">
        <defs>
          <linearGradient id="riskGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00c46a" />
            <stop offset="50%" stopColor="#ffb703" />
            <stop offset="100%" stopColor="#ff4f4f" />
          </linearGradient>
        </defs>
        <path
          className="risk-meter__arc risk-meter__arc--low"
          d={describeArc(160, 160, RADIUS, START_ANGLE, -20)}
        />
        <path
          className="risk-meter__arc risk-meter__arc--medium"
          d={describeArc(160, 160, RADIUS, -20, 60)}
        />
        <path
          className="risk-meter__arc risk-meter__arc--high"
          d={describeArc(160, 160, RADIUS, 60, END_ANGLE)}
        />
        <path
          className="risk-meter__progress"
          d={describeArc(160, 160, RADIUS, START_ANGLE, END_ANGLE)}
          strokeDasharray={`${progressLength.dash}, ${progressLength.pathLength}`}
          stroke="url(#riskGradient)"
        />
        <g className="risk-meter__needle" style={{ transform: `rotate(${targetAngle}deg)` }}>
          <line x1="160" y1="160" x2="160" y2="34" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <circle cx="160" cy="160" r="10" fill={color} />
        </g>
      </svg>
      <div className="risk-meter__center">
        <div className="risk-meter__score">{Math.round(animatedScore)}</div>
        <div className="risk-meter__of">/ 100</div>
        <div className="risk-meter__label" data-band={color}>
          {label || (animatedScore <= 30 ? 'Low risk' : animatedScore <= 70 ? 'Medium risk' : 'High risk')}
        </div>
      </div>
    </div>
  );
}
