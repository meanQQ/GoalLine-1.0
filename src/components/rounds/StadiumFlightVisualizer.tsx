import React, { useEffect, useState } from 'react';
import type { RarityTier } from '../../types/game';

interface StadiumFlightVisualizerProps {
  roundKey?: string;
  targetMeters: number | null;
  tier: RarityTier | null;
  isFlying: boolean;
  answerName: string | null;
  onFlightComplete?: () => void;
}

export const STRIKE_SEQUENCE_MS = 3500;
export const STRIKE_IMPACT_FRACTION = 0.17;
export const STRIKE_IMPACT_DELAY_MS = Math.round(STRIKE_SEQUENCE_MS * STRIKE_IMPACT_FRACTION);
const AIRBORNE_END_FRACTION = 0.86;
const PAN_BACK_DURATION_MS = 900;

const PITCH_START_X = 96;
const PITCH_END_X = 1104;
const PITCH_WIDTH = PITCH_END_X - PITCH_START_X; // 1008px across 0m..100m
const GROUND_Y = 338;

const TIER_THRESHOLDS = [
  { label: 'TAP-IN', meters: 10, accent: '#CBD5E1', align: 'right' as const },
  { label: 'SQUAD PICK', meters: 30, accent: '#FBBF24', align: 'right' as const },
  { label: 'RARE', meters: 55, accent: '#38BDF8', align: 'right' as const },
  { label: 'WORLDIE', meters: 80, accent: '#34D399', align: 'right' as const },
  { label: 'GOAT', meters: 99, accent: '#A3E635', align: 'left' as const },
];

const TIER_CALLOUT_META: Record<
  Exclude<RarityTier, 'Timeout'>,
  {
    title: string;
    subtitle: string;
    accentHex: string;
    borderColor: string;
    glowShadow: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  GOAT: {
    title: 'GOAT',
    subtitle: '#1 RAREST PICK',
    accentHex: '#A3E635',
    borderColor: 'rgba(163, 230, 53, 0.78)',
    glowShadow: '0 0 38px -6px rgba(163, 230, 53, 0.52), 0 18px 42px -12px rgba(0, 0, 0, 0.9)',
    badgeBg: 'rgba(163, 230, 53, 0.2)',
    badgeText: '#A3E635',
  },
  Worldie: {
    title: 'WORLDIE',
    subtitle: 'ULTRA RARE',
    accentHex: '#34D399',
    borderColor: 'rgba(52, 211, 153, 0.72)',
    glowShadow: '0 0 34px -6px rgba(52, 211, 153, 0.44), 0 18px 42px -12px rgba(0, 0, 0, 0.9)',
    badgeBg: 'rgba(52, 211, 153, 0.18)',
    badgeText: '#6EE7B7',
  },
  Rare: {
    title: 'RARE',
    subtitle: 'SHARP PICK',
    accentHex: '#38BDF8',
    borderColor: 'rgba(56, 189, 248, 0.68)',
    glowShadow: '0 0 32px -6px rgba(56, 189, 248, 0.4), 0 18px 42px -12px rgba(0, 0, 0, 0.9)',
    badgeBg: 'rgba(56, 189, 248, 0.16)',
    badgeText: '#7DD3FC',
  },
  'Squad Pick': {
    title: 'SQUAD PICK',
    subtitle: 'SOLID CALL',
    accentHex: '#FBBF24',
    borderColor: 'rgba(251, 191, 36, 0.65)',
    glowShadow: '0 0 28px -6px rgba(251, 191, 36, 0.34), 0 18px 42px -12px rgba(0, 0, 0, 0.9)',
    badgeBg: 'rgba(251, 191, 36, 0.16)',
    badgeText: '#FCD34D',
  },
  'Tap-In': {
    title: 'TAP-IN',
    subtitle: 'OBVIOUS PICK',
    accentHex: '#CBD5E1',
    borderColor: 'rgba(203, 213, 225, 0.5)',
    glowShadow: '0 0 24px -8px rgba(203, 213, 225, 0.28), 0 18px 42px -12px rgba(0, 0, 0, 0.9)',
    badgeBg: 'rgba(148, 163, 184, 0.18)',
    badgeText: '#E2E8F0',
  },
};

const TURF_PARTICLES = [
  { vx: -52, vy: 58, r: 2.6, color: '#4ADE80' },
  { vx: -34, vy: 76, r: 2.2, color: '#E2E8F0' },
  { vx: -16, vy: 84, r: 2.8, color: '#A3E635' },
  { vx: 18, vy: 78, r: 2.4, color: '#A3E635' },
  { vx: 38, vy: 64, r: 2.9, color: '#4ADE80' },
  { vx: 56, vy: 48, r: 2.0, color: '#E2E8F0' },
  { vx: -62, vy: 38, r: 2.1, color: '#22C55E' },
  { vx: 26, vy: 46, r: 3.1, color: '#22C55E' },
  { vx: -8, vy: 54, r: 1.9, color: '#F8FAFC' },
];

function metersToX(meters: number): number {
  const clamped = Math.max(0, Math.min(100, meters));
  return PITCH_START_X + (clamped / 100) * PITCH_WIDTH;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

interface FrameBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function lerpFrame(a: FrameBox, b: FrameBox, t: number): FrameBox {
  const u = clamp01(t);
  return {
    minX: lerp(a.minX, b.minX, u),
    maxX: lerp(a.maxX, b.maxX, u),
    minY: lerp(a.minY, b.minY, u),
    maxY: lerp(a.maxY, b.maxY, u),
  };
}

function frameToViewBox(
  frame: FrameBox,
  aspect: number,
): { x: number; y: number; w: number; h: number } {
  const safeAspect = Math.max(1.25, Math.min(4.4, aspect));
  const reqW = Math.max(200, frame.maxX - frame.minX);
  const reqH = Math.max(125, frame.maxY - frame.minY);
  const w = Math.max(reqW, reqH * safeAspect);
  const h = w / safeAspect;
  const cx = (frame.minX + frame.maxX) / 2;
  const cy = (frame.minY + frame.maxY) / 2;
  return {
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
  };
}

const PRESHOT_FRAME: FrameBox = {
  minX: 14,
  maxX: 294,
  minY: 248,
  maxY: 388,
};

const WINDUP_FRAME: FrameBox = {
  minX: 22,
  maxX: 256,
  minY: 252,
  maxY: 382,
};

function getLandingFrame(meters: number): FrameBox {
  const lx = metersToX(meters);
  return {
    minX: lx - 156,
    maxX: lx + 156,
    minY: 204,
    maxY: 394,
  };
}

function jointPoint(x: number, y: number, length: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: x + length * Math.sin(rad),
    y: y + length * Math.cos(rad),
  };
}

