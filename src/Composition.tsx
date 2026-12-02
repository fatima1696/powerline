import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ScriptManifest } from './types';
import { StockbridgeCanvasScene } from './scenes/StockbridgeCanvasScene';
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
      <StockbridgeCanvasScene beat={currentBeat} width={width} height={height} />
      <HudAndCaptions beat={currentBeat} />
    </AbsoluteFill>
  );
};
