import * as THREE from 'three';

// Object pool to avoid garbage collection allocations in the hot path
const _tempRay = new THREE.Ray();
const _tempPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // Z=0 plane by default
const _tempTarget = new THREE.Vector3();
const _tempOrigin = new THREE.Vector3();
const _tempDirection = new THREE.Vector3();
const _tempWorldProj = new THREE.Vector3();
const _tempCamNormal = new THREE.Vector3();

/**
 * Converts screen pixel coordinates into Normalized Device Coordinates (NDC) [-1..1].
 */
export function screenToNDC(
  screenX: number,
  screenY: number,
  screenWidth: number,
  screenHeight: number
): { x: number; y: number } {
  return {
    x: (screenX / screenWidth) * 2 - 1,
    y: -(screenY / screenHeight) * 2 + 1,
  };
}

/**
 * Unprojects NDC coordinates through a Three.js Camera onto a world plane at targetZ.
 * Writes result into outVector or returns a pooled Vector3.
 */
export function unprojectToWorldPlane(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  targetZ = 0,
  outVector?: THREE.Vector3
): THREE.Vector3 {
  const result = outVector || new THREE.Vector3();

  // Create ray from camera
  _tempOrigin.setFromMatrixPosition(camera.matrixWorld);

  _tempDirection.set(ndcX, ndcY, 0.5).unproject(camera).sub(_tempOrigin).normalize();

  _tempRay.set(_tempOrigin, _tempDirection);
  _tempPlane.constant = -targetZ;

  if (_tempRay.intersectPlane(_tempPlane, _tempTarget)) {
    result.copy(_tempTarget);
  } else {
    // Parallel fallback
    result.set(ndcX * 4, ndcY * 4, targetZ);
  }

  return result;
}

/**
 * Unprojects NDC coordinates onto a plane facing the camera through coplanarPoint.
 * Ensures mouse dragging works accurately regardless of OrbitControls camera angle.
 */
export function unprojectToCameraPlane(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  coplanarPoint: THREE.Vector3,
  outVector?: THREE.Vector3
): THREE.Vector3 {
  const result = outVector || new THREE.Vector3();

  _tempOrigin.setFromMatrixPosition(camera.matrixWorld);
  _tempDirection.set(ndcX, ndcY, 0.5).unproject(camera).sub(_tempOrigin).normalize();
  camera.getWorldDirection(_tempCamNormal);

  _tempRay.set(_tempOrigin, _tempDirection);
  _tempPlane.setFromNormalAndCoplanarPoint(_tempCamNormal, coplanarPoint);

  if (_tempRay.intersectPlane(_tempPlane, _tempTarget)) {
    result.copy(_tempTarget);
  } else {
    result.copy(coplanarPoint);
  }

  return result;
}

/**
 * Projects a 3D world position to screen pixel coordinates.
 */
export function worldToScreen(
  worldPos: THREE.Vector3,
  camera: THREE.Camera,
  screenWidth: number,
  screenHeight: number
): { x: number; y: number } {
  _tempWorldProj.copy(worldPos);
  _tempWorldProj.project(camera);

  return {
    x: ((_tempWorldProj.x + 1) * 0.5) * screenWidth,
    y: ((-_tempWorldProj.y + 1) * 0.5) * screenHeight,
  };
}
