import React, { useEffect } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import { RepeatWrapping, TextureLoader } from "three";

export function Ground() {
  const laneDashPositions = [-16, -11, -6, -1, 4, 9, 14];

  // thanks to https://polyhaven.com/a/rough_plasterbrick_05 !
  const [roughness, normal] = useLoader(TextureLoader, [
    process.env.PUBLIC_URL + "textures/terrain-roughness.jpg",
    process.env.PUBLIC_URL + "textures/terrain-normal.jpg",
  ]);

  useEffect(() => {
    [normal, roughness].forEach((t) => {
      t.wrapS = RepeatWrapping;
      t.wrapT = RepeatWrapping;
      t.repeat.set(2, 12);
      t.offset.set(0, 0);
    });
  }, [normal, roughness]);

  useFrame((state, delta) => {
    let t = -state.clock.getElapsedTime() * 0.128;
    roughness.offset.set(0, t % 1);
    normal.offset.set(0, t % 1);
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI * 0.5} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial color={[0.02, 0.02, 0.03]} roughness={0.95} />
      </mesh>

      <mesh rotation-x={-Math.PI * 0.5} position={[0, 0.01, 0]} castShadow receiveShadow>
        <planeGeometry args={[9, 34]} />
        <MeshReflectorMaterial
          envMapIntensity={0}
          normalMap={normal}
          normalScale={[0.15, 0.15]}
          roughnessMap={roughness}
          dithering={true}
          color={[0.04, 0.04, 0.045]}
          roughness={0.82}
          blur={[1000, 400]}
          mixBlur={25}
          mixStrength={65}
          mixContrast={1}
          resolution={1024}
          mirror={0}
          depthScale={0.01}
          minDepthThreshold={0.9}
          maxDepthThreshold={1}
          depthToBlurRatioBias={0.25}
          debug={0}
          reflectorOffset={0.2}
        />
      </mesh>

      <mesh rotation-x={-Math.PI * 0.5} position={[-4.15, 0.02, 0]}>
        <planeGeometry args={[0.14, 34]} />
        <meshStandardMaterial color={[0.95, 0.18, 0.42]} emissive={[0.55, 0.05, 0.18]} />
      </mesh>

      <mesh rotation-x={-Math.PI * 0.5} position={[4.15, 0.02, 0]}>
        <planeGeometry args={[0.14, 34]} />
        <meshStandardMaterial color={[0.2, 0.75, 1]} emissive={[0.05, 0.2, 0.35]} />
      </mesh>

      {laneDashPositions.map((z) => (
        <mesh key={z} rotation-x={-Math.PI * 0.5} position={[0, 0.02, z]}>
          <planeGeometry args={[0.18, 2.4]} />
          <meshStandardMaterial color={[0.92, 0.92, 0.85]} emissive={[0.2, 0.2, 0.16]} />
        </mesh>
      ))}
    </group>
  );
}
