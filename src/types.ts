export interface BeatTiming {
  id: string;
  scene: 'hero_line' | 'vortex_shedding' | 'strand_fatigue' | 'rigid_vs_stockbridge' | 'damping_cutaway' | 'outro_line';
  hud: string;
  text: string;
  highlight: string[];
  startFrame: number;
  durationFrames: number;
  endFrame: number;
}

export interface ScriptManifest {
  fps: number;
  totalFrames: number;
  beats: BeatTiming[];
}