interface StrikerPose {
  offsetX: number;
  hipDropY: number;
  torsoLeanDeg: number;
  supportThighDeg: number;
  supportKneeBendDeg: number;
  kickThighDeg: number;
  kickKneeBendDeg: number;
  backArmShoulderDeg: number;
  backArmElbowBendDeg: number;
  frontArmShoulderDeg: number;
  frontArmElbowBendDeg: number;
}

function computeStrikerPose(timelineT: number, activeShot: boolean, landed: boolean): StrikerPose {
  if (!activeShot) {
    // Athletic ready stance behind the ball
    return {
      offsetX: -16,
      hipDropY: 1.5,
      torsoLeanDeg: 5,
      supportThighDeg: -8,
      supportKneeBendDeg: 14,
      kickThighDeg: 12,
      kickKneeBendDeg: 18,
      backArmShoulderDeg: -16,
      backArmElbowBendDeg: 26,
      frontArmShoulderDeg: 20,
      frontArmElbowBendDeg: 32,
    };
  }

  if (landed || timelineT >= 0.56) {
    // Balanced follow-through / admire-the-shot pose
    return {
      offsetX: 0,
      hipDropY: 1,
      torsoLeanDeg: 8,
      supportThighDeg: 14,
      supportKneeBendDeg: 20,
      kickThighDeg: 22,
      kickKneeBendDeg: 26,
      backArmShoulderDeg: -22,
      backArmElbowBendDeg: 24,
      frontArmShoulderDeg: -34,
      frontArmElbowBendDeg: 28,
    };
  }

  // Stage 1: Approach & plant step (0.00 -> 0.09)
  if (timelineT < 0.09) {
    const p = easeOutCubic(timelineT / 0.09);
    return {
      offsetX: lerp(-16, 0, p),
      hipDropY: lerp(1.5, 3, p),
      torsoLeanDeg: lerp(5, 11, p),
      supportThighDeg: lerp(-8, 16, p),
      supportKneeBendDeg: lerp(14, 24, p),
      kickThighDeg: lerp(12, -14, p),
      kickKneeBendDeg: lerp(18, 42, p),
      backArmShoulderDeg: lerp(-16, -38, p),
      backArmElbowBendDeg: lerp(26, 36, p),
      frontArmShoulderDeg: lerp(20, 48, p),
      frontArmElbowBendDeg: lerp(32, 42, p),
    };
  }

  // Stage 2: Sharp leg wind-up coil (0.09 -> 0.165)
  if (timelineT < 0.165) {
    const p = easeInOutCubic((timelineT - 0.09) / 0.075);
    return {
      offsetX: 0,
      hipDropY: lerp(3, 3.6, p),
      torsoLeanDeg: lerp(11, -13, p),
      supportThighDeg: lerp(16, 18, p),
      supportKneeBendDeg: lerp(24, 26, p),
      kickThighDeg: lerp(-14, -46, p),
      kickKneeBendDeg: lerp(42, 66, p),
      backArmShoulderDeg: lerp(-38, -56, p),
      backArmElbowBendDeg: lerp(36, 22, p),
      frontArmShoulderDeg: lerp(48, 72, p),
      frontArmElbowBendDeg: lerp(42, 24, p),
    };
  }

  // Stage 3: Explosive whip through ball impact (0.165 -> 0.185)
  if (timelineT < 0.185) {
    const p = clamp01((timelineT - 0.165) / 0.02);
    return {
      offsetX: 0,
      hipDropY: lerp(3.6, 0.5, p),
      torsoLeanDeg: lerp(-13, 6, p),
      supportThighDeg: lerp(18, 15, p),
      supportKneeBendDeg: lerp(26, 20, p),
      kickThighDeg: lerp(-46, 16, p),
      kickKneeBendDeg: lerp(66, 6, p),
      backArmShoulderDeg: lerp(-56, -24, p),
      backArmElbowBendDeg: lerp(22, 26, p),
      frontArmShoulderDeg: lerp(72, 10, p),
      frontArmElbowBendDeg: lerp(24, 30, p),
    };
  }

  // Stage 4: Dynamic follow-through swing (0.185 -> 0.34)
  if (timelineT < 0.34) {
    const p = easeOutCubic((timelineT - 0.185) / 0.155);
    return {
      offsetX: 0,
      hipDropY: lerp(0.5, -0.5, p),
      torsoLeanDeg: lerp(6, -10, p),
      supportThighDeg: 15,
      supportKneeBendDeg: lerp(20, 16, p),
      kickThighDeg: lerp(16, 62, p),
      kickKneeBendDeg: lerp(6, 22, p),
      backArmShoulderDeg: lerp(-24, 24, p),
      backArmElbowBendDeg: lerp(26, 20, p),
      frontArmShoulderDeg: lerp(10, -58, p),
      frontArmElbowBendDeg: lerp(30, 34, p),
    };
  }

  // Stage 5: Smooth settle into balanced finish (0.34 -> 0.56)
  const p = easeInOutCubic((timelineT - 0.34) / 0.22);
  return {
    offsetX: 0,
    hipDropY: lerp(-0.5, 1, p),
    torsoLeanDeg: lerp(-10, 8, p),
    supportThighDeg: lerp(15, 14, p),
    supportKneeBendDeg: lerp(16, 20, p),
    kickThighDeg: lerp(62, 22, p),
    kickKneeBendDeg: lerp(22, 26, p),
    backArmShoulderDeg: lerp(24, -22, p),
    backArmElbowBendDeg: lerp(20, 24, p),
    frontArmShoulderDeg: lerp(-58, -34, p),
    frontArmElbowBendDeg: lerp(34, 28, p),
  };
}

