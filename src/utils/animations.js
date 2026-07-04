import * as THREE from 'three';

/**
 * Modular animation registry.
 * Each function modifies joint rotations and returns a target camera focus Y.
 */
export const exerciseAnimations = {
  // 1. Tempo Squats (3-0-3)
  squats: (joints, time) => {
    const cycle = Math.sin(time * 0.8);
    const squatDepth = (cycle * 0.5) - 0.5; // -1.0 to 0
    
    joints.pelvis.position.y = 1.9 + squatDepth * 0.75;
    
    // Hips hinge forward
    joints.leftHip.rotation.x = -squatDepth * 1.1;
    joints.rightHip.rotation.x = -squatDepth * 1.1;
    
    // Knees flex backward
    joints.leftKnee.rotation.x = squatDepth * 2.2;
    joints.rightKnee.rotation.x = squatDepth * 2.2;
    
    // Ankles flex forward to keep feet flat
    joints.leftAnkle.rotation.x = -squatDepth * 1.1;
    joints.rightAnkle.rotation.x = -squatDepth * 1.1;
    
    // Spine hinges forward
    joints.spine.rotation.x = -squatDepth * 0.25;
    
    // Arms rise forward for counterbalance
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.x = -squatDepth * 1.4;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.x = -squatDepth * 1.4;

    return 1.9 + squatDepth * 0.6; // camera tracks pelvis drop
  },

  // 2. Alternating Reverse Lunges
  lunges: (joints, time) => {
    const cycle = Math.sin(time * 0.6); // slower lunge cycle
    const isLeft = cycle > 0;
    const depth = Math.abs(cycle);
    
    joints.pelvis.position.y = 1.9 - depth * 0.6;
    
    if (isLeft) {
      // Left leg goes back
      joints.leftHip.rotation.x = depth * 1.1; // back extension
      joints.leftKnee.rotation.x = -depth * 1.6; // bent knee
      joints.leftAnkle.rotation.x = depth * 0.5;
      
      // Right leg forward
      joints.rightHip.rotation.x = -depth * 0.85; // forward flex
      joints.rightKnee.rotation.x = depth * 1.7; // bent knee
      joints.rightAnkle.rotation.x = -depth * 0.85;
    } else {
      // Right leg goes back
      joints.rightHip.rotation.x = depth * 1.1;
      joints.rightKnee.rotation.x = -depth * 1.6;
      joints.rightAnkle.rotation.x = depth * 0.5;
      
      // Left leg forward
      joints.leftHip.rotation.x = -depth * 0.85;
      joints.leftKnee.rotation.x = depth * 1.7;
      joints.leftAnkle.rotation.x = -depth * 0.85;
    }

    // Hands on hips
    joints.leftShoulder.rotation.z = Math.PI / 4.5;
    joints.leftElbow.rotation.y = -Math.PI / 3;
    joints.rightShoulder.rotation.z = -Math.PI / 4.5;
    joints.rightElbow.rotation.y = Math.PI / 3;

    return 1.5;
  },

  // 3. Glute Bridges
  bridges: (joints, time, rootObject) => {
    // Lie flat on ground
    rootObject.rotation.x = -Math.PI / 2;
    rootObject.position.z = -0.5;
    
    // Set knees bent, feet flat on ground
    joints.leftHip.position.y = -0.05;
    joints.leftHip.rotation.x = -0.95; 
    joints.leftKnee.rotation.x = 1.9; 
    joints.leftAnkle.rotation.x = -0.95;

    joints.rightHip.position.y = -0.05;
    joints.rightHip.rotation.x = -0.95; 
    joints.rightKnee.rotation.x = 1.9; 
    joints.rightAnkle.rotation.x = -0.95;

    // Pelvis bridges up and down
    const cycle = Math.sin(time * 0.8) * 0.5 + 0.5; // 0 to 1
    joints.pelvis.position.y = 0.5 + cycle * 0.75;
    
    // Hips extend as pelvis rises
    joints.leftHip.rotation.x = -0.95 + cycle * 0.7;
    joints.rightHip.rotation.x = -0.95 + cycle * 0.7;
    joints.leftKnee.rotation.x = 1.9 - cycle * 0.75;
    joints.rightKnee.rotation.x = 1.9 - cycle * 0.75;

    // Arms flat by the sides
    joints.leftShoulder.rotation.set(0, 0, 0.05);
    joints.rightShoulder.rotation.set(0, 0, -0.05);

    return 0.45; // Camera targets ground level
  },

  // 4. Plank Shoulder Taps (Fully Refined & Smooth Animation)
  plank: (joints, time, rootObject) => {
    // Plank board position (horizontal, raised off the ground to prevent clipping)
    rootObject.rotation.x = -Math.PI / 2.3;
    rootObject.position.y = 0.75;
    
    // Knees locked, ankles flexed
    joints.leftKnee.rotation.x = 0;
    joints.rightKnee.rotation.x = 0;
    joints.leftAnkle.rotation.x = 0.55;
    joints.rightAnkle.rotation.x = 0.55;

    // Spine and hips completely straight (discipline)
    joints.pelvis.position.y = 1.9;
    joints.spine.rotation.x = 0;

    // Loop cycle: 6 seconds duration
    // 0s-1.5s: Right arm taps left shoulder
    // 1.5s-3s: Stable hold
    // 3s-4.5s: Left arm taps right shoulder
    // 4.5s-6s: Stable hold
    const loopDuration = 6.0;
    const progress = (time % loopDuration) / loopDuration;

    if (progress < 0.25) {
      // Quarter 1: Right arm lift and tap
      const t = Math.sin((progress / 0.25) * Math.PI); // 0 -> 1 -> 0 curve
      
      // Right shoulder moves forward, inwards
      joints.rightShoulder.rotation.x = -0.6 * t;
      joints.rightShoulder.rotation.z = -Math.PI / 6 + (Math.PI / 2) * t; 
      joints.rightElbow.rotation.x = 1.6 * t; // bend elbow to reach shoulder
      
      // Left arm supports weight (slight shift)
      joints.leftShoulder.rotation.z = Math.PI / 7;
      rootObject.position.x = 0.08 * t; // shift weight left
    } 
    else if (progress >= 0.5 && progress < 0.75) {
      // Quarter 3: Left arm lift and tap
      const t = Math.sin(((progress - 0.5) / 0.25) * Math.PI);
      
      // Left shoulder moves forward, inwards
      joints.leftShoulder.rotation.x = -0.6 * t;
      joints.leftShoulder.rotation.z = Math.PI / 6 - (Math.PI / 2) * t;
      joints.leftElbow.rotation.x = 1.6 * t; // bend elbow
      
      // Right arm supports weight
      joints.rightShoulder.rotation.z = -Math.PI / 7;
      rootObject.position.x = -0.08 * t; // shift weight right
    } 
    else {
      // Quarters 2 & 4: Stable plank, both hands flat on ground
      joints.leftShoulder.rotation.z = Math.PI / 6;
      joints.rightShoulder.rotation.z = -Math.PI / 6;
    }

    return 0.5; // Focus camera down to plank floor height
  },

  // 5. Static Wall Sit
  'wall-sit': (joints, time) => {
    // Drop pelvis and push back against wall
    joints.pelvis.position.y = 1.35;
    joints.pelvis.position.z = -0.4;
    
    // Hip and knees at sharp 90-degree angles
    joints.leftHip.rotation.x = 1.42; 
    joints.leftKnee.rotation.x = -1.42; 
    joints.leftAnkle.rotation.x = 0;

    joints.rightHip.rotation.x = 1.42;
    joints.rightKnee.rotation.x = -1.42;
    joints.rightAnkle.rotation.x = 0;
    
    // Arms extended forward, shivering slightly under muscular burn
    const shiver = Math.sin(time * 35.0) * 0.015;
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.x = shiver;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.x = shiver;

    return 1.35;
  },

  // 6. Active Horse Stance (Ma Bu - 马步)
  'ma-bu': (joints, time) => {
    // Sink hips down
    joints.pelvis.position.y = 1.25;
    
    // Spread hips outward and squat
    joints.leftHip.rotation.z = Math.PI / 5;
    joints.leftHip.rotation.x = 1.25;
    joints.leftKnee.rotation.x = -1.65;
    joints.leftAnkle.rotation.x = 0.45;
    
    joints.rightHip.rotation.z = -Math.PI / 5;
    joints.rightHip.rotation.x = 1.25;
    joints.rightKnee.rotation.x = -1.65;
    joints.rightAnkle.rotation.x = 0.45;
    
    // Spine perfectly erect
    joints.spine.rotation.x = 0.05;
    
    // Arms extended straight forward, palms flat
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.y = -0.1;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.y = 0.1;

    return 1.25;
  },

  // 7. Downward Dog to Plank Flow
  'down-dog': (joints, time, rootObject) => {
    // Flow transition cycle (0 to 1)
    const cycle = Math.sin(time * 0.45) * 0.5 + 0.5;
    
    rootObject.position.y = 0.75 + cycle * 0.55;
    rootObject.rotation.x = -Math.PI / 2.3 + cycle * 0.52; // V-shape tilt
    
    joints.pelvis.position.y = 1.9 - cycle * 0.25;
    joints.spine.rotation.x = cycle * 0.45;
    
    // Hips flex deep in down dog
    joints.leftHip.rotation.x = cycle * 0.85;
    joints.rightHip.rotation.x = cycle * 0.85;
    
    // Arms push overhead in down dog
    joints.leftShoulder.rotation.z = Math.PI / 6 - cycle * (Math.PI / 2.3);
    joints.rightShoulder.rotation.z = -Math.PI / 6 + cycle * (Math.PI / 2.3);

    return 0.7 + cycle * 0.5; // camera pans up in down-dog and down in plank
  },

  // 8. Crescent Lunge Active Hold
  crescent: (joints, time) => {
    joints.pelvis.position.y = 1.4;
    
    // Left leg forward, bent knee
    joints.leftHip.rotation.x = -0.95;
    joints.leftKnee.rotation.x = 1.65;
    joints.leftAnkle.rotation.x = -0.7;
    
    // Right leg back, straight knee
    joints.rightHip.rotation.x = 1.15;
    joints.rightKnee.rotation.x = -0.4;
    
    // Arms high overhead
    joints.leftShoulder.rotation.z = Math.PI - 0.15;
    joints.rightShoulder.rotation.z = -Math.PI + 0.15;

    // Slight spine extension
    joints.spine.rotation.x = -0.1;

    return 1.4;
  },

  // 9. Deep Squat Hold (Malasana)
  malasana: (joints, time) => {
    // Deepest hip drop
    joints.pelvis.position.y = 0.85;
    
    // Wide hips flexed fully
    joints.leftHip.rotation.z = Math.PI / 4.5;
    joints.leftHip.rotation.x = 1.65;
    joints.leftKnee.rotation.x = -2.25;
    joints.leftAnkle.rotation.x = 0.6;

    joints.rightHip.rotation.z = -Math.PI / 4.5;
    joints.rightHip.rotation.x = 1.65;
    joints.rightKnee.rotation.x = -2.25;
    joints.rightAnkle.rotation.x = 0.6;
    
    // Palms together at chest (elbows pushing knees out)
    joints.leftShoulder.rotation.z = Math.PI / 3;
    joints.leftElbow.rotation.z = Math.PI / 2.1;
    joints.rightShoulder.rotation.z = -Math.PI / 3;
    joints.rightElbow.rotation.z = -Math.PI / 2.1;

    return 0.9;
  },

  // 10. Seated Forward Fold (Paschimottanasana)
  'forward-fold': (joints, time, rootObject) => {
    // Sit flat
    rootObject.rotation.x = -Math.PI / 2;
    rootObject.position.z = -0.6;
    joints.pelvis.position.y = 0.25;
    
    // Legs straight out in front
    joints.leftHip.rotation.x = 0;
    joints.rightHip.rotation.x = 0;
    
    // Fold spine and chest forward over legs
    joints.pelvis.rotation.x = 1.35;
    joints.spine.rotation.x = 0.45;
    
    // Arms reaching forward to touch toes
    joints.leftShoulder.rotation.z = Math.PI / 2;
    joints.leftShoulder.rotation.x = 0.85;
    joints.rightShoulder.rotation.z = -Math.PI / 2;
    joints.rightShoulder.rotation.x = 0.85;

    return 0.45; // Camera targets ground level
  },

  // Water-Fire Balance alchemical reset
  'water-fire': (joints, time, rootObject) => {
    // Floating and slowly spinning
    const hover = Math.sin(time * 0.3) * 0.25;
    rootObject.position.y = 1.85 + hover;
    rootObject.rotation.y = time * 0.08;
    rootObject.rotation.x = Math.sin(time * 0.15) * 0.12;
    
    // Spread limbs in zero gravity flow
    joints.leftShoulder.rotation.z = Math.PI / 2.3;
    joints.rightShoulder.rotation.z = -Math.PI / 2.3;
    joints.leftElbow.rotation.y = -Math.PI / 5;
    joints.rightElbow.rotation.y = Math.PI / 5;
    
    joints.leftHip.rotation.x = 0.15;
    joints.rightHip.rotation.x = 0.15;
    joints.leftKnee.rotation.x = -0.25;
    joints.rightKnee.rotation.x = -0.25;

    return 1.85 + hover;
  },

  // Fasting of the Heart breathing pacer / meditative hover
  'xin-zhai': (joints, time, rootObject, activeExercise) => {
    // Meditative lotus pose hovering
    const hover = Math.sin(time * 0.2) * 0.15;
    rootObject.position.y = 1.25 + hover;
    rootObject.position.z = -0.1;
    
    // Cross legs
    joints.leftHip.rotation.z = Math.PI / 3.8;
    joints.leftHip.rotation.x = 1.35;
    joints.leftKnee.rotation.x = -2.15;
    
    joints.rightHip.rotation.z = -Math.PI / 3.8;
    joints.rightHip.rotation.x = 1.35;
    joints.rightKnee.rotation.x = -2.15;

    // Hands resting on knees
    joints.leftShoulder.rotation.z = Math.PI / 4;
    joints.leftElbow.rotation.z = Math.PI / 4.2;
    joints.rightShoulder.rotation.z = -Math.PI / 4;
    joints.rightElbow.rotation.z = -Math.PI / 4.2;
    
    // Pulsing chest scale matching the breathing state
    let breathVolume = 1.0;
    if (activeExercise === 'inhale') {
      // Rising expansion
      breathVolume = 1.0 + (time % 4.0) * 0.045;
    } else if (activeExercise === 'hold') {
      // Retain max expansion
      breathVolume = 1.18;
    } else if (activeExercise === 'exhale') {
      // Contract slowly
      breathVolume = 1.18 - (time % 8.0) * 0.022;
    }
    joints.chest.scale.set(breathVolume, 1.0, breathVolume);

    return 1.25 + hover;
  }
};
export const getActiveAnimation = (id) => {
  // If it's a breathing pacer phase, route to meditative posture 'xin-zhai'
  if (id === 'inhale' || id === 'hold' || id === 'exhale') {
    return exerciseAnimations['xin-zhai'];
  }
  return exerciseAnimations[id] || null;
};
