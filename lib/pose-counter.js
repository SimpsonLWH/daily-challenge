export function getKeypoint(pose, name) {
  return pose?.keypoints?.find((point) => point.name === name) || null;
}

function distance(a, b) {
  if (!a || !b) {
    return null;
  }

  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function midpoint(a, b) {
  if (!a || !b) {
    return null;
  }

  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
}

function angleFromHorizontal(a, b) {
  if (!a || !b) {
    return null;
  }

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
}

function angleAtPoint(a, b, c) {
  if (!a || !b || !c) {
    return null;
  }

  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const magAB = Math.sqrt(abx * abx + aby * aby);
  const magCB = Math.sqrt(cbx * cbx + cby * cby);

  if (!magAB || !magCB) {
    return null;
  }

  const cosine = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return (Math.acos(cosine) * 180) / Math.PI;
}

function isReliable(point, minScore = 0.35) {
  return Boolean(point && Number(point.score || 0) >= minScore);
}

function firstReliablePair(candidates, minScore = 0.4) {
  for (const [a, b] of candidates) {
    if (isReliable(a, minScore) && isReliable(b, minScore)) {
      return [a, b];
    }
  }

  return null;
}

function detectViewMode({ shoulderSpan, torsoLength }) {
  if (!shoulderSpan || !torsoLength) {
    return "unknown";
  }

  // In side view, shoulder span appears narrower relative to shoulder-hip length.
  return shoulderSpan < torsoLength * 0.85 ? "side" : "front";
}

export function assessPoseForm(pose) {
  const leftShoulder = getKeypoint(pose, "left_shoulder");
  const rightShoulder = getKeypoint(pose, "right_shoulder");
  const leftElbow = getKeypoint(pose, "left_elbow");
  const rightElbow = getKeypoint(pose, "right_elbow");
  const leftWrist = getKeypoint(pose, "left_wrist");
  const rightWrist = getKeypoint(pose, "right_wrist");
  const leftHip = getKeypoint(pose, "left_hip");
  const rightHip = getKeypoint(pose, "right_hip");
  const leftKnee = getKeypoint(pose, "left_knee");
  const rightKnee = getKeypoint(pose, "right_knee");

  const shoulderPair = firstReliablePair([[leftShoulder, rightShoulder]], 0.3);
  const hipPair = firstReliablePair([[leftHip, rightHip]], 0.3);

  const activeSide =
    isReliable(leftShoulder, 0.35) &&
    isReliable(leftElbow, 0.35) &&
    isReliable(leftWrist, 0.35) &&
    isReliable(leftHip, 0.3)
      ? {
          shoulder: leftShoulder,
          elbow: leftElbow,
          wrist: leftWrist,
          hip: leftHip,
          knee: isReliable(leftKnee, 0.3) ? leftKnee : null,
        }
      : isReliable(rightShoulder, 0.35) &&
          isReliable(rightElbow, 0.35) &&
          isReliable(rightWrist, 0.35) &&
          isReliable(rightHip, 0.3)
        ? {
            shoulder: rightShoulder,
            elbow: rightElbow,
            wrist: rightWrist,
            hip: rightHip,
            knee: isReliable(rightKnee, 0.3) ? rightKnee : null,
          }
        : null;

  const shoulderMid = shoulderPair
    ? midpoint(shoulderPair[0], shoulderPair[1])
    : activeSide
      ? activeSide.shoulder
      : null;
  const hipMid = hipPair
    ? midpoint(hipPair[0], hipPair[1])
    : activeSide
      ? activeSide.hip
      : null;
  const shoulderSpan = shoulderPair
    ? distance(shoulderPair[0], shoulderPair[1])
    : null;
  const hipSpan = hipPair ? distance(hipPair[0], hipPair[1]) : null;
  const torsoLength =
    shoulderMid && hipMid ? distance(shoulderMid, hipMid) : null;
  const torsoAngle =
    shoulderMid && hipMid ? angleFromHorizontal(shoulderMid, hipMid) : null;

  const sideLineLeft =
    isReliable(leftShoulder, 0.3) &&
    isReliable(leftHip, 0.3) &&
    isReliable(leftKnee, 0.3)
      ? angleAtPoint(leftShoulder, leftHip, leftKnee)
      : null;
  const sideLineRight =
    isReliable(rightShoulder, 0.3) &&
    isReliable(rightHip, 0.3) &&
    isReliable(rightKnee, 0.3)
      ? angleAtPoint(rightShoulder, rightHip, rightKnee)
      : null;
  const backLineAngle =
    sideLineLeft != null && sideLineRight != null
      ? (sideLineLeft + sideLineRight) / 2
      : sideLineLeft != null
        ? sideLineLeft
        : sideLineRight;

  const sideTorsoAngle = activeSide
    ? angleFromHorizontal(activeSide.shoulder, activeSide.hip)
    : null;

  const shoulderHipDistance = activeSide
    ? distance(activeSide.shoulder, activeSide.hip)
    : null;
  const elbowHipDistance = activeSide
    ? distance(activeSide.elbow, activeSide.hip)
    : null;

  const viewMode = detectViewMode({ shoulderSpan, torsoLength });
  const reasons = [];

  const hasCoreFraming = Boolean(
    activeSide || (shoulderPair && hipPair && torsoLength && torsoLength > 18),
  );
  if (!hasCoreFraming) {
    reasons.push("frame_body");
  }

  // Hard-fail only obvious cheating/non-pushup posture: upright torso + elbow-only motion.
  const uprightByTorso =
    sideTorsoAngle != null
      ? sideTorsoAngle > 68
      : torsoAngle != null
        ? torsoAngle > 72
        : false;
  const elbowTooCloseToHip =
    shoulderHipDistance != null && elbowHipDistance != null
      ? elbowHipDistance < shoulderHipDistance * 0.55
      : false;
  const hardFail = !hasCoreFraming || (uprightByTorso && elbowTooCloseToHip);

  if (uprightByTorso && elbowTooCloseToHip) {
    reasons.push("torso_upright");
  }

  let quality = "bad";
  if (!hardFail) {
    const hasFlatLine = backLineAngle != null && backLineAngle >= 150;
    const hasOkayLine = backLineAngle != null && backLineAngle >= 138;
    const hasTorsoNotUpright =
      sideTorsoAngle != null
        ? sideTorsoAngle <= 52
        : torsoAngle != null
          ? torsoAngle <= 56
          : false;

    if (hasTorsoNotUpright && hasFlatLine) {
      quality = "good";
    } else if (hasTorsoNotUpright || hasOkayLine || viewMode === "front") {
      quality = "medium";
      if (viewMode === "front") {
        reasons.push("front_view_limited");
      }
      if (!hasTorsoNotUpright) {
        reasons.push("torso_mid");
      }
    } else {
      // Keep this as medium by default for realistic side/front floor captures.
      quality = "medium";
      reasons.push("back_medium");
    }
  }

  return {
    quality,
    viewMode,
    reasons,
    countingAllowed: quality === "good" || quality === "medium",
  };
}

export function getPoseRepSignal(pose) {
  const leftShoulder = getKeypoint(pose, "left_shoulder");
  const leftElbow = getKeypoint(pose, "left_elbow");
  const leftWrist = getKeypoint(pose, "left_wrist");

  const rightShoulder = getKeypoint(pose, "right_shoulder");
  const rightElbow = getKeypoint(pose, "right_elbow");
  const rightWrist = getKeypoint(pose, "right_wrist");

  const leftAngle =
    isReliable(leftShoulder) && isReliable(leftElbow) && isReliable(leftWrist)
      ? angleAtPoint(leftShoulder, leftElbow, leftWrist)
      : null;

  const rightAngle =
    isReliable(rightShoulder) &&
    isReliable(rightElbow) &&
    isReliable(rightWrist)
      ? angleAtPoint(rightShoulder, rightElbow, rightWrist)
      : null;

  if (leftAngle == null && rightAngle == null) {
    return null;
  }

  if (leftAngle != null && rightAngle != null) {
    return (leftAngle + rightAngle) / 2;
  }

  return leftAngle != null ? leftAngle : rightAngle;
}

export function computeNextRepState({
  currentState,
  repCount,
  elbowAngle,
  nowMs,
  downThreshold = 95,
  upThreshold = 155,
  minRepGapMs = 350,
}) {
  if (elbowAngle == null) {
    return {
      state: currentState,
      repCount,
      lastRepAtMs: nowMs,
      changed: false,
    };
  }

  let state = currentState;
  let nextRepCount = repCount;
  let changed = false;

  if (elbowAngle <= downThreshold && currentState !== "down") {
    state = "down";
  }

  if (elbowAngle >= upThreshold && currentState === "down") {
    state = "up";
    nextRepCount += 1;
    changed = true;
  }

  return {
    state,
    repCount: nextRepCount,
    lastRepAtMs: changed ? nowMs : null,
    changed,
  };
}
