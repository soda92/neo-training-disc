import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildDummy } from '../utils/dummyBuilder.js';
import { getActiveAnimation } from '../utils/animations.js';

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

    // Enable native auto-rotation for orbital camera sweeps
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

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

    // --- ADD 3D BIOMECHANICAL GUIDES ---
    const guidesGroup = new THREE.Group();
    scene.add(guidesGroup);

    // Torus rings for highlighting active joint flexion (hips/knees) - colored electric cyan
    const ringGeo = new THREE.TorusGeometry(0.25, 0.012, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, transparent: true, opacity: 0.85 });
    const ringL = new THREE.Mesh(ringGeo, ringMat);
    const ringR = new THREE.Mesh(ringGeo, ringMat);
    ringL.rotation.x = Math.PI / 2;
    ringR.rotation.x = Math.PI / 2;
    guidesGroup.add(ringL);
    guidesGroup.add(ringR);

    // Bounding wireframe cylinder (open) representing the abdominal/spine core cylinder
    const boxGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.68, 12, 1, true);
    const boxMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, wireframe: true, transparent: true, opacity: 0.7 });
    const guideBox = new THREE.Mesh(boxGeo, boxMat);
    guidesGroup.add(guideBox);

    // Concentric expanding ring waves to visualize deep respirator breathing flow
    const waves = [];
    for (let i = 0; i < 3; i++) {
      const waveGeo = new THREE.RingGeometry(0.99, 1.0, 32);
      const waveMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, side: THREE.DoubleSide, transparent: true, opacity: 0 });
      const wave = new THREE.Mesh(waveGeo, waveMat);
      guidesGroup.add(wave);
      waves.push(wave);
    }

    // Vertical holographic grid wall for wall-sit.exe
    const wallGeo = new THREE.PlaneGeometry(1.6, 2.6, 6, 10);
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa, wireframe: true, transparent: true, opacity: 0.35 });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(0, 1.3, -0.4); // pushed back to z=-0.85 to prevent Z-fighting with the chest mesh back at z=-0.83
    guidesGroup.add(wall);

    const guides = {
      ringL,
      ringR,
      box: guideBox,
      waves,
      wall
    };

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

      // Control OrbitControls autoRotate dynamically
      // Disable rotation during deep breathing exercises to keep pacer focused front-on
      const isBreathing = activeExercise === 'xin-zhai' || activeExercise === 'inhale' || activeExercise === 'hold' || activeExercise === 'exhale';
      if (isBreathing) {
        controls.autoRotate = false;
      } else {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.6 * settings.rotationSpeed;
      }

      // Hide all biomechanical guides by default each frame; active animation will selectively reveal them
      ringL.visible = false;
      ringR.visible = false;
      guideBox.visible = false;
      wall.visible = false;
      waves.forEach(w => { w.visible = false; });

      // --- PROCEDURAL ANIMATIONS FOR EXERCISES ---
      let targetFocusY = 1.8;
      let targetCamOffset = new THREE.Vector3(0, 2.2, 5.0);

      if (jointsRef.current && dummyRef.current) {
        const j = jointsRef.current;
        const d = dummyRef.current;
        const time = elapsedTime * 2.5 * settings.rotationSpeed;

        // Reset positions/rotations/scales to default base state first
        d.position.set(0, 0, 0);
        d.rotation.set(0, 0, 0);
        j.chest.scale.set(1.0, 1.0, 1.0);
        
        j.pelvis.position.set(0, 1.9, 0);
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

        // Run modular animation runner
        const anim = getActiveAnimation(activeExercise);
        if (anim) {
          const result = anim(j, time, d, activeExercise, guides);
          targetFocusY = result.focusY;
          targetCamOffset = result.cameraOffset;
        } else {
          // Default idle breathing pacer
          const breath = Math.sin(elapsedTime * 1.5);
          j.chest.scale.set(1.0 + breath * 0.025, 1.0, 1.0 + breath * 0.025);
          j.pelvis.position.y = 1.9 + breath * 0.02;
          j.leftShoulder.rotation.z = Math.PI / 6 + breath * 0.025;
          j.rightShoulder.rotation.z = -Math.PI / 6 - breath * 0.025;
          targetFocusY = 1.8;
        }
      }

      // Smooth camera height tracking (lerp target focus height)
      controls.target.y += (targetFocusY - controls.target.y) * 0.05;

      // Smooth camera offset tracking (only if user is not actively manipulating camera)
      if (controls.state === -1) {
        const targetCamPos = new THREE.Vector3().copy(controls.target).add(targetCamOffset);
        camera.position.lerp(targetCamPos, 0.035);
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
