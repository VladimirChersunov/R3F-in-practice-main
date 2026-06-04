import React, { useEffect, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Mesh } from "three";

// based on "Chevrolet Corvette (C7)" (https://sketchfab.com/3d-models/chevrolet-corvette-c7-2b509d1bce104224b147c81757f6f43a) 
// by Martin Trafas (https://sketchfab.com/Bexxie) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
export function Car() {
  const gltf = useLoader(
    GLTFLoader,
    process.env.PUBLIC_URL + "models/car/scene.gltf"
  );
  const audioContextRef = useRef(null);
  const hornTimeoutRef = useRef(null);
  const hornStateRef = useRef({
    isPlaying: false,
    masterGain: null,
    oscillators: [],
  });
  const pressedKeys = useRef({
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
  });
  const wheelRotation = useRef(0);
  
  useEffect(() => {
    gltf.scene.scale.set(0.005, 0.005, 0.005);
    gltf.scene.position.set(0, -0.035, 0);
    gltf.scene.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        object.material.envMapIntensity = 20;
      }
    });
  }, [gltf]);

  useEffect(() => {
    const stopHorn = () => {
      if (!hornStateRef.current.isPlaying) {
        return;
      }

      if (hornTimeoutRef.current) {
        window.clearTimeout(hornTimeoutRef.current);
        hornTimeoutRef.current = null;
      }

      const audioContext = audioContextRef.current;
      const stopAt = audioContext ? audioContext.currentTime + 0.08 : 0;

      if (hornStateRef.current.masterGain && audioContext) {
        hornStateRef.current.masterGain.gain.cancelScheduledValues(audioContext.currentTime);
        hornStateRef.current.masterGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.03);
      }

      hornStateRef.current.oscillators.forEach((oscillator) => {
        try {
          oscillator.stop(stopAt);
        } catch (error) {
        }
      });

      hornStateRef.current = {
        isPlaying: false,
        masterGain: null,
        oscillators: [],
      };
    };

    const playHorn = async () => {
      if (hornStateRef.current.isPlaying) {
        return;
      }

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) {
        return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      const audioContext = audioContextRef.current;

      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

      const masterGain = audioContext.createGain();
      const lowOscillator = audioContext.createOscillator();
      const highOscillator = audioContext.createOscillator();
      const filter = audioContext.createBiquadFilter();

      lowOscillator.type = "sawtooth";
      lowOscillator.frequency.setValueAtTime(392, audioContext.currentTime);
      highOscillator.type = "square";
      highOscillator.frequency.setValueAtTime(466, audioContext.currentTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, audioContext.currentTime);
      filter.Q.setValueAtTime(0.7, audioContext.currentTime);

      masterGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.09, audioContext.currentTime + 0.03);

      lowOscillator.connect(filter);
      highOscillator.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(audioContext.destination);

      lowOscillator.start();
      highOscillator.start();

      hornStateRef.current = {
        isPlaying: true,
        masterGain,
        oscillators: [lowOscillator, highOscillator],
      };

      hornTimeoutRef.current = window.setTimeout(() => {
        stopHorn();
      }, 350);
    };

    const handleKeyDown = (event) => {
      if (event.code === "Digit1") {
        event.preventDefault();
        void playHorn();
      }

      if (event.code in pressedKeys.current) {
        pressedKeys.current[event.code] = true;
      }
    };

    const handleKeyUp = (event) => {
      if (event.code === "Digit1") {
        event.preventDefault();
        stopHorn();
      }

      if (event.code in pressedKeys.current) {
        pressedKeys.current[event.code] = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      stopHorn();

      if (audioContextRef.current) {
        void audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  useFrame((state, delta) => {
    const moveSpeed = 3.5;
    const turnSpeed = 1.8;
    let xAxis = 0;
    let zAxis = 0;

    if (pressedKeys.current.ArrowLeft) {
      xAxis += 1;
    }

    if (pressedKeys.current.ArrowRight) {
      xAxis -= 1;
    }

    if (pressedKeys.current.ArrowUp) {
      zAxis += 1;
    }

    if (pressedKeys.current.ArrowDown) {
      zAxis -= 1;
    }

    const moveLength = Math.hypot(xAxis, zAxis) || 1;
    const normalizedX = xAxis / moveLength;
    const normalizedZ = zAxis / moveLength;

    gltf.scene.position.x = Math.max(
      -2.75,
      Math.min(2.75, gltf.scene.position.x + normalizedX * moveSpeed * delta)
    );
    gltf.scene.position.z = Math.max(
      -13,
      Math.min(13, gltf.scene.position.z + normalizedZ * moveSpeed * delta)
    );

    if (xAxis !== 0) {
      gltf.scene.rotation.y = -normalizedX * turnSpeed * 0.35;
    } else {
      gltf.scene.rotation.y *= 0.9;
    }

    let group = gltf.scene.children[0].children[0].children[0];
    wheelRotation.current += -normalizedZ * moveSpeed * delta * 2.4;
    group.children[0].rotation.x = wheelRotation.current;
    group.children[2].rotation.x = wheelRotation.current;
    group.children[4].rotation.x = wheelRotation.current;
    group.children[6].rotation.x = wheelRotation.current;
  });

  return <primitive object={gltf.scene} />;
}
