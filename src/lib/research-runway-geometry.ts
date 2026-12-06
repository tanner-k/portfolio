const radians = Math.PI / 180;
const pitch = 60 * radians;

/** Distance runs away from the viewer; the circular bend ends in an upright wall. */
export function runwayPoint(distance: number, radius: number) {
  if (distance <= 0) {
    return { y: -distance * Math.cos(pitch) || 0, z: -distance * Math.sin(pitch) || 0, angle: 60 };
  }
  const arc = Math.min(distance, radius * pitch);
  const angle = pitch - arc / radius;
  return {
    y: -radius * (Math.sin(pitch) - Math.sin(angle)) - (distance - arc),
    z: -radius * (Math.cos(angle) - Math.cos(pitch)),
    angle: angle / radians,
  };
}

export function runwayPanelPositions(heights: number[]) {
  let position = 0;
  return heights.map((height, index) => {
    if (index) position += (heights[index - 1] + height) * 0.8 + 220;
    return position;
  });
}

export function runwayPanelPose(distance: number, radius: number, lift: number, height = 0) {
  // Clamp before projection: a Home/End jump must never put a plane through the camera.
  const near = -radius * 0.3;
  const far = radius * 1.2;
  const point = runwayPoint(Math.max(near, Math.min(far, distance)), radius);
  const angle = point.angle * radians;
  const panelAngle = point.angle * 0.12;
  // Upright panels need enough normal lift for their lower edge to clear the tilted sheet.
  const curveClearance = height * height / (8 * radius);
  const elevation = Math.max(lift, height / 2 * Math.sin(angle - panelAngle * radians) + curveClearance + 40);
  return {
    y: point.y - Math.sin(angle) * elevation,
    z: point.z + Math.cos(angle) * elevation,
    angle: panelAngle,
    visible: distance >= near && distance <= far,
  };
}
