import * as THREE from 'three';

/**
 * Builds a procedural holographic solid-volume 3D mannequin (forward-kinematics skeleton).
 * Returns the root Object3D and a map of joint Group objects for easy animation.
 */
export function buildDummy() {
  const rootGroup = new THREE.Group();
  const joints = {};

  // Material 1: Solid volumetric core (semi-transparent dark green)
  const solidMaterial = new THREE.MeshBasicMaterial({
    color: 0x003b15,
    transparent: true,
    opacity: 0.5,
    wireframe: false,
    side: THREE.DoubleSide
  });

  // Material 2: Holographic outer wireframe (bright glowing green)
  const wireMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff66,
    transparent: true,
    opacity: 0.75,
    wireframe: true
  });

  // Helper: Create a volumetric joint (Sphere)
  const createJoint = (name, radius = 0.15) => {
    const group = new THREE.Group();
    group.name = name;
    
    const geom = new THREE.SphereGeometry(radius, 8, 8);
    
    // Add solid core
    const solidMesh = new THREE.Mesh(geom, solidMaterial);
    group.add(solidMesh);
    
    // Add glowing wireframe
    const wireMesh = new THREE.Mesh(geom, wireMaterial);
    group.add(wireMesh);
    
    joints[name] = group;
    return group;
  };

  // Helper: Create a volumetric limb segment (tapered Cylinder)
  const createLimb = (length, radiusTop = 0.1, radiusBottom = 0.08, align = 'y') => {
    const group = new THREE.Group();
    const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 8, 1);
    
    // Position geometry pivot point at the start (top) of the cylinder
    if (align === 'y') {
      geom.translate(0, -length / 2, 0);
    } else if (align === 'x') {
      geom.rotateZ(-Math.PI / 2);
      geom.translate(length / 2, 0, 0);
    } else if (align === '-x') {
      geom.rotateZ(Math.PI / 2);
      geom.translate(-length / 2, 0, 0);
    }
    
    const solidMesh = new THREE.Mesh(geom, solidMaterial);
    const wireMesh = new THREE.Mesh(geom, wireMaterial);
    
    group.add(solidMesh);
    group.add(wireMesh);
    return group;
  };

  // --- ASSEMBLY ---
  
  // Pelvis / Hips (volumetric box block)
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.y = 1.9;
  
  const pelvisGeom = new THREE.BoxGeometry(0.55, 0.22, 0.32);
  const pelvisSolid = new THREE.Mesh(pelvisGeom, solidMaterial);
  const pelvisWire = new THREE.Mesh(pelvisGeom, wireMaterial);
  pelvis.add(pelvisSolid);
  pelvis.add(pelvisWire);
  
  rootGroup.add(pelvis);
  joints['pelvis'] = pelvis;

  // Hip joints anchors (spheres positioned at left and right of pelvis)
  const lHipAnchor = createJoint('leftHip', 0.12);
  lHipAnchor.position.set(0.24, -0.11, 0);
  pelvis.add(lHipAnchor);

  const rHipAnchor = createJoint('rightHip', 0.12);
  rHipAnchor.position.set(-0.24, -0.11, 0);
  pelvis.add(rHipAnchor);

  // Spine (connects pelvis to chest)
  const spine = createJoint('spine', 0.1);
  spine.position.y = 0.11;
  pelvis.add(spine);
  
  const spineLimb = createLimb(0.35, 0.1, 0.12);
  spine.add(spineLimb);

  // Chest / Torso (volumetric block representing upper body cage)
  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.y = 0.35;
  
  const chestGeom = new THREE.BoxGeometry(0.62, 0.55, 0.38);
  const chestSolid = new THREE.Mesh(chestGeom, solidMaterial);
  const chestWire = new THREE.Mesh(chestGeom, wireMaterial);
  chest.add(chestSolid);
  chest.add(chestWire);
  
  spine.add(chest);
  joints['chest'] = chest;

  // Neck (on top of chest)
  const neck = createJoint('neck', 0.08);
  neck.position.y = 0.28;
  chest.add(neck);
  
  const neckLimb = createLimb(0.12, 0.07, 0.08);
  neck.add(neckLimb);

  // Head (ellipsoid representing head and face)
  const head = new THREE.Group();
  head.name = 'head';
  head.position.y = 0.14;
  
  const headGeom = new THREE.SphereGeometry(0.2, 10, 10);
  headGeom.scale(1.0, 1.25, 1.1); // Make it a human-like head shape
  const headSolid = new THREE.Mesh(headGeom, solidMaterial);
  const headWire = new THREE.Mesh(headGeom, wireMaterial);
  head.add(headSolid);
  head.add(headWire);
  
  neck.add(head);
  joints['head'] = head;

  // --- ARMS ---
  
  // Left Shoulder (left side of chest)
  const lShoulder = createJoint('leftShoulder', 0.1);
  lShoulder.position.set(0.36, 0.2, 0);
  chest.add(lShoulder);
  
  const lUpperArm = createLimb(0.42, 0.09, 0.075, '-x');
  lShoulder.add(lUpperArm);

  // Left Elbow
  const lElbow = createJoint('leftElbow', 0.09);
  lElbow.position.set(-0.42, 0, 0);
  lShoulder.add(lElbow);

  const lForearm = createLimb(0.38, 0.075, 0.06, '-x');
  lElbow.add(lForearm);

  // Left Wrist (Hand block)
  const lWrist = createJoint('leftWrist', 0.065);
  lWrist.position.set(-0.38, 0, 0);
  lElbow.add(lWrist);

  // Right Shoulder (right side of chest)
  const rShoulder = createJoint('rightShoulder', 0.1);
  rShoulder.position.set(-0.36, 0.2, 0);
  chest.add(rShoulder);
  
  const rUpperArm = createLimb(0.42, 0.09, 0.075, 'x');
  rShoulder.add(rUpperArm);

  // Right Elbow
  const rElbow = createJoint('rightElbow', 0.09);
  rElbow.position.set(0.42, 0, 0);
  rShoulder.add(rElbow);

  const rForearm = createLimb(0.38, 0.075, 0.06, 'x');
  rElbow.add(rForearm);

  // Right Wrist (Hand block)
  const rWrist = createJoint('rightWrist', 0.065);
  rWrist.position.set(0.38, 0, 0);
  rElbow.add(rWrist);

  // --- LEGS ---
  
  // Left Thigh (attaches to lHipAnchor)
  const lThigh = createLimb(0.6, 0.13, 0.1, 'y');
  lHipAnchor.add(lThigh);

  // Left Knee
  const lKnee = createJoint('leftKnee', 0.11);
  lKnee.position.y = -0.6;
  lHipAnchor.add(lKnee);

  // Left Shin
  const lShin = createLimb(0.55, 0.1, 0.08, 'y');
  lKnee.add(lShin);

  // Left Ankle (Foot)
  const lAnkle = createJoint('leftAnkle', 0.08);
  lAnkle.position.y = -0.55;
  lKnee.add(lAnkle);

  // Right Thigh (attaches to rHipAnchor)
  const rThigh = createLimb(0.6, 0.13, 0.1, 'y');
  rHipAnchor.add(rThigh);

  // Right Knee
  const rKnee = createJoint('rightKnee', 0.11);
  rKnee.position.y = -0.6;
  rHipAnchor.add(rKnee);

  // Right Shin
  const rShin = createLimb(0.55, 0.1, 0.08, 'y');
  rKnee.add(rShin);

  // Right Ankle (Foot)
  const rAnkle = createJoint('rightAnkle', 0.08);
  rAnkle.position.y = -0.55;
  rKnee.add(rAnkle);

  // Set initial pose: arms relaxed downwards
  lShoulder.rotation.z = Math.PI / 6;
  rShoulder.rotation.z = -Math.PI / 6;

  return {
    root: rootGroup,
    joints,
  };
}
