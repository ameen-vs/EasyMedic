// Composant réutilisable d'arrière-plan animé piloté par le défilement (séquence WebP)
import React, { useEffect, useRef } from 'react';

// ============================================================
// Réglages de fluidité et réactivité du scrub (à ajuster ici)
// - DAMPING : plus la valeur est élevée, plus l'image colle au scroll
//   (8 = très souple, 18 = net et réactif, 28+ = quasi instantané)
// - SNAP_EPSILON : seuil d'accrochage exact avant de stopper la boucle rAF
// - DIRECT_TRACK_ON_WHEEL_STOP : force un recalage instantané à l'arrêt
// ============================================================
const DAMPING = 18;
const SNAP_EPSILON = 0.08;
const DIRECT_TRACK_ON_WHEEL_STOP = false;

const DEFAULT_META_URL = '/frames/meta.json';
const DEFAULT_PATH_PATTERN = '/frames/frame_{index}.webp';
const DEFAULT_SCRIM_CLASS = 'bg-gradient-to-b from-white/45 via-white/25 to-white/65';
const KEYFRAME_STEP = 4;
const PRELOAD_CONCURRENCY = 4;

function formatFramePath(pattern, oneBasedIndex) {
  const padded = String(oneBasedIndex).padStart(4, '0');
  return pattern.replace('{index}', padded);
}

function drawCover(ctx, img, canvasWidth, canvasHeight) {
  const imgWidth = img.naturalWidth || img.width;
  const imgHeight = img.naturalHeight || img.height;
  if (!imgWidth || !imgHeight || !canvasWidth || !canvasHeight) return;

  const imgRatio = imgWidth / imgHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth;
  let drawHeight;
  let offsetX;
  let offsetY;

  if (canvasRatio > imgRatio) {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    offsetX = 0;
    offsetY = (canvasHeight - drawHeight) / 2;
  } else {
    drawHeight = canvasHeight;
    drawWidth = canvasHeight * imgRatio;
    offsetX = (canvasWidth - drawWidth) / 2;
    offsetY = 0;
  }

  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
}

function scheduleIdle(callback) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout: 200 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 16);
  return () => window.clearTimeout(id);
}

