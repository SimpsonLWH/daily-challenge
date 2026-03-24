"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  assessPoseForm,
  computeNextRepState,
  getPoseRepSignal,
} from "@/lib/pose-counter";

const QUALITY_STYLE = {
  good: {
    label: "Good",
    className: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  medium: {
    label: "Medium",
    className: "border-amber-300 bg-amber-50 text-amber-800",
  },
  bad: {
    label: "Bad",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
};

const REASON_TEXT = {
  frame_body: "Move your full upper body into frame.",
  torso_unknown: "Hold position until torso is visible.",
  torso_mid: "Lower your torso a bit more.",
  torso_upright: "Too upright. Keep your body flatter.",
  back_unknown: "Show shoulders, hips, and knees clearly.",
  back_medium: "Keep your back straighter.",
  back_not_flat: "Back is not flat enough.",
  front_low_confidence: "Front angle is harder. Try side view if possible.",
  hips_unclear: "Keep hips in frame.",
  front_view_limited: "Front view supported with lower confidence.",
};

function drawCircle(ctx, point) {
  ctx.beginPath();
  ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawLine(ctx, a, b) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawPoseOverlay(canvas, pose) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!pose?.keypoints) {
    return;
  }

  const points = new Map(pose.keypoints.map((point) => [point.name, point]));
  const minScore = 0.35;
  const links = [
    ["left_shoulder", "left_elbow"],
    ["left_elbow", "left_wrist"],
    ["right_shoulder", "right_elbow"],
    ["right_elbow", "right_wrist"],
    ["left_shoulder", "right_shoulder"],
    ["left_hip", "right_hip"],
    ["left_shoulder", "left_hip"],
    ["right_shoulder", "right_hip"],
  ];

  ctx.strokeStyle = "rgba(44, 182, 125, 0.9)";
  ctx.lineWidth = 2;
  ctx.fillStyle = "rgba(255, 111, 60, 0.95)";

  for (const [aName, bName] of links) {
    const a = points.get(aName);
    const b = points.get(bName);
    if (!a || !b || (a.score || 0) < minScore || (b.score || 0) < minScore) {
      continue;
    }
    drawLine(ctx, a, b);
  }

  for (const point of points.values()) {
    if ((point.score || 0) < minScore) {
      continue;
    }
    drawCircle(ctx, point);
  }
}

function createPoseEvidenceUrl({ reps, target }) {
  const payload = encodeURIComponent(
    JSON.stringify({
      source: "movenet",
      reps,
      target,
      capturedAt: new Date().toISOString(),
    }),
  );
  return `data:application/json,${payload}`;
}

function isIgnorableMediaInterruption(error) {
  const message = String(error?.message || "").toLowerCase();
  return (
    message.includes("play() request was interrupted") ||
    message.includes("media was removed from the document") ||
    message.includes("operation was aborted")
  );
}

export function PoseCounter({ target, disabled, onSubmit, onFallback }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const detectorRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastFrameMsRef = useRef(0);
  const repStateRef = useRef("up");
  const lastRepAtRef = useRef(0);
  const repsRef = useRef(0);

  const [status, setStatus] = useState("Preparing camera...");
  const [reps, setReps] = useState(0);
  const [tracking, setTracking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [form, setForm] = useState({
    quality: "bad",
    viewMode: "unknown",
    reasons: ["frame_body"],
    countingAllowed: false,
  });
  const [error, setError] = useState("");

  async function handleSubmit() {
    const didSave = await onSubmit({
      count: reps,
      evidenceType: "pose_counter",
      evidenceUrl: createPoseEvidenceUrl({ reps, target }),
    });

    if (!didSave) {
      return;
    }

    repsRef.current = 0;
    repStateRef.current = "up";
    lastRepAtRef.current = 0;
    setReps(0);
  }

  function stopCameraStream() {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  async function startCameraStream() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 960 },
        height: { ideal: 540 },
        facingMode: "user",
      },
    });

    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
  }

  const repsLeft = useMemo(
    () => Math.max(0, Number(target || 0) - reps),
    [reps, target],
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        if (!window.isSecureContext) {
          throw new Error(
            "Camera tracking requires a secure context (HTTPS). ",
          );
        }
        if (!navigator?.mediaDevices?.getUserMedia) {
          throw new Error("This browser does not support camera capture.");
        }

        setStatus("Loading model...");
        const tf = await import("@tensorflow/tfjs");
        await import("@tensorflow/tfjs-backend-webgl");
        const movenetDetector =
          await import("@tensorflow-models/pose-detection/dist/movenet/detector");
        const movenetConstants =
          await import("@tensorflow-models/pose-detection/dist/movenet/constants");

        await tf.setBackend("webgl");
        await tf.ready();

        if (!mounted) {
          return;
        }

        const detector = await movenetDetector.load({
          modelType: movenetConstants.SINGLEPOSE_LIGHTNING,
          enableSmoothing: true,
        });
        detectorRef.current = detector;

        setStatus("Starting camera...");
        await startCameraStream();

        if (!mounted) {
          stopCameraStream();
          return;
        }

        setTracking(true);
        setStatus("Tracking");
      } catch (err) {
        if (isIgnorableMediaInterruption(err)) {
          return;
        }
        const message = err?.message || "Camera tracking unavailable.";
        setError(message);
        setStatus("Unavailable");
        onFallback?.(message);
      }
    }

    init();

    return () => {
      mounted = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      stopCameraStream();
      if (detectorRef.current?.dispose) {
        detectorRef.current.dispose();
      }
    };
  }, [onFallback]);

  useEffect(() => {
    if (!tracking) {
      return;
    }
    let mounted = true;

    async function syncPauseState() {
      if (paused) {
        stopCameraStream();
        setStatus("Paused");
        return;
      }

      if (streamRef.current) {
        setStatus("Tracking");
        return;
      }

      try {
        setStatus("Resuming camera...");
        await startCameraStream();
        if (mounted) {
          setStatus("Tracking");
        }
      } catch (err) {
        if (isIgnorableMediaInterruption(err)) {
          return;
        }
        if (mounted) {
          setStatus("Unavailable");
          const message = "Could not resume camera.";
          setError(message);
          onFallback?.(message);
        }
      }
    }

    syncPauseState();

    return () => {
      mounted = false;
    };
  }, [onFallback, paused, tracking]);

  useEffect(() => {
    repsRef.current = reps;
  }, [reps]);

  useEffect(() => {
    if (!tracking) {
      return undefined;
    }

    const detect = async (now) => {
      const frameGapMs = 120;
      if (now - lastFrameMsRef.current < frameGapMs) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }
      lastFrameMsRef.current = now;

      if (paused) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }

      const detector = detectorRef.current;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!detector || !video || !canvas || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      try {
        const poses = await detector.estimatePoses(video, {
          maxPoses: 1,
          flipHorizontal: true,
        });
        const pose = poses[0];
        drawPoseOverlay(canvas, pose);

        const formResult = assessPoseForm(pose);
        setForm(formResult);

        const signal = getPoseRepSignal(pose);

        const result = computeNextRepState({
          currentState: repStateRef.current,
          repCount: repsRef.current,
          elbowAngle: formResult.countingAllowed ? signal : null,
          nowMs: now,
        });

        repStateRef.current = result.state;

        if (result.changed && now - lastRepAtRef.current > 300) {
          lastRepAtRef.current = now;
          repsRef.current = result.repCount;
          setReps(result.repCount);
        }
      } catch {
        setStatus("Tracking interrupted");
      }

      rafRef.current = requestAnimationFrame(detect);
    };

    rafRef.current = requestAnimationFrame(detect);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [tracking, paused]);

  const qualityMeta = QUALITY_STYLE[form.quality] || QUALITY_STYLE.bad;
  const primaryReason = form.reasons.find((reason) => REASON_TEXT[reason]);
  const qualityHelp = primaryReason
    ? REASON_TEXT[primaryReason]
    : "Keep steady form.";

  return (
    <div className="rounded-xl border border-black/10 bg-[#f9fafb] p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">Live camera tracker</p>
        <p className="text-xs text-black/60">
          {status}
          {form.viewMode !== "unknown" ? ` | ${form.viewMode} view` : ""}
        </p>
      </div>

      <p className="mb-2 text-xs text-black/65">
        Place phone low on floor or on a low stand. Side view is easiest, but
        front view is supported. We only flag bad when posture looks clearly
        non-pushup (for example upright elbow-only movement).
      </p>

      <div className="relative overflow-hidden rounded-lg border border-black/15 bg-black">
        <video
          ref={videoRef}
          className="h-60 w-full object-cover"
          muted
          playsInline
        />
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-lg border border-black/10 bg-white px-3 py-2">
          <p className="text-xs text-black/60">Detected reps</p>
          <p className="text-xl font-black">{reps}</p>
        </div>
        <div className="rounded-lg border border-black/10 bg-white px-3 py-2">
          <p className="text-xs text-black/60">Reps left</p>
          <p className="text-xl font-black">{repsLeft}</p>
        </div>
        <div className={`rounded-lg border px-3 py-2 ${qualityMeta.className}`}>
          <p className="text-xs">Form quality</p>
          <p className="text-xl font-black">{qualityMeta.label}</p>
        </div>
      </div>

      <p className="mt-2 text-xs text-black/70">{qualityHelp}</p>

      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={!tracking}
          onClick={() => setPaused((value) => !value)}
          className="rounded-lg border border-black/20 bg-white px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
        >
          {paused ? "Resume" : "Pause"} tracker
        </button>
        <button
          type="button"
          disabled={disabled || !tracking || paused || !form.countingAllowed}
          onClick={handleSubmit}
          className="ink-btn rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
        >
          Submit counted reps
        </button>
      </div>
    </div>
  );
}
