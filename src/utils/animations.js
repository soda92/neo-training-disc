import * as THREE from 'three';

/**
 * Modular animation registry with 3D guide indicators and camera presets.
 * Each animation modifies joints, handles guides, and returns target camera parameters.
 */
export const exerciseAnimations = {
  // 1. Tempo Squats (3-0-3)
  squats: (joints, time, rootObject, _, guides) => {
    const cycle = Math.sin(time * 0.8);
    const squatDepth = (cycle * 0.5) - 0.5; // -1.0 to 0
    
    joints.pelvis.position.y = 1.9 + squatDepth * 0.75;
    
    // Leg bending
    joints.leftHip.rotation.x = -squatDepth * 1.1;
    joints.rightHip.rotation.x = -squatDepth * 1.1;
    joints.leftKnee.rotation.x = squatDepth * 2.2;
    joints.rightKnee.rotation.x = squatDepth * 2.2;
    joints.leftAnkle.rotation.x = -squatDepth * 1.1;
    joints.rightAnkle.rotation.x = -squatDepth * 1.1;
    joints.spine.rotation.x = -squatDepth * 0.25;
    
    // Arms rise
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.x = -squatDepth * 1.4;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.x = -squatDepth * 1.4;

    // --- GUIDES: Highlight active thigh loads ---
    const scalePulse = 1.0 + Math.sin(time * 6.0) * 0.12;
    
    // Position rings around thighs (mid-thigh)
    // Left side
    const lPos = new THREE.Vector3(0.24, -0.4, 0); // local mid-thigh
    lPos.applyMatrix4(joints.leftHip.matrixWorld); // project to world space
    guides.ringL.position.copy(lPos);
    guides.ringL.rotation.x = Math.PI / 2 + joints.leftHip.rotation.x;
    guides.ringL.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringL.visible = true;

    // Right side
    const rPos = new THREE.Vector3(-0.24, -0.4, 0);
    rPos.applyMatrix4(joints.rightHip.matrixWorld);
    guides.ringR.position.copy(rPos);
    guides.ringR.rotation.x = Math.PI / 2 + joints.rightHip.rotation.x;
    guides.ringR.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringR.visible = true;

    return {
      focusY: 1.9 + squatDepth * 0.5,
      // Side-diagonal angle to view the squat depth profile clearly
      cameraOffset: new THREE.Vector3(3.4, 0.4, 3.6)
    };
  },

  // 2. Alternating Reverse Lunges
  lunges: (joints, time, rootObject, _, guides) => {
    const cycle = Math.sin(time * 0.6);
    const isLeft = cycle > 0;
    const depth = Math.abs(cycle);
    
    joints.pelvis.position.y = 1.9 - depth * 0.6;
    
    if (isLeft) {
      joints.leftHip.rotation.x = depth * 1.1;
      joints.leftKnee.rotation.x = -depth * 1.6;
      joints.leftAnkle.rotation.x = depth * 0.5;
      
      joints.rightHip.rotation.x = -depth * 0.85;
      joints.rightKnee.rotation.x = depth * 1.7;
      joints.rightAnkle.rotation.x = -depth * 0.85;

      // Highlight active front knee load (Right knee)
      const rPos = new THREE.Vector3(0, -0.6, 0);
      rPos.applyMatrix4(joints.rightHip.matrixWorld);
      guides.ringR.position.copy(rPos);
      guides.ringR.rotation.x = Math.PI / 2 + joints.rightKnee.rotation.x;
      guides.ringR.visible = true;
    } else {
      joints.rightHip.rotation.x = depth * 1.1;
      joints.rightKnee.rotation.x = -depth * 1.6;
      joints.rightAnkle.rotation.x = depth * 0.5;
      
      joints.leftHip.rotation.x = -depth * 0.85;
      joints.leftKnee.rotation.x = depth * 1.7;
      joints.leftAnkle.rotation.x = -depth * 0.85;

      // Highlight active front knee load (Left knee)
      const lPos = new THREE.Vector3(0, -0.6, 0);
      lPos.applyMatrix4(joints.leftHip.matrixWorld);
      guides.ringL.position.copy(lPos);
      guides.ringL.rotation.x = Math.PI / 2 + joints.leftKnee.rotation.x;
      guides.ringL.visible = true;
    }

    joints.leftShoulder.rotation.z = Math.PI / 4.5;
    joints.leftElbow.rotation.y = -Math.PI / 3;
    joints.rightShoulder.rotation.z = -Math.PI / 4.5;
    joints.rightElbow.rotation.y = Math.PI / 3;

    return {
      focusY: 1.5,
      // Diagonal camera side profile
      cameraOffset: new THREE.Vector3(3.2, 0.3, 3.6)
    };
  },

  // 3. Glute Bridges
  bridges: (joints, time, rootObject, _, guides) => {
    rootObject.rotation.x = -Math.PI / 2;
    rootObject.position.z = -0.5;
    
    joints.leftHip.position.y = -0.05;
    joints.leftHip.rotation.x = -0.95; 
    joints.leftKnee.rotation.x = 1.9; 
    joints.leftAnkle.rotation.x = -0.95;

    joints.rightHip.position.y = -0.05;
    joints.rightHip.rotation.x = -0.95; 
    joints.rightKnee.rotation.x = 1.9; 
    joints.rightAnkle.rotation.x = -0.95;

    const cycle = Math.sin(time * 0.8) * 0.5 + 0.5; // 0 to 1
    joints.pelvis.position.y = 0.5 + cycle * 0.75;
    
    joints.leftHip.rotation.x = -0.95 + cycle * 0.7;
    joints.rightHip.rotation.x = -0.95 + cycle * 0.7;
    joints.leftKnee.rotation.x = 1.9 - cycle * 0.75;
    joints.rightKnee.rotation.x = 1.9 - cycle * 0.75;

    joints.leftShoulder.rotation.set(0, 0, 0.05);
    joints.rightShoulder.rotation.set(0, 0, -0.05);

    // --- GUIDES: Highlight Knee Stabilizers ---
    const scalePulse = 1.0 + Math.sin(time * 8.0) * 0.15;
    
    const kneeLPos = new THREE.Vector3();
    joints.leftKnee.getWorldPosition(kneeLPos);
    guides.ringL.position.copy(kneeLPos);
    guides.ringL.rotation.set(0, 0, 0); // face camera
    guides.ringL.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringL.visible = true;

    const kneeRPos = new THREE.Vector3();
    joints.rightKnee.getWorldPosition(kneeRPos);
    guides.ringR.position.copy(kneeRPos);
    guides.ringR.rotation.set(0, 0, 0);
    guides.ringR.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringR.visible = true;

    return {
      focusY: 0.45,
      // Lower profile angle looking from the side to capture hip extension
      cameraOffset: new THREE.Vector3(3.2, 0.8, 2.0)
    };
  },

  // 4. Plank Shoulder Taps
  plank: (joints, time, rootObject, _, guides) => {
    // Plank board position (horizontal, raised off the ground)
    rootObject.rotation.x = -Math.PI / 2.3;
    rootObject.position.y = 0.75;
    
    // Knees locked, ankles flexed
    joints.leftKnee.rotation.x = 0;
    joints.rightKnee.rotation.x = 0;
    joints.leftAnkle.rotation.x = 0.55;
    joints.rightAnkle.rotation.x = 0.55;
    joints.pelvis.position.y = 1.9;

    const loopDuration = 6.0;
    const progress = (time % loopDuration) / loopDuration;
    let tapIntensity = 0.0;

    if (progress < 0.25) {
      // --- Phase 1: Right hand taps left shoulder ---
      const t = Math.sin((progress / 0.25) * Math.PI); // 0 -> 1 -> 0 curve
      tapIntensity = t;

      // 1. Tapping Arm (Right) - smooth, organic bend
      joints.rightShoulder.rotation.x = -0.38 * Math.sin(t * Math.PI / 2); // lift shoulder forward
      joints.rightShoulder.rotation.z = -Math.PI / 6 + (Math.PI / 2.15) * Math.pow(t, 1.4); // reach chest inward
      joints.rightElbow.rotation.x = 1.9 * Math.sin(t * Math.PI / 2); // flex elbow
      joints.rightWrist.rotation.x = 0.4 * t;

      // 2. Supporting Arm (Left) - locked vertical column pressing into ground
      joints.leftShoulder.rotation.x = 0;
      joints.leftShoulder.rotation.z = Math.PI / 2.05; // lock straight down
      joints.leftElbow.rotation.set(0, 0, 0); // locked elbow

      // 3. Torso Weight Shift & Neck gaze
      joints.spine.rotation.z = -0.08 * t; // tilt chest to support side
      joints.neck.rotation.y = 0.15 * t; // turn neck slightly to look at tap zone
      joints.neck.rotation.x = 0.08 * t;
      rootObject.position.x = 0.08 * t; // shift root left

      // 4. Highlight stabilization force on the left hand
      const supportPos = new THREE.Vector3();
      joints.leftWrist.getWorldPosition(supportPos);
      guides.ringL.position.copy(supportPos);
      guides.ringL.rotation.x = Math.PI / 2;
      const s = 1.1 + Math.sin(time * 8.0) * 0.08;
      guides.ringL.scale.set(s, s, 1.0);
      guides.ringL.visible = true;
    } 
    else if (progress >= 0.5 && progress < 0.75) {
      // --- Phase 3: Left hand taps right shoulder ---
      const t = Math.sin(((progress - 0.5) / 0.25) * Math.PI);
      tapIntensity = t;

      // 1. Tapping Arm (Left)
      joints.leftShoulder.rotation.x = -0.38 * Math.sin(t * Math.PI / 2);
      joints.leftShoulder.rotation.z = Math.PI / 6 - (Math.PI / 2.15) * Math.pow(t, 1.4);
      joints.leftElbow.rotation.x = 1.9 * Math.sin(t * Math.PI / 2);
      joints.leftWrist.rotation.x = 0.4 * t;

      // 2. Supporting Arm (Right) - locked vertical column pressing ground
      joints.rightShoulder.rotation.x = 0;
      joints.rightShoulder.rotation.z = -Math.PI / 2.05; // lock straight down
      joints.rightElbow.rotation.set(0, 0, 0); // locked elbow

      // 3. Torso Weight Shift & Gaze
      joints.spine.rotation.z = 0.08 * t;
      joints.neck.rotation.y = -0.15 * t;
      joints.neck.rotation.x = 0.08 * t;
      rootObject.position.x = -0.08 * t; // shift root right

      // 4. Highlight stabilization force on the right hand
      const supportPos = new THREE.Vector3();
      joints.rightWrist.getWorldPosition(supportPos);
      guides.ringR.position.copy(supportPos);
      guides.ringR.rotation.x = Math.PI / 2;
      const s = 1.1 + Math.sin(time * 8.0) * 0.08;
      guides.ringR.scale.set(s, s, 1.0);
      guides.ringR.visible = true;
    } 
    else {
      // --- Phase 2 & 4: Standard double-arm plank hold ---
      joints.leftShoulder.rotation.z = Math.PI / 2.25; // solid locked angles
      joints.rightShoulder.rotation.z = -Math.PI / 2.25;
      joints.leftElbow.rotation.set(0, 0, 0);
      joints.rightElbow.rotation.set(0, 0, 0);
      joints.spine.rotation.z = 0;
      joints.neck.rotation.set(0, 0, 0);
    }

    // --- CORE GUIDE: Highlight Core Stability Cylinder ---
    const corePos = new THREE.Vector3(0, 0.15, 0);
    corePos.applyMatrix4(joints.chest.matrixWorld); // Torso position
    guides.box.position.copy(corePos);
    guides.box.rotation.copy(rootObject.rotation);
    // Cylinder is rotated 90 deg relative to torso for alignment along the spine
    guides.box.rotation.z += Math.PI / 2; 
    
    const boxScale = 1.0 + tapIntensity * 0.08 + Math.sin(time * 4.0) * 0.02;
    guides.box.scale.set(boxScale, boxScale, boxScale);
    guides.box.visible = true;

    return {
      focusY: 0.5,
      cameraOffset: new THREE.Vector3(3.2, 0.6, 2.5)
    };
  },

  // 5. Static Wall Sit
  'wall-sit': (joints, time, rootObject, _, guides) => {
    joints.pelvis.position.y = 1.35;
    joints.pelvis.position.z = -0.64; // Chest back is at z = pelvis.z - 0.19 (half-chest depth) = -0.83, making it touch the wall flush
    
    joints.leftHip.rotation.x = 1.42; 
    joints.leftKnee.rotation.x = -1.42; 
    joints.leftAnkle.rotation.x = 0;
    joints.rightHip.rotation.x = 1.42;
    joints.rightKnee.rotation.x = -1.42;
    joints.rightAnkle.rotation.x = 0;
    
    const shiver = Math.sin(time * 35.0) * 0.015;
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.x = shiver;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.x = shiver;

    // --- GUIDES: Highlight Quadriceps static tension ---
    const scalePulse = 1.0 + Math.sin(time * 12.0) * 0.1; // faster pulse representing fatigue
    
    const lPos = new THREE.Vector3(0.24, -0.3, 0);
    lPos.applyMatrix4(joints.leftHip.matrixWorld);
    guides.ringL.position.copy(lPos);
    guides.ringL.rotation.set(0, 0, 0); // face camera
    guides.ringL.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringL.visible = true;

    const rPos = new THREE.Vector3(-0.24, -0.3, 0);
    rPos.applyMatrix4(joints.rightHip.matrixWorld);
    guides.ringR.position.copy(rPos);
    guides.ringR.rotation.set(0, 0, 0);
    guides.ringR.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringR.visible = true;

    // Show holographic virtual wall guide
    if (guides.wall) {
      guides.wall.visible = true;
    }

    return {
      focusY: 1.35,
      // Perfect profile angle to evaluate hip/knee alignment
      cameraOffset: new THREE.Vector3(3.2, 0.2, 1.8)
    };
  },

  // 6. Active Horse Stance (Ma Bu - 马步)
  'ma-bu': (joints, time, rootObject, _, guides) => {
    joints.pelvis.position.y = 1.25;
    
    joints.leftHip.rotation.z = Math.PI / 5;
    joints.leftHip.rotation.x = 1.25;
    joints.leftKnee.rotation.x = -1.65;
    joints.leftAnkle.rotation.x = 0.45;
    
    joints.rightHip.rotation.z = -Math.PI / 5;
    joints.rightHip.rotation.x = 1.25;
    joints.rightKnee.rotation.x = -1.65;
    joints.rightAnkle.rotation.x = 0.45;
    
    joints.spine.rotation.x = 0.05;
    
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.y = -0.1;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.y = 0.1;

    // --- GUIDES: Highlight Thigh load and structural balance ---
    const scalePulse = 1.0 + Math.sin(time * 4.0) * 0.08;
    const pelvisPos = new THREE.Vector3();
    joints.pelvis.getWorldPosition(pelvisPos);
    
    guides.ringL.position.copy(pelvisPos).add(new THREE.Vector3(0, -0.4, 0));
    guides.ringL.rotation.x = Math.PI / 2; // flat horizontal plane
    guides.ringL.scale.set(scalePulse * 1.5, scalePulse * 1.5, 1.0); // wider ring representing squat floor
    guides.ringL.visible = true;

    return {
      focusY: 1.25,
      // Frontal camera to emphasize the wide structural stance
      cameraOffset: new THREE.Vector3(0.0, 0.4, 4.0)
    };
  },

  // 7. Downward Dog to Plank Flow
  'down-dog': (joints, time, rootObject, _, guides) => {
    const cycle = Math.sin(time * 0.45) * 0.5 + 0.5; // 0 to 1
    
    rootObject.position.y = 0.75 + cycle * 0.55;
    rootObject.rotation.x = -Math.PI / 2.3 + cycle * 0.52;
    
    joints.pelvis.position.y = 1.9 - cycle * 0.25;
    joints.spine.rotation.x = cycle * 0.45;
    
    joints.leftHip.rotation.x = cycle * 0.85;
    joints.rightHip.rotation.x = cycle * 0.85;
    
    joints.leftShoulder.rotation.z = Math.PI / 6 - cycle * (Math.PI / 2.3);
    joints.rightShoulder.rotation.z = -Math.PI / 6 + cycle * (Math.PI / 2.3);

    // --- GUIDES: Highlight stretching spine vector ---
    // Render a bounding box around chest and spine to indicate core stretch length
    const corePos = new THREE.Vector3(0, 0, 0);
    joints.spine.getWorldPosition(corePos);
    guides.box.position.copy(corePos);
    guides.box.rotation.copy(rootObject.rotation);
    guides.box.scale.set(1.0, 1.0 + cycle * 0.4, 1.0); // box stretches along with down-dog pose!
    guides.box.visible = true;

    return {
      focusY: 0.7 + cycle * 0.5,
      // Fully side-on camera to display the peak V-shape
      cameraOffset: new THREE.Vector3(3.8, 0.5, 0.5)
    };
  },

  // 8. Crescent Lunge Active Hold
  crescent: (joints, time, rootObject, _, guides) => {
    joints.pelvis.position.y = 1.4;
    
    joints.leftHip.rotation.x = -0.95;
    joints.leftKnee.rotation.x = 1.65;
    joints.leftAnkle.rotation.x = -0.7;
    
    joints.rightHip.rotation.x = 1.15;
    joints.rightKnee.rotation.x = -0.4;
    
    joints.leftShoulder.rotation.z = Math.PI - 0.15;
    joints.rightShoulder.rotation.z = -Math.PI + 0.15;
    joints.spine.rotation.x = -0.1;

    // --- GUIDES: Highlight front knee bend and back hip stretch ---
    const scalePulse = 1.0 + Math.sin(time * 5.0) * 0.1;
    
    // Ring around front knee
    const lPos = new THREE.Vector3(0, -0.6, 0);
    lPos.applyMatrix4(joints.leftHip.matrixWorld);
    guides.ringL.position.copy(lPos);
    guides.ringL.rotation.set(0, 0, 0);
    guides.ringL.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringL.visible = true;

    return {
      focusY: 1.4,
      cameraOffset: new THREE.Vector3(3.2, 0.3, 2.5)
    };
  },

  // 9. Deep Squat Hold (Malasana)
  malasana: (joints, time, rootObject, _, guides) => {
    joints.pelvis.position.y = 0.85;
    
    joints.leftHip.rotation.z = Math.PI / 4.5;
    joints.leftHip.rotation.x = 1.65;
    joints.leftKnee.rotation.x = -2.25;
    joints.leftAnkle.rotation.x = 0.6;

    joints.rightHip.rotation.z = -Math.PI / 4.5;
    joints.rightHip.rotation.x = 1.65;
    joints.rightKnee.rotation.x = -2.25;
    joints.rightAnkle.rotation.x = 0.6;
    
    joints.leftShoulder.rotation.z = Math.PI / 3;
    joints.leftElbow.rotation.z = Math.PI / 2.1;
    joints.rightShoulder.rotation.z = -Math.PI / 3;
    joints.rightElbow.rotation.z = -Math.PI / 2.1;

    // --- GUIDES: Highlight deep ankle release and hip flexors ---
    const scalePulse = 1.0 + Math.sin(time * 3.0) * 0.08;
    const lPos = new THREE.Vector3(0, -0.55, 0);
    lPos.applyMatrix4(joints.leftKnee.matrixWorld); // Left foot ankle
    guides.ringL.position.copy(lPos);
    guides.ringL.rotation.x = Math.PI / 2;
    guides.ringL.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringL.visible = true;

    const rPos = new THREE.Vector3(0, -0.55, 0);
    rPos.applyMatrix4(joints.rightKnee.matrixWorld);
    guides.ringR.position.copy(rPos);
    guides.ringR.rotation.x = Math.PI / 2;
    guides.ringR.scale.set(scalePulse, scalePulse, 1.0);
    guides.ringR.visible = true;

    return {
      focusY: 0.9,
      // Frontal low angle camera looking upwards at torso stability
      cameraOffset: new THREE.Vector3(0.0, 0.1, 3.2)
    };
  },

  // 10. Seated Forward Fold
  'forward-fold': (joints, time, rootObject, _, guides) => {
    rootObject.rotation.x = -Math.PI / 2;
    rootObject.position.z = -0.6;
    joints.pelvis.position.y = 0.25;
    
    joints.leftHip.rotation.x = 0;
    joints.rightHip.rotation.x = 0;
    joints.pelvis.rotation.x = 1.35;
    joints.spine.rotation.x = 0.45;
    
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.x = 0.85;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.x = 0.85;

    // --- GUIDES: Highlight lower back stretch curve ---
    const spinePos = new THREE.Vector3();
    joints.spine.getWorldPosition(spinePos);
    guides.box.position.copy(spinePos);
    guides.box.rotation.copy(rootObject.rotation);
    guides.box.scale.set(0.9, 0.9, 0.9 + Math.sin(time * 3.0) * 0.05);
    guides.box.visible = true;

    return {
      focusY: 0.45,
      cameraOffset: new THREE.Vector3(3.2, 0.6, 1.8)
    };
  },

  // Water-Fire Balance
  'water-fire': (joints, time, rootObject, _, guides) => {
    const hover = Math.sin(time * 0.3) * 0.05; // subtle grounding hover
    rootObject.position.y = hover; // keep feet grounded on floor
    rootObject.rotation.y = time * 0.08;
    rootObject.rotation.x = Math.sin(time * 0.15) * 0.04; // subtle sway
    
    joints.pelvis.position.y = 1.85; // stand straight on floor
    joints.leftShoulder.rotation.z = Math.PI / 2.3;
    joints.rightShoulder.rotation.z = -Math.PI / 2.3;
    joints.leftElbow.rotation.y = -Math.PI / 5;
    joints.rightElbow.rotation.y = Math.PI / 5;
    joints.leftHip.rotation.x = 0.15;
    joints.rightHip.rotation.x = 0.15;
    joints.leftKnee.rotation.x = -0.25;
    joints.rightKnee.rotation.x = -0.25;

    return {
      focusY: 1.6 + hover,
      cameraOffset: new THREE.Vector3(0, 0.2, 4.2)
    };
  },

  // Fasting of the Heart (Breathing waves)
  'xin-zhai': (joints, time, rootObject, activeExercise, guides) => {
    const hover = Math.sin(time * 0.2) * 0.06; // gentle seated floating hover
    rootObject.position.y = hover; 
    rootObject.position.z = -0.1;
    
    joints.pelvis.position.y = 0.45; // sit flat on floor cross-legged
    joints.leftHip.rotation.z = Math.PI / 3.8;
    joints.leftHip.rotation.x = 1.35;
    joints.leftKnee.rotation.x = -2.15;
    
    joints.rightHip.rotation.z = -Math.PI / 3.8;
    joints.rightHip.rotation.x = 1.35;
    joints.rightKnee.rotation.x = -2.15;

    joints.leftShoulder.rotation.z = Math.PI / 4;
    joints.leftElbow.rotation.z = Math.PI / 4.2;
    joints.rightShoulder.rotation.z = -Math.PI / 4;
    joints.rightElbow.rotation.z = -Math.PI / 4.2;
    
    let breathVolume = 1.0;
    if (activeExercise === 'inhale') {
      breathVolume = 1.0 + (time % 4.0) * 0.045;
    } else if (activeExercise === 'hold') {
      breathVolume = 1.18;
    } else if (activeExercise === 'exhale') {
      breathVolume = 1.18 - (time % 8.0) * 0.022;
    }
    joints.chest.scale.set(breathVolume, 1.0, breathVolume);

    // --- GUIDES: Concentric expanding energy waves from chest ---
    if (guides.waves && guides.waves.length > 0) {
      const chestPos = new THREE.Vector3();
      joints.chest.getWorldPosition(chestPos);

      // Waves ripple out
      const breathTime = time * 0.8;
      guides.waves.forEach((wave, idx) => {
        // Stagger wave offsets
        const waveProgress = fract((breathTime + idx * 0.33) * 0.4); // 0 to 1 cycle
        const radius = 0.2 + waveProgress * 2.2;
        
        // Recreate ring geometry or scale current mesh
        wave.position.copy(chestPos);
        wave.rotation.set(0, 0, 0); // face camera directly
        wave.scale.set(radius, radius, 1.0);
        
        // Fade out as it expands
        wave.material.opacity = (1.0 - waveProgress) * 0.55;
        wave.visible = true;
      });
    }

    return {
      focusY: 0.55 + hover,
      // Frontal close up for breathing focus
      cameraOffset: new THREE.Vector3(0.0, 0.1, 2.8)
    };
  }
};

const fract = (val) => val - Math.floor(val);

export const getActiveAnimation = (id) => {
  if (id === 'inhale' || id === 'hold' || id === 'exhale') {
    return exerciseAnimations['xin-zhai'];
  }
  return exerciseAnimations[id] || null;
};