export default function ScrollBackdrop({
  children,
  totalFrames: totalFramesProp,
  pathPattern: pathPatternProp,
  metaUrl = DEFAULT_META_URL,
  scrimClassName = DEFAULT_SCRIM_CLASS,
  bottomGradientClassName = '',
  className = '',
}) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = null;
    let lastTime = 0;
    let wheelStopTimer = null;
    let cancelIdle = null;
    const abortController = new AbortController();

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;

    let totalFrames =
      typeof totalFramesProp === 'number' && totalFramesProp > 0 ? totalFramesProp : 0;
    let pathPattern = pathPatternProp || DEFAULT_PATH_PATTERN;

    // Cache indexé sur 0..totalFrames-1
    const images = new Map();
    const loadingIndices = new Set();

    let currentFrame = 0;
    let targetFrame = 0;
    let lastDrawnIndex = -1;
    let canvasCssWidth = 0;
    let canvasCssHeight = 0;

    const getScrollProgress = () => {
      if (prefersReducedMotion) return 0;
      const rect = wrapper.getBoundingClientRect();
      const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      return Math.min(1, Math.max(0, -rect.top / scrollable));
    };

    const syncProgressVar = (progress) => {
      wrapper.style.setProperty('--scroll-progress', progress.toFixed(4));
    };

    const findNearestLoaded = (desiredIndex) => {
      const clamped = Math.max(0, desiredIndex);
      const exact = images.get(clamped);
      if (exact && exact.complete && exact.naturalWidth > 0) {
        return { img: exact, index: clamped };
      }

      const maxSearch = totalFrames > 0 ? totalFrames : images.size;
      for (let dist = 1; dist <= maxSearch; dist += 1) {
        const lower = clamped - dist;
        if (lower >= 0) {
          const img = images.get(lower);
          if (img && img.complete && img.naturalWidth > 0) {
            return { img, index: lower };
          }
        }
        const upper = clamped + dist;
        if (totalFrames === 0 || upper < totalFrames) {
          const img = images.get(upper);
          if (img && img.complete && img.naturalWidth > 0) {
            return { img, index: upper };
          }
        }
      }
      return null;
    };

    const renderFrame = (desiredIndex, force = false) => {
      const nearest = findNearestLoaded(desiredIndex);
      if (!nearest) return;
      if (!force && nearest.index === lastDrawnIndex) return;

      if (!canvasCssWidth || !canvasCssHeight) {
        resizeCanvas();
      }
      drawCover(ctx, nearest.img, canvasCssWidth, canvasCssHeight);
      lastDrawnIndex = nearest.index;
    };

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || window.innerWidth));
      const height = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dprCap = window.innerWidth < 768 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);

      canvasCssWidth = width;
      canvasCssHeight = height;

      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame(Math.round(currentFrame), true);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    };

    const tick = (now) => {
      rafId = null;
      if (disposed || prefersReducedMotion) return;

      const dt = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const delta = targetFrame - currentFrame;
      if (Math.abs(delta) < SNAP_EPSILON) {
        currentFrame = targetFrame;
        renderFrame(Math.round(currentFrame));
        lastTime = 0;
        return;
      }

      const alpha = 1 - Math.exp(-DAMPING * dt);
      currentFrame += delta * alpha;
      renderFrame(Math.round(currentFrame));
      rafId = window.requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      if (disposed || prefersReducedMotion) return;
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateTargetFromScroll = () => {
      const progress = getScrollProgress();
      syncProgressVar(progress);
      if (prefersReducedMotion || totalFrames <= 1) {
        targetFrame = 0;
        currentFrame = 0;
        renderFrame(0);
        return;
      }
      targetFrame = progress * (totalFrames - 1);
      wakeLoop();
    };

    const loadSingleFrame = (zeroBasedIndex, patternOverride) =>
      new Promise((resolve) => {
        if (disposed) {
          resolve(false);
          return;
        }
        if (images.has(zeroBasedIndex) || loadingIndices.has(zeroBasedIndex)) {
          resolve(true);
          return;
        }

        loadingIndices.add(zeroBasedIndex);
        const img = new Image();
        img.decoding = 'async';

        const finish = (ok) => {
          loadingIndices.delete(zeroBasedIndex);
          if (disposed) {
            resolve(false);
            return;
          }
          if (ok) {
            images.set(zeroBasedIndex, img);
            // Redessine immédiatement si la frame améliore la cible courante
            const desired = Math.round(currentFrame);
            if (
              lastDrawnIndex === -1 ||
              Math.abs(zeroBasedIndex - desired) <= Math.abs(lastDrawnIndex - desired)
            ) {
              renderFrame(desired, zeroBasedIndex === desired);
            }
          }
          resolve(ok);
        };

        img.onload = () => finish(true);
        img.onerror = () => finish(false);
        img.src = formatFramePath(patternOverride || pathPattern, zeroBasedIndex + 1);
      });

    const loadQueueInBatches = async (indices, useIdle = false) => {
      let cursor = 0;

      const runNextBatch = async () => {
        if (disposed || cursor >= indices.length) return;
        const batch = indices.slice(cursor, cursor + PRELOAD_CONCURRENCY);
        cursor += PRELOAD_CONCURRENCY;

        await Promise.all(batch.map((idx) => loadSingleFrame(idx)));
        if (disposed || cursor >= indices.length) return;

        if (useIdle) {
          cancelIdle = scheduleIdle(() => {
            void runNextBatch();
          });
        } else {
          void runNextBatch();
        }
      };

      await runNextBatch();
    };

    const startProgressivePreload = async () => {
      // Passe 1 immédiate : frame 0001
      await loadSingleFrame(0);
      if (disposed || prefersReducedMotion || totalFrames <= 1) return;

      // Passe 2 (keyframes) : toutes les 4 frames + dernière frame
      const keyframes = [];
      const keyframeSet = new Set([0]);
      for (let i = KEYFRAME_STEP; i < totalFrames; i += KEYFRAME_STEP) {
        keyframes.push(i);
        keyframeSet.add(i);
      }
      if (!keyframeSet.has(totalFrames - 1)) {
        keyframes.push(totalFrames - 1);
        keyframeSet.add(totalFrames - 1);
      }

      await loadQueueInBatches(keyframes, false);
      if (disposed) return;

      // Passe 3 (complétion) : frames restantes en tâche de fond sans bloquer le rendu
      const remaining = [];
      for (let i = 1; i < totalFrames; i += 1) {
        if (!keyframeSet.has(i)) {
          remaining.push(i);
        }
      }
      cancelIdle = scheduleIdle(() => {
        void loadQueueInBatches(remaining, true);
      });
    };

    const init = async () => {
      resizeCanvas();
      syncProgressVar(getScrollProgress());

      // Charge immédiatement la frame 1 pour éviter tout flash blanc pendant le fetch de meta.json
      const initialPattern = pathPattern;
      const firstFramePromise = loadSingleFrame(0, initialPattern);

      let resolvedTotal = totalFrames;
      let resolvedPattern = pathPattern;

      if (!totalFramesProp || !pathPatternProp) {
        try {
          const response = await fetch(metaUrl, { signal: abortController.signal });
          if (response.ok) {
            const meta = await response.json();
            if (!totalFramesProp && typeof meta.totalFrames === 'number' && meta.totalFrames > 0) {
              resolvedTotal = meta.totalFrames;
            }
            if (!pathPatternProp && typeof meta.pathPattern === 'string' && meta.pathPattern) {
              resolvedPattern = meta.pathPattern;
            }
          }
        } catch {
          // Ignore l'annulation ou l'absence de meta.json si une prop de repli est fournie
        }
      }

      if (disposed) return;

      // Si meta.json indique un motif différent de celui déjà chargé, repart sur un cache propre
      if (resolvedPattern !== initialPattern) {
        images.clear();
        lastDrawnIndex = -1;
      }

      totalFrames = resolvedTotal;
      pathPattern = resolvedPattern;

      await firstFramePromise;
      if (disposed) return;

      updateTargetFromScroll();
      await startProgressivePreload();
    };

    const handleScroll = () => {
      updateTargetFromScroll();
      if (DIRECT_TRACK_ON_WHEEL_STOP && !prefersReducedMotion) {
        if (wheelStopTimer !== null) window.clearTimeout(wheelStopTimer);
        wheelStopTimer = window.setTimeout(() => {
          wheelStopTimer = null;
          if (disposed) return;
          currentFrame = targetFrame;
          renderFrame(Math.round(currentFrame));
          stopLoop();
        }, 120);
      }
    };

    const handleResize = () => {
      resizeCanvas();
      updateTargetFromScroll();
    };

    const handleMotionChange = (event) => {
      prefersReducedMotion = event.matches;
      stopLoop();
      if (prefersReducedMotion) {
        syncProgressVar(0);
        currentFrame = 0;
        targetFrame = 0;
        renderFrame(0, true);
      } else {
        updateTargetFromScroll();
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver) {
      resizeObserver.observe(wrapper);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', handleMotionChange);
    }

    void init();

    return () => {
      disposed = true;
      abortController.abort();
      stopLoop();
      if (wheelStopTimer !== null) window.clearTimeout(wheelStopTimer);
      if (cancelIdle) cancelIdle();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', handleMotionChange);
      }
    };
  }, [totalFramesProp, pathPatternProp, metaUrl]);

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`.trim()}>
      {/* Couche d'arrière-plan sticky : canvas object-cover + scrim de lisibilité */}
      <div className="pointer-events-none sticky top-0 h-screen w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${scrimClassName}`.trim()}
        />
      </div>

      {/* Contenu au premier plan superposé au canvas sticky */}
      <div className="relative z-10 -mt-[100vh]">{children}</div>

      {/* Fondu optionnel en bas de section pour une transition douce vers le pied de page */}
      {bottomGradientClassName && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-24 z-20 ${bottomGradientClassName}`.trim()}
        />
      )}
    </div>
  );
}
