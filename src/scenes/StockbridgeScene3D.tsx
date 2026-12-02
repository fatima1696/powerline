import React, { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { interpolate, useCurrentFrame } from 'remotion';
import * as THREE from 'three';
import { BeatTiming } from '../types';

interface SceneProps {
  beat: BeatTiming;
}

const DamperAssembly: React.FC<{
  cablePhase: number;
  damperPhase: number;
  flexHeat: number;
  isRigid?: boolean;
}> = ({ cablePhase, damperPhase, flexHeat, isRigid = false }) => {
  const cableY = Math.sin(cablePhase) * 0.22;
  const weightOffset = isRigid ? cableY : Math.sin(damperPhase) * 0.48;
  const messengerTilt = isRigid ? 0 : (weightOffset - cableY) * 0.65;

  const messengerColor = useMemo(() => {
    const c1 = new THREE.Color('#94a3b8');
    const c2 = new THREE.Color('#ff5500');
    return c1.lerp(c2, Math.min(1, Math.max(0, flexHeat)));
  }, [flexHeat]);

  return (
    <group position={[0, cableY, 0]}>
      {/* Center Clamp */}
      <mesh castShadow>
        <boxGeometry args={[0.38, 0.44, 0.34]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.26, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.22, 16]} />
        <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Messenger Cable Left & Right */}
      <group position={[0, -0.34, 0]}>
        <mesh position={[-0.75, (weightOffset - cableY) * 0.45, 0]} rotation={[0, 0, -messengerTilt]}>
          <cylinderGeometry args={[0.045, 0.045, 1.5, 16]} />
          <meshStandardMaterial
            color={messengerColor}
            emissive={messengerColor}
            emissiveIntensity={flexHeat * 1.4}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0.75, (weightOffset - cableY) * 0.45, 0]} rotation={[0, 0, messengerTilt]}>
          <cylinderGeometry args={[0.045, 0.045, 1.5, 16]} />
          <meshStandardMaterial
            color={messengerColor}
            emissive={messengerColor}
            emissiveIntensity={flexHeat * 1.4}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

        {/* Left Heavy Dumbbell Weight */}
        <group position={[-1.55, weightOffset - cableY, 0]} rotation={[0, 0, -messengerTilt * 0.7]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.24, 0.19, 0.68, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[-0.36, 0, 0]}>
            <sphereGeometry args={[0.24, 24, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
        </group>

        {/* Right Heavy Dumbbell Weight */}
        <group position={[1.55, weightOffset - cableY, 0]} rotation={[0, 0, messengerTilt * 0.7]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.19, 0.24, 0.68, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[0.36, 0, 0]}>
            <sphereGeometry args={[0.24, 24, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const StockbridgeScene3D: React.FC<SceneProps> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const localFrame = frame - beat.startFrame;
  const progress = Math.min(1, Math.max(0, localFrame / Math.max(1, beat.durationFrames)));

  // Deterministic Camera Choreography per scene mode
  useMemo(() => {
    if (beat.scene === 'hero_line' || beat.scene === 'outro_line') {
      const z = interpolate(progress, [0, 1], [6.4, 5.2]);
      const x = interpolate(progress, [0, 1], [-0.9, 0.8]);
      camera.position.set(x, 0.35, z);
      camera.lookAt(0, -0.25, 0);
    } else if (beat.scene === 'vortex_shedding') {
      camera.position.set(0.2, 0.2, 5.8);
      camera.lookAt(0, 0, 0);
    } else if (beat.scene === 'strand_fatigue') {
      const z = interpolate(progress, [0, 1], [4.6, 3.1]);
      camera.position.set(-1.6, 0.25, z);
      camera.lookAt(-2.1, 0, 0);
    } else if (beat.scene === 'rigid_vs_stockbridge') {
      camera.position.set(0, 0.1, 6.8);
      camera.lookAt(0, -0.1, 0);
    } else if (beat.scene === 'damping_cutaway') {
      const x = interpolate(progress, [0, 1], [0.6, -0.5]);
      const z = interpolate(progress, [0, 1], [4.3, 3.7]);
      camera.position.set(x, -0.15, z);
      camera.lookAt(0, -0.35, 0);
    }
  }, [beat.scene, camera, progress]);

  // Physics simulation values driven strictly by frame
  const fastOsc = frame * 0.42;
  const isDamped =
    beat.id === 'out_of_phase' || beat.id === 'heat_dissipation' || beat.scene === 'outro_line';
  const dampingEnvelope = isDamped ? interpolate(localFrame, [0, 60], [1, 0.18], { extrapolateRight: 'clamp' }) : 1;
  const cableAmp =
    beat.scene === 'vortex_shedding' || beat.scene === 'strand_fatigue' || beat.scene === 'rigid_vs_stockbridge' || beat.scene === 'damping_cutaway'
      ? 0.22 * dampingEnvelope
      : 0.04;

  const cableY = Math.sin(fastOsc) * cableAmp;
  const flexHeat =
    beat.id === 'heat_dissipation'
      ? interpolate(localFrame, [0, 45], [0.15, 1], { extrapolateRight: 'clamp' })
      : beat.id === 'out_of_phase'
      ? 0.35
      : 0;

  // Vortex particles for wind flow scene
  const vortices = useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);

  // Multi-strand cable segments
  const strandAngles = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3);

  return (
    <>
      <color attach="background" args={['#091122']} />
      <fog attach="fog" args={['#091122', 8, 20]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 7, 6]} intensity={1.7} color="#ffffff" />
      <pointLight position={[-4, -3, 4]} intensity={0.9} color="#38bdf8" />
      <pointLight position={[0, -1, 2]} intensity={flexHeat * 2.5} color="#ff5500" />

      {/* Subtle scientific grid backdrop */}
      <gridHelper args={[18, 24, '#1e293b', '#131d33']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -3.5]} />

      {/* Main Stranded Conductor Cable */}
      <group position={[0, cableY, 0]}>
        {strandAngles.map((ang, idx) => {
          const isCracked = beat.scene === 'strand_fatigue' && idx < 2;
          return (
            <mesh
              key={idx}
              position={[0, Math.sin(ang) * 0.065, Math.cos(ang) * 0.065]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.045, 0.045, 9, 16]} />
              <meshStandardMaterial
                color={isCracked ? '#ef4444' : '#e2e8f0'}
                emissive={isCracked ? '#dc2626' : '#000000'}
                emissiveIntensity={isCracked ? 0.6 + 0.4 * Math.sin(frame * 0.5) : 0}
                metalness={0.85}
                roughness={0.22}
              />
            </mesh>
          );
        })}
      </group>

      {/* Tower Suspension Clamp on Left for Strand Fatigue Scene */}
      {beat.scene === 'strand_fatigue' && (
        <group position={[-2.45, 0, 0]}>
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[0.35, 1.5, 0.35]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.55, 0.42, 0.42]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Glowing Stress Hotspot Ring */}
          <mesh position={[0.42, cableY, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.22, 0.035, 16, 32]} />
            <meshBasicMaterial color="#ff4d4d" />
          </mesh>
        </group>
      )}

      {/* Alternating Karman Vortex Shedding Swirls */}
      {beat.scene === 'vortex_shedding' &&
        vortices.map((i) => {
          const cycle = ((frame * 0.045 + i * 0.22) % 1);
          const x = interpolate(cycle, [0, 1], [-0.4, 3.8]);
          const sign = i % 2 === 0 ? 1 : -1;
          const y = sign * (0.45 + cycle * 0.65);
          const scale = interpolate(cycle, [0, 0.2, 1], [0.2, 1, 0.3]);
          return (
            <mesh key={i} position={[x, y, 0]} rotation={[0, 0, sign * frame * 0.15]}>
              <torusGeometry args={[0.24 * scale, 0.025, 12, 28, Math.PI * 1.65]} />
              <meshBasicMaterial color={sign > 0 ? '#38bdf8' : '#fbbf24'} transparent opacity={1 - cycle * 0.75} />
            </mesh>
          );
        })}

      {/* Rigid Clamped Weight vs Stockbridge Comparison */}
      {beat.scene === 'rigid_vs_stockbridge' && beat.id === 'rigid_fail' && (
        <group position={[0, cableY - 0.35, 0]}>
          <mesh>
            <sphereGeometry args={[0.45, 28, 28]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.36, 0.32, 0.36]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Stockbridge Damper Assembly */}
      {(beat.scene === 'hero_line' ||
        beat.scene === 'outro_line' ||
        beat.scene === 'damping_cutaway' ||
        (beat.scene === 'rigid_vs_stockbridge' && beat.id === 'stockbridge_invent')) && (
        <DamperAssembly
          cablePhase={fastOsc}
          damperPhase={fastOsc + Math.PI * 0.88}
          flexHeat={flexHeat}
          isRigid={false}
        />
      )}
    </>
  );
};
