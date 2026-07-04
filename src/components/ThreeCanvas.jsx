import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildDummy } from '../utils/dummyBuilder.js';

// Custom Fragment Shader for falling Matrix code rain
const MatrixRainShader = {
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform float speed;
    uniform float mode; // 0 = standard matrix, 1 = calm wave
    varying vec2 vUv;

    // Pseudo-random generator
    float random(float x) {
      return fract(sin(x) * 43758.5453123);
    }

    void main() {
      vec3 color = vec3(0.0);

      if (mode < 0.5) {
        // --- MATRIX RAIN MODE ---
        // Column size (reduced from 40 to 18 for clarity)
        float numCols = 18.0;
        float colId = floor(vUv.x * numCols);
        float colUvX = fract(vUv.x * numCols);

        // Hide ~65% of the columns randomly to reduce density and clear the space
        float colActive = step(0.65, random(colId + 7.12));

        // Falling seed values per column
        float colOffset = random(colId) * 10.0;
        float colSpeed = (random(colId) * 0.35 + 0.2) * speed;
        
        // Vertical coordinates with speed
        float yCoord = vUv.y + time * colSpeed + colOffset;
        
        // Row grid (reduced from 25 to 14)
        float numRows = 14.0;
        float rowId = floor(yCoord * numRows);
        float rowUvY = fract(yCoord * numRows);

        // Falling glow tail
        float dropProgress = fract(yCoord);
        float tail = smoothstep(0.0, 0.9, dropProgress) * (1.0 - smoothstep(0.9, 1.0, dropProgress));
        
        // Combine grid, tail, and active gate
        float lineGrid = step(0.15, colUvX) * step(0.15, rowUvY);
        float finalGlow = tail * lineGrid * (0.2 + 0.8 * random(rowId + colId)) * colActive;

        // Color mix - significantly dimmed (from 0.95 to 0.15) for high clarity
        color = vec3(0.0, 1.0, 0.4) * finalGlow * 0.18;
        // Sparking head of the drop - dim green instead of bright white
        if (dropProgress > 0.94) {
          color = vec3(0.0, 0.8, 0.3) * 0.25 * lineGrid * colActive;
        }

      } else {
        // --- CALM BREATHING WAVE MODE ---
        // Single central horizontal line representing a calm EEG or breathing flow
        float waveSpeed = time * 2.0;
        float waveAmp = 0.15;
        // Standard sine wave with simplex-like ripples
        float waveY = 0.5 + sin(vUv.x * 12.0 - waveSpeed) * waveAmp * sin(time * 0.5);
        
        // Thickness of line
        float dist = abs(vUv.y - waveY);
        float glow = exp(-dist * 40.0);
        
        color = vec3(0.0, 0.9, 0.4) * glow * 1.2;
      }

      gl_FragColor = vec4(color, color.g * 0.35); // Alpha based on green intensity
    }
  `
};

// Custom Shader for the 3D grid floor with wave deformation
const GridFloorShader = {
  vertexShader: `
    uniform float time;
    uniform float warpStrength;
    varying vec2 vUv;
    varying float vElevation;

    void main() {
      vUv = uv;
      vec4 modelPosition = modelMatrix * vec4(position, 1.0);
      
      // Calculate dynamic waves on the grid floor
      float dist = length(modelPosition.xz);
      float elevation = sin(dist * 0.5 - time * 1.5) * warpStrength * 0.5;
      modelPosition.y += elevation;
      
      vElevation = elevation;
      vec4 viewPosition = viewMatrix * modelPosition;
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    varying float vElevation;

    void main() {
      // Create grid lines
      vec2 grid = abs(fract(vUv * 30.0 - 0.5) - 0.5) / fwidth(vUv * 30.0);
      float gridLine = 1.0 - min(grid.x, grid.y);
      float finalGrid = clamp(gridLine, 0.0, 1.0);

      // Fade out grid in distance (circular falloff)
      float dist = length(vUv - 0.5);
      float radialFade = smoothstep(0.5, 0.1, dist);

      // Color base (phosphor green, shifts color depending on wave height)
      vec3 gridColor = vec3(0.0, 1.0, 0.4) * (1.0 + vElevation * 0.5);
      
      gl_FragColor = vec4(gridColor * finalGrid, finalGrid * radialFade * 0.8);
    }
  `
};

function ThreeCanvas({ activeTab, activeExercise, settings }) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const uniformsRef = useRef({
    time: { value: 0 },
    speed: { value: 1.0 },
    mode: { value: 0 },
    warpStrength: { value: 0.4 }
  });
  const dummyRef = useRef(null);
  const jointsRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // --- SETUP SCENE ---
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050a06, 0.08);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 2.5, 5.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x050a06, 1.0);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2.05; // Keep camera above grid floor
    controls.minDistance = 2;
    controls.maxDistance = 15;
    controls.target.set(0, 1.8, 0); // Focus on dummy torso

    // --- ADD GRID FLOOR ---
    const gridGeometry = new THREE.PlaneGeometry(30, 30, 80, 80);
    const gridMaterial = new THREE.ShaderMaterial({
      vertexShader: GridFloorShader.vertexShader,
      fragmentShader: GridFloorShader.fragmentShader,
      uniforms: {
        time: uniformsRef.current.time,
        warpStrength: uniformsRef.current.warpStrength
      },
      transparent: true,
      depthWrite: false
    });
    const grid = new THREE.Mesh(gridGeometry, gridMaterial);
    grid.rotation.x = -Math.PI / 2;
    scene.add(grid);

    // --- ADD MATRIX RAIN BACKGROUND ---
    const bgGeometry = new THREE.PlaneGeometry(24, 16);
    const bgMaterial = new THREE.ShaderMaterial({
      vertexShader: MatrixRainShader.vertexShader,
      fragmentShader: MatrixRainShader.fragmentShader,
      uniforms: {
        time: uniformsRef.current.time,
        speed: uniformsRef.current.speed,
        mode: uniformsRef.current.mode
      },
      transparent: true,
      depthWrite: false
    });
    const bg = new THREE.Mesh(bgGeometry, bgMaterial);
    bg.position.set(0, 5, -8);
    scene.add(bg);

    // --- ADD PROCEDURAL DUMMY ---
    const { root, joints } = buildDummy();
    scene.add(root);
    dummyRef.current = root;
    jointsRef.current = joints;

    // Helper grid for targeting visual alignment
    const polarHelper = new THREE.GridHelper(10, 10, 0x00ff66, 0x002c10);
    polarHelper.position.y = 0.01;
    scene.add(polarHelper);

    // --- RESIZE HANDLER ---
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    
    // Resize Observer for split-panel movements
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);

    // --- ANIMATION SYSTEM ---
    const clock = new THREE.Clock();
    let frameId;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      
      const elapsedTime = clock.getElapsedTime();
      uniformsRef.current.time.value = elapsedTime;

      // Update configuration uniforms
      uniformsRef.current.speed.value = settings.matrixCodeSpeed;
      uniformsRef.current.warpStrength.value = settings.gridDeformation;

      // Update background mode based on tab
      // Mode 1: Calm EEG wave during sleep resets, Mode 0: Code rain otherwise
      if (activeTab === 'sleep-transitions') {
        uniformsRef.current.mode.value = 1.0;
      } else {
        uniformsRef.current.mode.value = 0.0;
      }

      // Orbit camera slowly around dummy if user is not actively dragging
      if (!controls.state === -1) {
        scene.rotation.y = elapsedTime * 0.02 * settings.rotationSpeed;
      } else {
        scene.rotation.y = 0; // Lock to controls rotations
      }

      // --- PROCEDURAL ANIMATIONS FOR EXERCISES ---
      if (jointsRef.current && dummyRef.current) {
        const j = jointsRef.current;
        const d = dummyRef.current;
        const time = elapsedTime * 2.5 * settings.rotationSpeed;

        // Reset positions/rotations to default base state first
        d.position.set(0, 0, 0);
        d.rotation.set(0, 0, 0);
        
        j.pelvis.position.set(0, 2.0, 0);
        j.spine.rotation.set(0, 0, 0);
        j.chest.rotation.set(0, 0, 0);
        j.neck.rotation.set(0, 0, 0);
        j.head.rotation.set(0, 0, 0);

        j.leftHip.rotation.set(0, 0, 0);
        j.leftKnee.rotation.set(0, 0, 0);
        j.leftAnkle.rotation.set(0, 0, 0);

        j.rightHip.rotation.set(0, 0, 0);
        j.rightKnee.rotation.set(0, 0, 0);
        j.rightAnkle.rotation.set(0, 0, 0);

        j.leftShoulder.rotation.set(0, 0, Math.PI / 6);
        j.leftElbow.rotation.set(0, 0, 0);
        j.rightShoulder.rotation.set(0, 0, -Math.PI / 6);
        j.rightElbow.rotation.set(0, 0, 0);

        switch (activeExercise) {
          case 'squats': {
            // Pelvis goes up/down
            const cycle = Math.sin(time);
            const squatDepth = (cycle * 0.5) - 0.5; // range -1.0 to 0
            
            j.pelvis.position.y = 2.0 + squatDepth * 0.8;
            
            // Hips hinge forward
            j.leftHip.rotation.x = -squatDepth * 1.1;
            j.rightHip.rotation.x = -squatDepth * 1.1;
            
            // Knees flex backwards
            j.leftKnee.rotation.x = squatDepth * 2.2;
            j.rightKnee.rotation.x = squatDepth * 2.2;
            
            // Ankles flex forward to keep feet flat
            j.leftAnkle.rotation.x = -squatDepth * 1.1;
            j.rightAnkle.rotation.x = -squatDepth * 1.1;
            
            // Spine hinges slightly forward
            j.spine.rotation.x = -squatDepth * 0.3;
            
            // Arms rise forward for balance
            j.leftShoulder.rotation.z = Math.PI / 2;
            j.leftShoulder.rotation.x = -squatDepth * 1.5;
            j.rightShoulder.rotation.z = -Math.PI / 2;
            j.rightShoulder.rotation.x = -squatDepth * 1.5;
            break;
          }
          case 'lunges': {
            // Reverse Lunges: alternates left/right leg back
            const cycle = Math.sin(time * 0.8); // slower cycle
            const isLeft = cycle > 0;
            const depth = Math.abs(cycle);
            
            j.pelvis.position.y = 2.0 - depth * 0.7;
            
            if (isLeft) {
              // Left leg steps back
              j.leftHip.rotation.x = depth * 1.2; // back extension
              j.leftKnee.rotation.x = -depth * 1.6; // bent knee
              j.leftAnkle.rotation.x = depth * 0.4;
              
              // Right leg (front leg)
              j.rightHip.rotation.x = -depth * 0.9; // forward flexion
              j.rightKnee.rotation.x = depth * 1.8; // bent knee
              j.rightAnkle.rotation.x = -depth * 0.9; // ankle flex
            } else {
              // Right leg steps back
              j.rightHip.rotation.x = depth * 1.2;
              j.rightKnee.rotation.x = -depth * 1.6;
              j.rightAnkle.rotation.x = depth * 0.4;
              
              // Left leg (front leg)
              j.leftHip.rotation.x = -depth * 0.9;
              j.leftKnee.rotation.x = depth * 1.8;
              j.leftAnkle.rotation.x = -depth * 0.9;
            }
            // Spine stable, arms on hips
            j.leftShoulder.rotation.z = Math.PI / 4;
            j.leftElbow.rotation.y = -Math.PI / 3;
            j.rightShoulder.rotation.z = -Math.PI / 4;
            j.rightElbow.rotation.y = Math.PI / 3;
            break;
          }
          case 'bridges': {
            // Lie flat, lift pelvis
            d.rotation.x = -Math.PI / 2;
            d.position.z = -0.5;
            
            // Adjust leg joints to be bent (feet flat on floor while lying)
            j.leftHip.position.y = -0.1; // adjust hip pivot
            j.leftHip.rotation.x = -1.0; 
            j.leftKnee.rotation.x = 2.0; 
            j.leftAnkle.rotation.x = -1.0;

            j.rightHip.position.y = -0.1;
            j.rightHip.rotation.x = -1.0; 
            j.rightKnee.rotation.x = 2.0; 
            j.rightAnkle.rotation.x = -1.0;

            // Lift hips (pelvis drives up towards ceiling - along global Z / local Y)
            const cycle = Math.sin(time) * 0.5 + 0.5; // 0 to 1
            j.pelvis.position.y = 0.5 + cycle * 0.8;
            
            // Hips extend as pelvis rises
            j.leftHip.rotation.x = -1.0 + cycle * 0.7;
            j.rightHip.rotation.x = -1.0 + cycle * 0.7;
            j.leftKnee.rotation.x = 2.0 - cycle * 0.8;
            j.rightKnee.rotation.x = 2.0 - cycle * 0.8;
            break;
          }
          case 'plank': {
            // Horizontal rigid board stance, slightly tilted
            d.rotation.x = -Math.PI / 2.3;
            d.position.y = 0.65;
            
            // Ankles extended, knees locked, hips straight
            j.leftAnkle.rotation.x = 0.6;
            j.rightAnkle.rotation.x = 0.6;
            
            // Alternate shoulder taps
            const tapCycle = Math.sin(time * 0.8);
            if (tapCycle > 0) {
              // Left hand stays down, right hand taps left shoulder
              j.rightShoulder.rotation.x = -0.5;
              j.rightShoulder.rotation.z = Math.PI / 4; // cross chest
              j.rightElbow.rotation.z = -Math.PI / 1.8;
            } else {
              // Right hand stays down, left hand taps right shoulder
              j.leftShoulder.rotation.x = -0.5;
              j.leftShoulder.rotation.z = -Math.PI / 4; // cross chest
              j.leftElbow.rotation.z = Math.PI / 1.8;
            }
            break;
          }
          case 'wall-sit': {
            // Static 90 deg sit
            j.pelvis.position.y = 1.35;
            j.pelvis.position.z = -0.5; // lean back
            
            j.leftHip.rotation.x = 1.4; // 90 deg
            j.leftKnee.rotation.x = -1.4; // 90 deg
            j.leftAnkle.rotation.x = 0;

            j.rightHip.rotation.x = 1.4;
            j.rightKnee.rotation.x = -1.4;
            j.rightAnkle.rotation.x = 0;
            
            // Arms extended forward, trembling slightly
            const tremor = Math.sin(elapsedTime * 60.0) * 0.012; // muscle burn tremor!
            j.leftShoulder.rotation.z = Math.PI / 2;
            j.leftShoulder.rotation.x = tremor;
            j.rightShoulder.rotation.z = -Math.PI / 2;
            j.rightShoulder.rotation.x = tremor;
            break;
          }
          case 'ma-bu': {
            // Deep wide squat, back straight
            j.pelvis.position.y = 1.3;
            
            // Rotate hips outward and flex
            j.leftHip.rotation.z = Math.PI / 6;
            j.leftHip.rotation.x = 1.2;
            j.leftKnee.rotation.x = -1.7;
            j.leftAnkle.rotation.x = 0.5;
            
            j.rightHip.rotation.z = -Math.PI / 6;
            j.rightHip.rotation.x = 1.2;
            j.rightKnee.rotation.x = -1.7;
            j.rightAnkle.rotation.x = 0.5;
            
            // Arms extended forward, steady
            j.leftShoulder.rotation.z = Math.PI / 2;
            j.rightShoulder.rotation.z = -Math.PI / 2;
            break;
          }
          case 'down-dog': {
            // Alternate between Down Dog (V shape) and Plank (flat)
            const cycle = Math.sin(time * 0.6) * 0.5 + 0.5; // 0 to 1
            
            // Intermediate rotations
            d.position.y = 0.7 + cycle * 0.6;
            d.rotation.x = -Math.PI / 2.3 + cycle * 0.5; // tilts upward in down dog
            
            j.pelvis.position.y = 2.0 - cycle * 0.3;
            j.spine.rotation.x = cycle * 0.5;
            
            // Hips hinge deep in down dog
            j.leftHip.rotation.x = cycle * 0.8;
            j.rightHip.rotation.x = cycle * 0.8;
            
            // Arms overhead in down dog
            j.leftShoulder.rotation.z = Math.PI / 6 - cycle * Math.PI / 2.5;
            j.rightShoulder.rotation.z = -Math.PI / 6 + cycle * Math.PI / 2.5;
            break;
          }
          case 'crescent': {
            // Static crescent lunge, arms overhead
            j.pelvis.position.y = 1.45;
            
            // Left leg forward
            j.leftHip.rotation.x = -1.0;
            j.leftKnee.rotation.x = 1.7;
            j.leftAnkle.rotation.x = -0.7;
            
            // Right leg back
            j.rightHip.rotation.x = 1.2;
            j.rightKnee.rotation.x = -0.5;
            
            // Arms high overhead
            j.leftShoulder.rotation.z = Math.PI - 0.2;
            j.rightShoulder.rotation.z = -Math.PI + 0.2;
            break;
          }
          case 'malasana': {
            // Deepest squat, chest high, palms together
            j.pelvis.position.y = 0.9;
            
            j.leftHip.rotation.z = Math.PI / 5;
            j.leftHip.rotation.x = 1.7;
            j.leftKnee.rotation.x = -2.3;
            j.leftAnkle.rotation.x = 0.6;

            j.rightHip.rotation.z = -Math.PI / 5;
            j.rightHip.rotation.x = 1.7;
            j.rightKnee.rotation.x = -2.3;
            j.rightAnkle.rotation.x = 0.6;
            
            // Hands at chest
            j.leftShoulder.rotation.z = Math.PI / 3;
            j.leftElbow.rotation.z = Math.PI / 2;
            j.rightShoulder.rotation.z = -Math.PI / 3;
            j.rightElbow.rotation.z = -Math.PI / 2;
            break;
          }
          case 'forward-fold': {
            // Sit flat, fold body completely forward
            d.rotation.x = -Math.PI / 2;
            d.position.z = -0.6;
            j.pelvis.position.y = 0.3;
            
            // Legs straight out in front
            j.leftHip.rotation.x = 0;
            j.rightHip.rotation.x = 0;
            
            // Hips and back fully bent forward
            j.pelvis.rotation.x = 1.3;
            j.spine.rotation.x = 0.5;
            
            // Hands reaching toes
            j.leftShoulder.rotation.z = Math.PI / 2;
            j.leftShoulder.rotation.x = 0.8;
            j.rightShoulder.rotation.z = -Math.PI / 2;
            j.rightShoulder.rotation.x = 0.8;
            break;
          }
          case 'water-fire': {
            // Floating in empty space, arms spread, rotating slowly
            const hover = Math.sin(elapsedTime * 0.8) * 0.2;
            d.position.y = 1.8 + hover;
            d.rotation.y = elapsedTime * 0.15;
            d.rotation.x = Math.sin(elapsedTime * 0.3) * 0.1;
            
            // Relaxed limbs
            j.leftShoulder.rotation.z = Math.PI / 2.5;
            j.rightShoulder.rotation.z = -Math.PI / 2.5;
            j.leftElbow.rotation.y = -Math.PI / 6;
            j.rightElbow.rotation.y = Math.PI / 6;
            
            j.leftHip.rotation.x = 0.2;
            j.rightHip.rotation.x = 0.2;
            j.leftKnee.rotation.x = -0.3;
            j.rightKnee.rotation.x = -0.3;
            break;
          }
          case 'inhale':
          case 'hold':
          case 'exhale':
          case 'xin-zhai': {
            // Meditative cross-legged lotus position, hovering
            const hover = Math.sin(elapsedTime * 0.5) * 0.1;
            d.position.y = 1.2 + hover;
            d.position.z = -0.2;
            
            // Cross legs
            j.leftHip.rotation.z = Math.PI / 4;
            j.leftHip.rotation.x = 1.3;
            j.leftKnee.rotation.x = -2.1;
            
            j.rightHip.rotation.z = -Math.PI / 4;
            j.rightHip.rotation.x = 1.3;
            j.rightKnee.rotation.x = -2.1;

            // Rest hands on knees (glowing flow)
            j.leftShoulder.rotation.z = Math.PI / 4;
            j.leftElbow.rotation.z = Math.PI / 4;
            j.rightShoulder.rotation.z = -Math.PI / 4;
            j.rightElbow.rotation.z = -Math.PI / 4;
            
            // Expand/Contract chest (breathing simulation)
            let breathExp = 1.0;
            if (activeExercise === 'inhale') {
              // 4s inhale: expand chest
              breathExp = 1.0 + (time % 4.0) * 0.05;
            } else if (activeExercise === 'hold') {
              breathExp = 1.2;
            } else if (activeExercise === 'exhale') {
              // 8s exhale: contract chest
              breathExp = 1.2 - (time % 8.0) * 0.025;
            }
            j.chest.scale.set(breathExp, 1.0, breathExp);
            break;
          }
          default: {
            // Default standby breathing idle
            const breath = Math.sin(elapsedTime * 1.5);
            j.chest.scale.set(1.0 + breath * 0.02, 1.0, 1.0 + breath * 0.02);
            j.pelvis.position.y = 2.0 + breath * 0.02;
            j.leftShoulder.rotation.z = Math.PI / 6 + breath * 0.02;
            j.rightShoulder.rotation.z = -Math.PI / 6 - breath * 0.02;
            break;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // --- CLEANUP ---
    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      
      // Traverse and dispose resources
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      if (rendererRef.current && rendererRef.current.domElement) {
        rendererRef.current.domElement.remove();
      }
      renderer.dispose();
    };
  }, [activeTab, activeExercise, settings.rotationSpeed, settings.gridDeformation]);

  return (
    <div 
      ref={containerRef} 
      style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }} 
    />
  );
}

export default ThreeCanvas;