export const StadiumFlightVisualizer: React.FC<StadiumFlightVisualizerProps> = ({
  roundKey,
  targetMeters,
  tier,
  isFlying,
  answerName,
  onFlightComplete,
}) => {
  const [timelineT, setTimelineT] = useState(0);
  const [hasLanded, setHasLanded] = useState(false);
  const [panBackFromMeters, setPanBackFromMeters] = useState<number | null>(null);
  const [panBackT, setPanBackT] = useState(1);
  const [viewportAspect, setViewportAspect] = useState(2.79);

  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const prevTargetMetersRef = React.useRef<number | null>(null);
  const prevRoundKeyRef = React.useRef<string | undefined>(roundKey);

  // Track live container aspect ratio so the SVG viewBox never clips or leaves void bars
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof window === 'undefined') return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportAspect(rect.width / rect.height);
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Phase 4: Smooth camera pan-and-zoom-back when advancing from a landed spot to the next round
  useEffect(() => {
    const prevMeters = prevTargetMetersRef.current;
    prevTargetMetersRef.current = targetMeters;
    prevRoundKeyRef.current = roundKey;

    if (targetMeters !== null) {
      setPanBackFromMeters(null);
      setPanBackT(1);
      return;
    }

    if (prevMeters === null) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPanBackFromMeters(null);
      setPanBackT(1);
      return;
    }

    setPanBackFromMeters(prevMeters);
    setPanBackT(0);

    const startTime = performance.now();
    let rafId = 0;

    const panTick = (now: number) => {
      const raw = clamp01((now - startTime) / PAN_BACK_DURATION_MS);
      setPanBackT(raw);
      if (raw < 1) {
        rafId = requestAnimationFrame(panTick);
      } else {
        setPanBackFromMeters(null);
      }
    };

    rafId = requestAnimationFrame(panTick);
    return () => cancelAnimationFrame(rafId);
  }, [targetMeters, roundKey]);

  // Phases 2 & 3: Strike wind-up, ball flight arc, landing bounce & camera settle
  useEffect(() => {
    if (!isFlying || targetMeters === null) {
      if (targetMeters === null) {
        setTimelineT(0);
        setHasLanded(false);
      }
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTimelineT(1);
      setHasLanded(true);
      onFlightComplete?.();
      return;
    }

    setHasLanded(false);
    setTimelineT(0);

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawT = clamp01(elapsed / STRIKE_SEQUENCE_MS);
      setTimelineT(rawT);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setHasLanded(true);
        onFlightComplete?.();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isFlying, targetMeters, onFlightComplete]);

  // Flight progress runs from impact (STRIKE_IMPACT_FRACTION) to touchdown (AIRBORNE_END_FRACTION)
  const airRaw =
    targetMeters === null
      ? 0
      : hasLanded
      ? 1
      : clamp01(
          (timelineT - STRIKE_IMPACT_FRACTION) /
            (AIRBORNE_END_FRACTION - STRIKE_IMPACT_FRACTION),
        );
  const flightProgress =
    airRaw <= 0 ? 0 : 1 - Math.pow(1 - airRaw, 1.88);

  // Post-touchdown damped settle bounce on the pitch marker (0.86 -> 1.0)
  const settleT =
    targetMeters !== null && !hasLanded
      ? clamp01((timelineT - AIRBORNE_END_FRACTION) / (1 - AIRBORNE_END_FRACTION))
      : 0;
  const activeMeters = targetMeters ?? 0;
  const bounceHop =
    settleT > 0 && settleT < 1
      ? Math.abs(Math.sin(settleT * Math.PI * 2)) * (1 - settleT) * (11 + activeMeters * 0.14)
      : 0;

  const startX = metersToX(0);
  const endX = metersToX(activeMeters);
  const currentX =
    targetMeters !== null ? startX + (endX - startX) * flightProgress : startX;

  // Dramatic stadium parabola scaling with shot distance
  const peakHeight = targetMeters !== null ? 58 + (activeMeters / 100) * 156 : 0;
  const arcElevation =
    targetMeters !== null ? 4 * flightProgress * (1 - flightProgress) * peakHeight : 0;
  const ballY = GROUND_Y - 9 - arcElevation - bounceHop;
  const ballSpinDeg = targetMeters !== null ? flightProgress * (360 + activeMeters * 5.2) : 0;
  const currentMetersExact =
    targetMeters !== null && flightProgress > 0 ? activeMeters * flightProgress : -1;
  const displayMeters = Math.round(activeMeters * flightProgress);

  const isWorldie = activeMeters >= 80;
  const yardTicks = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const thresholdMetersSet = new Set(TIER_THRESHOLDS.map((t) => t.meters));

  // Broadcast Camera Choreography (4 phases via dynamic SVG viewBox)
  const isPanningBack = targetMeters === null && panBackFromMeters !== null && panBackT < 1;
  let cameraFrame: FrameBox = PRESHOT_FRAME;
  let camShakeX = 0;
  let camShakeY = 0;

  if (isPanningBack) {
    // Phase 4: Smooth crane pan-and-zoom-back from previous landing spot to striker close-up
    const eased = easeInOutCubic(panBackT);
    const fromFrame = getLandingFrame(panBackFromMeters);
    const blended = lerpFrame(fromFrame, PRESHOT_FRAME, eased);
    const lift = Math.sin(panBackT * Math.PI) * 34;
    cameraFrame = {
      minX: blended.minX - lift * 0.65,
      maxX: blended.maxX + lift * 0.65,
      minY: blended.minY - lift,
      maxY: blended.maxY + lift * 0.15,
    };
  } else if (targetMeters !== null && (hasLanded || timelineT >= 1)) {
    // Phase 3 (settled): Focused close-up on the resting ball, marker, tier badge & name pin
    cameraFrame = getLandingFrame(activeMeters);
  } else if (isFlying && targetMeters !== null) {
    if (timelineT < STRIKE_IMPACT_FRACTION) {
      // Wind-up push-in toward the striker's boot meeting the ball
      const p = easeInOutCubic(timelineT / STRIKE_IMPACT_FRACTION);
      cameraFrame = lerpFrame(PRESHOT_FRAME, WINDUP_FRAME, p);
    } else {
      // Phase 2: Dynamic ball-follow camera zooming out just enough to keep ball + turf framed
      const distanceRatio = Math.max(0.18, activeMeters / 100);
      const halfSpanX = 165 + distanceRatio * 185 * Math.sin(airRaw * Math.PI);
      const lookAheadX = (1 - airRaw) * (28 + distanceRatio * 42);
      const focusX = currentX + lookAheadX;
      const topY = Math.min(206, ballY - 46);
      const bottomY = GROUND_Y + 56;
      const trackingFrame: FrameBox = {
        minX: focusX - halfSpanX,
        maxX: focusX + halfSpanX,
        minY: topY,
        maxY: bottomY,
      };

      const launchBlend = easeOutCubic(clamp01((timelineT - STRIKE_IMPACT_FRACTION) / 0.15));
      const baseFlightFrame = lerpFrame(WINDUP_FRAME, trackingFrame, launchBlend);

      // Phase 3 (approach & settle): Smoothly glide into tight landing frame around endX
      const landingFrame = getLandingFrame(activeMeters);
      const landBlend = easeInOutCubic(clamp01((timelineT - 0.72) / 0.2));
      cameraFrame = lerpFrame(baseFlightFrame, landingFrame, landBlend);
    }

    // Tactile impact shake on boot strike
    if (timelineT >= STRIKE_IMPACT_FRACTION && timelineT < 0.255) {
      const impactTimeNorm = (timelineT - STRIKE_IMPACT_FRACTION) / 0.085;
      const decay = Math.max(0, 1 - impactTimeNorm);
      camShakeX = Math.sin(impactTimeNorm * 28) * 3.8 * decay;
      camShakeY = Math.cos(impactTimeNorm * 36) * 2.4 * decay;
    }

    // Subtle micro-settle camera dip as the ball bounces on touchdown
    if (settleT > 0 && settleT < 1) {
      camShakeY += Math.sin(settleT * Math.PI * 1.6) * (1 - settleT) * 4.2;
    }
  }

  const vb = frameToViewBox(cameraFrame, viewportAspect);
  const viewBoxStr = `${(vb.x + camShakeX).toFixed(2)} ${(vb.y + camShakeY).toFixed(2)} ${vb.w.toFixed(2)} ${vb.h.toFixed(2)}`;

  // Impact flash + turf/dust particle age
  const impactAge = timelineT - STRIKE_IMPACT_FRACTION;
  const showImpactBurst = isFlying && targetMeters !== null && impactAge >= 0 && impactAge < 0.26;
  const flashProgress = clamp01(impactAge / 0.11);
  const particleProgress = clamp01(impactAge / 0.26);

  // Build glowing parabolic trail up to current flightProgress
  const trailPoints: string[] = [];
  if (targetMeters !== null && flightProgress > 0.015) {
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * flightProgress;
      const px = startX + (endX - startX) * t;
      const py = GROUND_Y - 9 - 4 * t * (1 - t) * peakHeight;
      trailPoints.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
  }

  // Articulated Striker Kinematics
  const pose = computeStrikerPose(
    timelineT,
    targetMeters !== null && (isFlying || hasLanded),
    hasLanded,
  );
  const hipX = startX - 18 + pose.offsetX;
  const hipY = GROUND_Y - 39 + pose.hipDropY;

  const torsoAngleRad = (pose.torsoLeanDeg * Math.PI) / 180;
  // Torso goes UP from hip (subtract sin/cos adjustments for lean)
  const shoulderX = hipX + 24 * Math.sin(torsoAngleRad);
  const shoulderY = hipY - 24 * Math.cos(torsoAngleRad);
  const headX = shoulderX + 9 * Math.sin(torsoAngleRad * 0.7);
  const headY = shoulderY - 9 * Math.cos(torsoAngleRad * 0.7);

  // Support leg (planted left)
  const supKnee = jointPoint(hipX - 1.5, hipY, 19, pose.supportThighDeg);
  const supShinAngle = pose.supportThighDeg - pose.supportKneeBendDeg;
  const supAnkle = jointPoint(supKnee.x, supKnee.y, 20, supShinAngle);

  // Kicking leg (striking right with lime boot)
  const kickKnee = jointPoint(hipX + 1.5, hipY, 19, pose.kickThighDeg);
  const kickShinAngle = pose.kickThighDeg - pose.kickKneeBendDeg;
  const kickAnkle = jointPoint(kickKnee.x, kickKnee.y, 20, kickShinAngle);

  // Articulated arms
  const backElbow = jointPoint(shoulderX - 2, shoulderY + 3, 12, pose.backArmShoulderDeg);
  const backHand = jointPoint(
    backElbow.x,
    backElbow.y,
    11,
    pose.backArmShoulderDeg + pose.backArmElbowBendDeg,
  );

  const frontElbow = jointPoint(shoulderX + 2, shoulderY + 3, 12, pose.frontArmShoulderDeg);
  const frontHand = jointPoint(
    frontElbow.x,
    frontElbow.y,
    11,
    pose.frontArmShoulderDeg + pose.frontArmElbowBendDeg,
  );

  const mowedStripeIndices = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  const livePoints = displayMeters >= 99 ? 200 : displayMeters * 2;
  const activeMeta =
    tier && tier !== 'Timeout' ? TIER_CALLOUT_META[tier] : TIER_CALLOUT_META['Tap-In'];

  return (
    <div className="flex flex-col w-full select-none">
      {/* Wide Cinematic Stadium Camera Viewport (edge-to-edge on desktop, crisp card on mobile/tablet) */}
      <div className="w-full px-3 sm:px-4 lg:px-0">
        <div
          ref={stageRef}
          aria-hidden="true"
          className="pointer-events-none relative w-full overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.2)] lg:rounded-none lg:border-x-0 lg:border-y bg-[#060A11] shadow-[0_22px_60px_-24px_rgba(0,0,0,0.95)] h-[215px] sm:h-[265px] md:h-[315px] lg:h-[390px] xl:h-[430px]"
        >
          {/* Seamless Stadium Sky + Floodlight Backdrop */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, #060A11 0%, #0D1524 52%, #091711 66%, #07130D 100%)',
            }}
          />
          <div
            className="absolute -top-16 left-[6%] h-52 w-52 sm:h-72 sm:w-72 rounded-full blur-[95px] animate-floodlight"
            style={{
              background:
                'radial-gradient(circle, rgba(163,230,53,0.14) 0%, rgba(16,185,129,0.05) 50%, transparent 74%)',
            }}
          />
          <div
            className="absolute -top-16 right-[6%] h-52 w-52 sm:h-72 sm:w-72 rounded-full blur-[95px] animate-ambient-drift"
            style={{
              background:
                'radial-gradient(circle, rgba(226,232,240,0.1) 0%, rgba(20,184,166,0.06) 46%, transparent 74%)',
            }}
          />

          <svg
            viewBox={viewBoxStr}
            preserveAspectRatio="xMidYMid meet"
            className="relative z-10 w-full h-full will-change-contents"
            role="img"
            aria-label="Broadcast stadium ball-flight camera tracking from 0m to 100m"
          >
              <defs>
                <linearGradient id="arenaSkyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#070C14" stopOpacity="0" />
                  <stop offset="100%" stopColor="#0E1726" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="arenaFloodLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="#A3E635" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="arenaFloodRight" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="#14B8A6" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="arenaWorldieZone" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#A3E635" stopOpacity="0.07" />
                  <stop offset="100%" stopColor="#A3E635" stopOpacity="0.2" />
                </linearGradient>
                <linearGradient id="flightTrailGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#A3E635" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#A3E635" stopOpacity="0.95" />
                </linearGradient>
                <radialGradient id="impactFlashGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#A3E635" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#A3E635" stopOpacity="0" />
                </radialGradient>
                <clipPath id="soccerBallClip">
                  <circle cx="0" cy="0" r="9.5" />
                </clipPath>
              </defs>

              {/* Extended Upper Sky Fade (void-free during camera pans) */}
              <rect x="-420" y="-180" width="2040" height="456" fill="url(#arenaSkyGrad)" />

              {/* Stadium Floodlight Towers */}
              <g stroke="#334155" strokeWidth="2.5">
                <line x1="126" y1="168" x2="126" y2="46" />
                <line x1="1074" y1="168" x2="1074" y2="46" />
              </g>
              <rect
                x="102"
                y="36"
                width="48"
                height="13"
                rx="3"
                fill="#1E293B"
                stroke="#475569"
                strokeWidth="1.2"
              />
              <rect
                x="1050"
                y="36"
                width="48"
                height="13"
                rx="3"
                fill="#1E293B"
                stroke="#475569"
                strokeWidth="1.2"
              />
              <g fill="#F8FAFC">
                <circle cx="114" cy="42.5" r="2.4" />
                <circle cx="126" cy="42.5" r="2.4" />
                <circle cx="138" cy="42.5" r="2.4" />
                <circle cx="1062" cy="42.5" r="2.4" />
                <circle cx="1074" cy="42.5" r="2.4" />
                <circle cx="1086" cy="42.5" r="2.4" />
              </g>

              {/* Sweeping Floodlight Cones */}
              <polygon points="108,49 144,49 560,295 160,295" fill="url(#arenaFloodLeft)" />
              <polygon points="1056,49 1092,49 1040,295 640,295" fill="url(#arenaFloodRight)" />

              {/* Extended Sweeping Grandstands Silhouette */}
              <path
                d="M -420 276 L -420 176 L 0 166 Q 600 124 1200 166 L 1620 176 L 1620 276 Z"
                fill="#0D1524"
                stroke="rgba(148,163,184,0.14)"
                strokeWidth="1"
              />
              <path
                d="M -420 276 L -420 206 L 28 198 Q 600 164 1172 198 L 1620 206 L 1620 276 Z"
                fill="#121C2E"
              />
              <path
                d="M -420 226 L 32 218 Q 600 188 1168 218 L 1620 226"
                stroke="rgba(148,163,184,0.1)"
                strokeWidth="1"
                fill="none"
              />
              <path
                d="M -420 246 L 32 240 Q 600 214 1168 240 L 1620 246"
                stroke="rgba(148,163,184,0.1)"
                strokeWidth="1"
                fill="none"
              />
              <path
                d="M -420 264 L 32 260 Q 600 238 1168 260 L 1620 264"
                stroke="rgba(148,163,184,0.08)"
                strokeWidth="1"
                fill="none"
              />

              {/* Extended Illuminated Perimeter LED Hoardings */}
              <rect x="-420" y="268" width="2040" height="10" fill="#162032" />
              <line x1="-420" y1="268" x2="1620" y2="268" stroke="rgba(163,230,53,0.4)" strokeWidth="1.2" />

              {/* Extended Lush Dark Turf Pitch Surface */}
              <rect x="-420" y="278" width="2040" height="320" fill="#091711" />
              {mowedStripeIndices.map((idx) => {
                const stripeW = PITCH_WIDTH / 10;
                const x0 = PITCH_START_X + idx * stripeW;
                if (Math.abs(idx) % 2 === 1) {
                  return <rect key={idx} x={x0} y="278" width={stripeW} height="320" fill="#0C2017" />;
                }
                return null;
              })}

              {/* 80m–100m Worldie & GOAT Target Zone Tint */}
              <rect
                x={metersToX(80)}
                y="278"
                width={metersToX(100) - metersToX(80)}
                height="72"
                fill="url(#arenaWorldieZone)"
              />

              {/* Extended Touchline Horizon & Pitch Baseline */}
              <line x1="-420" y1="278" x2="1620" y2="278" stroke="rgba(148,163,184,0.28)" strokeWidth="1.4" />
              <line
                x1={-120}
                y1="346"
                x2={PITCH_END_X + 180}
                y2="346"
                stroke="rgba(148,163,184,0.34)"
                strokeWidth="1.4"
              />

              {/* Yardage Markers 10m -> 100m */}
              {yardTicks.map((m) => {
                const x = metersToX(m);
                const highlight = m >= 80;
                const isThreshold = thresholdMetersSet.has(m);
                return (
                  <g key={m}>
                    {!isThreshold && (
                      <line
                        x1={x}
                        y1="278"
                        x2={x}
                        y2="352"
                        stroke={highlight ? 'rgba(163,230,53,0.22)' : 'rgba(148,163,184,0.14)'}
                        strokeDasharray="3 5"
                        strokeWidth="1"
                      />
                    )}
                    <text
                      x={x}
                      y="378"
                      textAnchor="middle"
                      fill={highlight ? '#A3E635' : '#94A3B8'}
                      fontSize="16"
                      fontWeight={highlight ? '700' : '600'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {m}m
                    </text>
                  </g>
                );
              })}

              {/* Dashed Rarity Tier Threshold Lines (Light up & pulse as the ball passes) */}
              {TIER_THRESHOLDS.map((tierCfg) => {
                const tx = metersToX(tierCfg.meters);
                const passed =
                  targetMeters !== null &&
                  flightProgress > 0 &&
                  currentMetersExact >= tierCfg.meters;
                const metersPast = passed ? currentMetersExact - tierCfg.meters : 0;
                const pulse = passed && !hasLanded ? clamp01(1 - metersPast / 14) : 0;

                const pillWidth = tierCfg.label.length * 7.8 + 16;
                const pillX = tierCfg.align === 'left' ? tx - pillWidth - 7 : tx + 7;

                return (
                  <g key={tierCfg.label}>
                    {/* Crossing vertical flare beam */}
                    {pulse > 0.02 && (
                      <>
                        <line
                          x1={tx}
                          y1={268}
                          x2={tx}
                          y2={208}
                          stroke={tierCfg.accent}
                          strokeWidth={2 + pulse * 1.5}
                          strokeDasharray="4 4"
                          strokeOpacity={pulse * 0.78}
                        />
                        <circle
                          cx={tx}
                          cy={278}
                          r={4 + (1 - pulse) * 18}
                          fill="none"
                          stroke={tierCfg.accent}
                          strokeWidth="2"
                          strokeOpacity={pulse * 0.88}
                        />
                      </>
                    )}

                    {/* Outer glow stroke when illuminated */}
                    {passed && (
                      <line
                        x1={tx}
                        y1="268"
                        x2={tx}
                        y2="354"
                        stroke={tierCfg.accent}
                        strokeDasharray="6 4"
                        strokeWidth={6 + pulse * 4}
                        strokeOpacity={0.22 + pulse * 0.42}
                      />
                    )}

                    {/* Core dashed threshold line */}
                    <line
                      x1={tx}
                      y1="268"
                      x2={tx}
                      y2="354"
                      stroke={passed ? tierCfg.accent : 'rgba(148,163,184,0.34)'}
                      strokeDasharray="6 4"
                      strokeWidth={passed ? 2.4 : 1.5}
                      strokeOpacity={passed ? 0.98 : 0.7}
                    />

                    {/* Threshold tier label badge */}
                    <g
                      transform={`translate(${pillX}, 286) scale(${
                        pulse > 0 ? (1 + pulse * 0.08).toFixed(3) : 1
                      })`}
                    >
                      <rect
                        x="0"
                        y="0"
                        width={pillWidth}
                        height="20"
                        rx="4"
                        fill={passed ? tierCfg.accent : '#0B0F17'}
                        fillOpacity={passed ? 0.96 : 0.82}
                        stroke={passed ? tierCfg.accent : 'rgba(148,163,184,0.32)'}
                        strokeWidth="1"
                      />
                      <text
                        x={pillWidth / 2}
                        y="14"
                        textAnchor="middle"
                        fill={passed ? '#0B0F17' : '#CBD5E1'}
                        fontSize="11"
                        fontWeight="700"
                        letterSpacing="0.7"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {tierCfg.label}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Starting Spot Dot (0m — no SPOT label) */}
              <circle cx={startX} cy={GROUND_Y} r="3.6" fill="#CBD5E1" fillOpacity="0.72" />

              {/* Striker Ground Shadow */}
              <ellipse
                cx={hipX + 4}
                cy={GROUND_Y + 3}
                rx="16"
                ry="3.5"
                fill="#000000"
                fillOpacity="0.52"
              />

              {/* High-Contrast Articulated Footballer Silhouette */}
              <g>
                {/* Back Arm (depth layer) */}
                <line
                  x1={shoulderX - 2}
                  y1={shoulderY + 3}
                  x2={backElbow.x}
                  y2={backElbow.y}
                  stroke="#E2E8F0"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                />
                <line
                  x1={backElbow.x}
                  y1={backElbow.y}
                  x2={backHand.x}
                  y2={backHand.y}
                  stroke="#CBD5E1"
                  strokeWidth="3.7"
                  strokeLinecap="round"
                />
                <circle cx={backHand.x} cy={backHand.y} r="2.2" fill="#F8FAFC" />

                {/* Support Leg (planted left: dark slate shorts + crisp white sock + sleek low-profile shoe) */}
                <line
                  x1={hipX - 1.5}
                  y1={hipY}
                  x2={supKnee.x}
                  y2={supKnee.y}
                  stroke="#1E293B"
                  strokeWidth="7.4"
                  strokeLinecap="round"
                />
                <line
                  x1={supKnee.x}
                  y1={supKnee.y}
                  x2={supAnkle.x}
                  y2={supAnkle.y}
                  stroke="#F8FAFC"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
                <g transform={`translate(${supAnkle.x}, ${supAnkle.y}) rotate(${-supShinAngle})`}>
                  <rect
                    x="-3"
                    y="-1.8"
                    width="9.6"
                    height="3.8"
                    rx="1.9"
                    fill="#1E293B"
                    stroke="#E2E8F0"
                    strokeWidth="0.7"
                  />
                  <line x1="-1.5" y1="2" x2="5.5" y2="2" stroke="#A3E635" strokeWidth="1" />
                </g>

                {/* Torso Jersey (bright crisp white with dark-slate shorts & turf-lime trim) */}
                <g transform={`translate(${hipX}, ${hipY}) rotate(${pose.torsoLeanDeg})`}>
                  {/* Dark-slate shorts */}
                  <path
                    d="M -5.8 -4.5 L 5.8 -4.5 L 6.6 3.5 L -6.6 3.5 Z"
                    fill="#1E293B"
                    stroke="#0B0F17"
                    strokeWidth="0.8"
                  />
                  {/* Crisp high-contrast white jersey */}
                  <path
                    d="M -7.2 -25.5 Q 0 -27.5 7.2 -25.5 L 5.6 -3.5 L -5.6 -3.5 Z"
                    fill="#FFFFFF"
                    stroke="#0B0F17"
                    strokeWidth="0.9"
                  />
                  {/* Turf-lime shoulder/chest trim & dark collar */}
                  <path d="M -5.4 -22.5 L 6.2 -13.5 L 5.6 -10 L -5.8 -19 Z" fill="#A3E635" />
                  <path d="M -3.5 -26.2 L 3.5 -26.2 L 1.8 -22.6 L -1.8 -22.6 Z" fill="#0F172A" />
                </g>

                {/* Head & Clean Hair Silhouette */}
                <circle
                  cx={headX}
                  cy={headY}
                  r="5.6"
                  fill="#F8FAFC"
                  stroke="#0B0F17"
                  strokeWidth="0.7"
                />
                <path
                  d={`M ${headX - 5.5} ${headY - 1} A 5.6 5.6 0 0 1 ${headX + 5.2} ${
                    headY - 2.6
                  } Q ${headX} ${headY - 4.8} ${headX - 5.5} ${headY - 1} Z`}
                  fill="#0F172A"
                />

                {/* Kicking Leg (dark slate shorts + bright white sock + sleek low-profile lime boot) */}
                <line
                  x1={hipX + 1.5}
                  y1={hipY}
                  x2={kickKnee.x}
                  y2={kickKnee.y}
                  stroke="#0B0F17"
                  strokeWidth="7.8"
                  strokeLinecap="round"
                />
                <line
                  x1={hipX + 1.5}
                  y1={hipY}
                  x2={kickKnee.x}
                  y2={kickKnee.y}
                  stroke="#1E293B"
                  strokeWidth="5.6"
                  strokeLinecap="round"
                />
                <line
                  x1={kickKnee.x}
                  y1={kickKnee.y}
                  x2={kickAnkle.x}
                  y2={kickAnkle.y}
                  stroke="#FFFFFF"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
                {/* Sleek Low-Profile Turf-Lime Boot */}
                <g transform={`translate(${kickAnkle.x}, ${kickAnkle.y}) rotate(${-kickShinAngle})`}>
                  <rect
                    x="-3"
                    y="-1.8"
                    width="9.8"
                    height="3.8"
                    rx="1.9"
                    fill="#A3E635"
                    stroke="#0B0F17"
                    strokeWidth="0.85"
                  />
                  <rect x="-2.8" y="-1.3" width="2.4" height="2.8" rx="1" fill="#F8FAFC" />
                  <line x1="-1.5" y1="2" x2="5.6" y2="2" stroke="#0F172A" strokeWidth="1" />
                </g>

                {/* Front Arm (foreground white sleeve & balanced hand) */}
                <line
                  x1={shoulderX + 2}
                  y1={shoulderY + 3}
                  x2={frontElbow.x}
                  y2={frontElbow.y}
                  stroke="#FFFFFF"
                  strokeWidth="4.9"
                  strokeLinecap="round"
                />
                <line
                  x1={frontElbow.x}
                  y1={frontElbow.y}
                  x2={frontHand.x}
                  y2={frontHand.y}
                  stroke="#F1F5F9"
                  strokeWidth="3.9"
                  strokeLinecap="round"
                />
                <circle cx={frontHand.x} cy={frontHand.y} r="2.3" fill="#FFFFFF" />
              </g>

              {/* Boot-to-Ball Impact Flash & Shockwave Ring */}
              {showImpactBurst && impactAge < 0.14 && (
                <g transform={`translate(${startX - 2}, ${GROUND_Y - 9})`}>
                  <circle
                    r={12 + flashProgress * 22}
                    fill="url(#impactFlashGrad)"
                    opacity={Math.max(0, 1 - flashProgress)}
                  />
                  <circle
                    r={8 + flashProgress * 36}
                    fill="none"
                    stroke="#A3E635"
                    strokeWidth={Math.max(0.8, 3 * (1 - flashProgress))}
                    strokeOpacity={Math.max(0, 0.9 - flashProgress * 0.9)}
                  />
                </g>
              )}

              {/* Turf & Chalk Dust Particles Kicking Up Around SPOT */}
              {showImpactBurst &&
                TURF_PARTICLES.map((p, idx) => {
                  const t = particleProgress;
                  const px = startX - 4 + p.vx * t;
                  const py = GROUND_Y - p.vy * t + 88 * t * t;
                  const opacity = Math.max(0, (1 - t) * 0.92);
                  return (
                    <circle
                      key={idx}
                      cx={px}
                      cy={Math.min(GROUND_Y + 4, py)}
                      r={p.r * (1 - t * 0.35)}
                      fill={p.color}
                      fillOpacity={opacity}
                    />
                  );
                })}

              {/* Parabolic Glowing Flight Trail */}
              {trailPoints.length > 1 && (
                <>
                  <path
                    d={trailPoints.join(' ')}
                    fill="none"
                    stroke="#A3E635"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeOpacity="0.16"
                  />
                  <path
                    d={trailPoints.join(' ')}
                    fill="none"
                    stroke="url(#flightTrailGrad)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* Ball Shadow on Turf */}
              <ellipse
                cx={currentX}
                cy={GROUND_Y + 3}
                rx={Math.max(4, 9.5 - arcElevation / 36)}
                ry="3"
                fill="#000000"
                fillOpacity="0.52"
              />

              {/* Worldie Landing Shockwave Rings */}
              {hasLanded && isWorldie && (
                <g>
                  <circle
                    cx={endX}
                    cy={GROUND_Y - 8}
                    r="30"
                    fill="none"
                    stroke="#A3E635"
                    strokeOpacity="0.55"
                    strokeWidth="2"
                  />
                  <circle
                    cx={endX}
                    cy={GROUND_Y - 8}
                    r="48"
                    fill="none"
                    stroke="#A3E635"
                    strokeOpacity="0.24"
                    strokeWidth="1.2"
                  />
                </g>
              )}

              {/* Classic Multi-Panel Spinning Soccer Ball */}
              <g transform={`translate(${currentX}, ${ballY})`}>
                <circle r="15" fill="#A3E635" fillOpacity="0.2" />
                <g clipPath="url(#soccerBallClip)">
                  <circle r="9.5" fill="#F8FAFC" />
                  <g transform={`rotate(${ballSpinDeg.toFixed(1)})`}>
                    {/* Radiating seam lines */}
                    <g stroke="#0B0F17" strokeWidth="0.9" strokeLinecap="round">
                      <line x1="0" y1="-3.5" x2="0" y2="-8" />
                      <line x1="3.3" y1="-1.1" x2="7.6" y2="-2.5" />
                      <line x1="2.1" y1="2.8" x2="4.8" y2="6.6" />
                      <line x1="-2.1" y1="2.8" x2="-4.8" y2="6.6" />
                      <line x1="-3.3" y1="-1.1" x2="-7.6" y2="-2.5" />
                    </g>
                    {/* Subtle turf-lime seam highlight */}
                    <circle
                      r="5.6"
                      fill="none"
                      stroke="#A3E635"
                      strokeWidth="0.7"
                      strokeOpacity="0.65"
                      strokeDasharray="2.5 2.5"
                    />
                    {/* Center charcoal pentagon */}
                    <polygon
                      points="0,-3.5 3.3,-1.1 2.1,2.8 -2.1,2.8 -3.3,-1.1"
                      fill="#0B0F17"
                    />
                    {/* Outer perimeter pentagon panels */}
                    <polygon points="0,-7.6 -2.6,-10.2 2.6,-10.2" fill="#0B0F17" />
                    <polygon points="7.3,-2.4 10.2,-4.4 9.8,0.8" fill="#0B0F17" />
                    <polygon points="4.6,6.4 8.2,7.6 3.5,10.4" fill="#0B0F17" />
                    <polygon points="-4.6,6.4 -3.5,10.4 -8.2,7.6" fill="#0B0F17" />
                    <polygon points="-7.3,-2.4 -9.8,0.8 -10.2,-4.4" fill="#0B0F17" />
                  </g>
                </g>
                <circle r="9.5" fill="none" stroke="#A3E635" strokeWidth="1.15" />
              </g>

              {/* Landing Name Pin */}
              {hasLanded && targetMeters !== null && answerName && (
                <g
                  transform={`translate(${Math.min(1065, Math.max(140, endX))}, ${Math.max(
                    110,
                    GROUND_Y - 78,
                  )})`}
                >
                  <rect
                    x="-88"
                    y="-30"
                    width="176"
                    height="28"
                    rx="7"
                    fill="#131A26"
                    stroke="#A3E635"
                    strokeWidth="1.2"
                  />
                  <text
                    x="0"
                    y="-12"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {answerName.length > 22 ? `${answerName.slice(0, 21)}…` : answerName}
                  </text>
                </g>
              )}
            </svg>
        </div>
      </div>

      {/* Live Mid-Flight Distance Telemetry — cleanly below pitch camera viewport (zero overlap, zero 60fps parent re-render) */}
      {isFlying && targetMeters !== null && !hasLanded && (
        <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 pt-3">
          <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 rounded-xl border border-[rgba(148,163,184,0.3)] bg-[#0B0F17]/94 px-3.5 py-2 sm:px-5 sm:py-2.5 backdrop-blur-md shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85)]">
            <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#94A3B8]">
              {flightProgress > 0 ? (settleT > 0 ? 'Landing' : 'In Flight') : 'Approach'}
            </span>
            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
            <span
              className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums leading-none"
              style={{ color: activeMeta.accentHex }}
            >
              {displayMeters}m
            </span>
            <span className="font-mono text-xs sm:text-sm font-semibold text-[#E2E8F0] tabular-nums">
              +{livePoints} pts
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
