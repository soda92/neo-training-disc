import * as THREE from 'three';

/**
 * Builds a procedural holographic wireframe 3D dummy (forward-kinematics skeleton).
 * Returns the root Object3D and a map of joint Group objects for easy animation.
 */
export function buildDummy() {
  const rootGroup = new THREE.Group();
  const joints = {};

  // Color scheme - Matrix Phosphor Green
  const jointMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff66,
    wireframe: true,
  });

  const limbMaterial = new THREE.MeshBasicMaterial({
    color: 0x00aa44,
    wireframe: true,
  });

  // Helper: Create a Joint (Sphere)
  const createJoint = (name, radius = 0.15) => {
    const group = new THREE.Group();
    group.name = name;
    
    const geom = new THREE.SphereGeometry(radius, 8, 8);
    const mesh = new THREE.Mesh(geom, jointMaterial);
    group.add(mesh);
    
    joints[name] = group;
    return group;
  };

  // Helper: Create a Limb (Cylinder aligned downward or outward)
  const createLimb = (length, radius = 0.08, align = 'y') => {
    const geom = new THREE.CylinderGeometry(radius, radius * 0.8, length, 6, 1);
    
    // Rotate and translate geometry so the pivot point is at the start (top) of the cylinder
    if (align === 'y') {
      geom.translate(0, -length / 2, 0);
    } else if (align === 'x') {
      geom.translate(length / 2, 0, 0);
    } else if (align === '-x') {
      geom.translate(-length / 2, 0, 0);
    }
    
    return new THREE.Mesh(geom, limbMaterial);
  };

  // Assemble Hierarchy:
  // Root Pelvis Node
  const pelvis = createJoint('pelvis', 0.25);
  pelvis.position.y = 2.0; // Starting elevation
  rootGroup.add(pelvis);

  // Spine Group
  const spine = createJoint('spine', 0.12);
  spine.position.y = 0.2; // Offset upward from pelvis
  pelvis.add(spine);
  
  const spineLimb = createLimb(0.5, 0.12);
  spine.add(spineLimb);

  // Chest Group (At the top of the spine)
  const chest = createJoint('chest', 0.22);
  chest.position.y = 0.5; // Offset upward from spine joint
  spine.add(chest);

  // Neck Group
  const neck = createJoint('neck', 0.08);
  neck.position.y = 0.25;
  chest.add(neck);

  const neckLimb = createLimb(0.15, 0.06);
  neck.add(neckLimb);

  // Head Group
  const head = createJoint('head', 0.22);
  head.position.y = 0.15;
  neck.add(head);

  // --- ARMS ---
  // Left Shoulder
  const lShoulder = createJoint('leftShoulder', 0.12);
  lShoulder.position.set(0.35, 0.15, 0);
  chest.add(lShoulder);
  
  const lUpperArm = createLimb(0.5, 0.08, '-x'); // flows outward along negative X
  lShoulder.add(lUpperArm);

  // Left Elbow
  const lElbow = createJoint('leftElbow', 0.1);
  lElbow.position.set(-0.5, 0, 0);
  lShoulder.add(lElbow);

  const lForearm = createLimb(0.45, 0.06, '-x');
  lElbow.add(lForearm);

  // Left Wrist (visual endpoint)
  const lWrist = createJoint('leftWrist', 0.08);
  lWrist.position.set(-0.45, 0, 0);
  lElbow.add(lWrist);

  // Right Shoulder
  const rShoulder = createJoint('rightShoulder', 0.12);
  rShoulder.position.set(-0.35, 0.15, 0);
  chest.add(rShoulder);
  
  const rUpperArm = createLimb(0.5, 0.08, 'x'); // flows outward along positive X
  rShoulder.add(rUpperArm);

  // Right Elbow
  const rElbow = createJoint('rightElbow', 0.1);
  rElbow.position.set(0.5, 0, 0);
  rShoulder.add(rElbow);

  const rForearm = createLimb(0.45, 0.06, 'x');
  rElbow.add(rForearm);

  // Right Wrist (visual endpoint)
  const rWrist = createJoint('rightWrist', 0.08);
  rWrist.position.set(0.45, 0, 0);
  rElbow.add(rWrist);

  // --- LEGS ---
  // Left Hip
  const lHip = createJoint('leftHip', 0.15);
  lHip.position.set(0.2, -0.1, 0);
  pelvis.add(lHip);

  const lThigh = createLimb(0.65, 0.1);
  lHip.add(lThigh);

  // Left Knee
  const lKnee = createJoint('leftKnee', 0.12);
  lKnee.position.y = -0.65;
  lHip.add(lKnee);

  const lShin = createLimb(0.6, 0.08);
  lKnee.add(lShin);

  // Left Ankle
  const lAnkle = createJoint('leftAnkle', 0.09);
  lAnkle.position.y = -0.6;
  lKnee.add(lAnkle);

  // Right Hip
  const rHip = createJoint('rightHip', 0.15);
  rHip.position.set(-0.2, -0.1, 0);
  pelvis.add(rHip);

  const rThigh = createLimb(0.65, 0.1);
  rHip.add(rThigh);

  // Right Knee
  const rKnee = createJoint('rightKnee', 0.12);
  rKnee.position.y = -0.65;
  rHip.add(rKnee);

  const rShin = createLimb(0.6, 0.08);
  rKnee.add(rShin);

  // Right Ankle
  const rAnkle = createJoint('rightAnkle', 0.09);
  rAnkle.position.y = -0.6;
  rKnee.add(rAnkle);

  // Set initial pose: arms relaxed downwards
  lShoulder.rotation.z = Math.PI / 6;  // Rotate arm down slightly
  rShoulder.rotation.z = -Math.PI / 6; // Rotate arm down slightly

  return {
    root: rootGroup,
    joints,
  };
}
