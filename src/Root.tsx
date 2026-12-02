import React from 'react';
import { Composition } from 'remotion';
import { ExplainerComposition } from './Composition';
import manifestData from '../public/script-timing.json';
import { ScriptManifest } from './types';

const manifest = manifestData as ScriptManifest;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="StockbridgeDamper"
      component={ExplainerComposition}
      durationInFrames={manifest.totalFrames || 1650}
      fps={manifest.fps || 30}
      width={1080}
      height={1920}
      defaultProps={{ manifest }}
    />
  );
};
