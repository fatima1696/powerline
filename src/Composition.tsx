import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { ScriptManifest } from './types';
import { StockbridgeScene3D } from './scenes/StockbridgeScene3D';
import { HudAndCaptions } from './components/HudAndCaptions';

interface Props {
  manifest: ScriptManifest;
}

export const ExplainerComposition: React.FC<Props> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const currentBeat =
    manifest.beats.find((b) => frame >= b.startFrame && frame < b.endFrame) ||
    manifest.beats[manifest.beats.length - 1];

  return (
    <AbsoluteFill style={{ backgroundColor: '#091122' }}>
      <Audio src={staticFile('narration.mp3')} />
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, position: [0, 0.3, 6] }}>
        <StockbridgeScene3D beat={currentBeat} />
      </ThreeCanvas>
      <HudAndCaptions beat={currentBeat} />
    </AbsoluteFill>
  );
};
