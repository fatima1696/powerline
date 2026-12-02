import React, { useEffect, useRef } from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BeatTiming, ScriptManifest } from './types';
import { HudAndCaptions } from './components/HudAndCaptions';

interface Props {
  manifest: ScriptManifest;
}

function drawMetallicDumbbell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const barGrad = ctx.createLinearGradient(-44, -14, 44, 14);
  barGrad.addColorStop(0, '#475569');
  barGrad.addColorStop(0.5, '#cbd5e1');
  barGrad.addColorStop(1, '#334155');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(-42, -10, 84, 20, 8);
  ctx.fill();

  const leftGrad = ctx.createRadialGradient(-52, -14, 4, -46, 0, 34);
  leftGrad.addColorStop(0, '#94a3b8');
  leftGrad.addColorStop(0.55, '#334155');
  leftGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.ellipse(-46, 0, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  const rightGrad = ctx.createRadialGradient(40, -14, 4, 46, 0, 34);
  rightGrad.addColorStop(0, '#94a3b8');
  rightGrad.addColorStop(0.55, '#334155');
  rightGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.ellipse(46, 0, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDamperSystem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cableY: number,
  damperOffsetY: number,
  flexHeat: number,
  zoom: number
) {
  ctx.save();
  ctx.translate(cx, cableY);
  ctx.scale(zoom, zoom);

  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-24, -22, 48, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.fillRect(-6, 22, 12, 24);

  const leftWeightX = -195;
  const rightWeightX = 195;
  const pivotX = 0;
  const pivotY = 46;
  const tipY = 46 + damperOffsetY;

  ctx.save();
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  if (flexHeat > 0.05) {
    ctx.strokeStyle = `rgba(255, 105, 25, ${0.35 + flexHeat * 0.65})`;
    ctx.shadowColor = '#ff5500';
    ctx.shadowBlur = 24 * flexHeat;
  } else {
    ctx.strokeStyle = '#94a3b8';
  }

  ctx.beginPath();
  ctx.moveTo(leftWeightX, tipY);
  ctx.quadraticCurveTo(leftWeightX * 0.45, pivotY + damperOffsetY * 0.25, pivotX, pivotY);
  ctx.quadraticCurveTo(rightWeightX * 0.45, pivotY + damperOffsetY * 0.25, rightWeightX, tipY);
  ctx.stroke();
  ctx.restore();

  const tiltAngle = Math.atan2(tipY - pivotY, 195) * 0.55;
  drawMetallicDumbbell(ctx, leftWeightX, tipY, -tiltAngle, 1.05);
  drawMetallicDumbbell(ctx, rightWeightX, tipY, tiltAngle, 1.05);

  ctx.restore();
}

const StockbridgeCanvasScene: React.FC<{
  beat: BeatTiming;
  width: number;
  height: number;
}> = ({ beat, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();
  const localFrame = frame - beat.startFrame;
  const progress = Math.min(1, Math.max(0, localFrame / Math.max(1, beat.durationFrames)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#070e1c');
    bgGrad.addColorStop(0.5, '#0d1930');
    bgGrad.addColorStop(1, '#070d19');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.06)';
    ctx.lineWidth = 2;
    const gridStep = 90;
    const gridShiftX = (frame * 1.2) % gridStep;
    for (let x = -gridStep + gridShiftX; x < width + gridStep; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const fastOsc = frame * 0.44;
    const isDamped =
      beat.id === 'out_of_phase' || beat.id === 'heat_dissipation' || beat.scene === 'outro_line';
    const dampingEnvelope = isDamped
      ? interpolate(localFrame, [0, 60], [1, 0.16], { extrapolateRight: 'clamp' })
      : 1;

    const cableAmp =
      beat.scene === 'vortex_shedding' ||
      beat.scene === 'strand_fatigue' ||
      beat.scene === 'rigid_vs_stockbridge' ||
      beat.scene === 'damping_cutaway'
        ? 34 * dampingEnvelope
        : 8;

    const baseCableY = height * 0.44;
    const cableY = baseCableY + Math.sin(fastOsc) * cableAmp;

    const panX =
      beat.scene === 'hero_line' || beat.scene === 'outro_line'
        ? interpolate(progress, [0, 1], [-45, 45])
        : beat.scene === 'strand_fatigue'
        ? interpolate(progress, [0, 1], [60, 190])
        : 0;

    const zoom =
      beat.scene === 'strand_fatigue'
        ? interpolate(progress, [0, 1], [1.05, 1.32])
        : beat.scene === 'damping_cutaway'
        ? interpolate(progress, [0, 1], [1.05, 1.2])
        : 1.0;

    const flexHeat =
      beat.id === 'heat_dissipation'
        ? interpolate(localFrame, [0, 45], [0.15, 1], { extrapolateRight: 'clamp' })
        : beat.id === 'out_of_phase'
        ? 0.35
        : 0;

    ctx.save();
    ctx.translate(panX, 0);

    for (let s = -2; s <= 2; s++) {
      const isCracked = beat.scene === 'strand_fatigue' && Math.abs(s) === 1;
      ctx.strokeStyle = isCracked ? '#f87171' : s === 0 ? '#f8fafc' : '#94a3b8';
      ctx.lineWidth = s === 0 ? 10 : 7;
      ctx.beginPath();
      for (let x = -220; x <= width + 220; x += 24) {
        const wave = Math.sin(x * 0.011 - fastOsc) * cableAmp + s * 9;
        const py = baseCableY + wave;
        if (x === -220) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }

    if (beat.scene === 'strand_fatigue') {
      const towerX = 250;
      ctx.fillStyle = '#475569';
      ctx.fillRect(towerX - 28, baseCableY - 260, 56, 260);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(towerX - 42, cableY - 28, 84, 56, 10);
      ctx.fill();

      const pulse = 1 + 0.18 * Math.sin(frame * 0.5);
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(towerX + 68, cableY, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (beat.scene === 'vortex_shedding') {
      const windX = width * 0.45;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 4;
      for (let w = -1; w <= 1; w++) {
        const wy = cableY + w * 70;
        const shift = (frame * 9 + w * 30) % 120;
        ctx.beginPath();
        ctx.moveTo(90 + shift, wy);
        ctx.lineTo(190 + shift, wy);
        ctx.stroke();
      }

      for (let i = 0; i < 12; i++) {
        const cycle = (frame * 0.045 + i * 0.22) % 1;
        const vx = windX + cycle * 430;
        const side = i % 2 === 0 ? -1 : 1;
        const vy = cableY + side * (48 + cycle * 95);
        const radius = interpolate(cycle, [0, 0.25, 1], [8, 34, 14]);
        const alpha = 1 - cycle * 0.75;

        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(side * frame * 0.2);
        ctx.strokeStyle =
          side < 0 ? `rgba(56, 189, 248, ${alpha})` : `rgba(251, 191, 36, ${alpha})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (beat.scene === 'rigid_vs_stockbridge' && beat.id === 'rigid_fail') {
      drawMetallicDumbbell(ctx, width * 0.5, cableY + 34, 0, 1.15);
    } else if (
      beat.scene === 'hero_line' ||
      beat.scene === 'outro_line' ||
      beat.scene === 'damping_cutaway' ||
      (beat.scene === 'rigid_vs_stockbridge' && beat.id === 'stockbridge_invent')
    ) {
      const damperOffsetY = Math.sin(fastOsc + Math.PI * 0.88) * 68 * dampingEnvelope;
      drawDamperSystem(ctx, width * 0.5, cableY, damperOffsetY, flexHeat, zoom);
    }

    ctx.restore();
  }, [beat, frame, height, localFrame, progress, width]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
};

export const ExplainerComposition: React.FC<Props> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const currentBeat =
    manifest.beats.find((b) => frame >= b.startFrame && frame < b.endFrame) ||
    manifest.beats[manifest.beats.length - 1];

  return (
    <AbsoluteFill style={{ backgroundColor: '#091122' }}>
      <Audio src={staticFile('narration.mp3')} />
      <StockbridgeCanvasScene beat={currentBeat} width={width} height={height} />
      <HudAndCaptions beat={currentBeat} />
    </AbsoluteFill>
  );
};
