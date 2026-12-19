// Section #espaces : scène sticky pilotée par le scroll avec pop-up échelonné des 3 rôles
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { EASING_CLINICAL } from './MotionPrimitives';

// ============================================================
// Constantes de réglage de la séquence #espaces (desktop md+)
// - STAGE_HEIGHT_CLASS : hauteur de la piste sticky (plus haut = plus doux)
// - CARD_WINDOWS : fenêtres [début, fin] sur la progression locale 0..1
// - POP_OVERSHOOT : intensité du rebond easeOutBack (1.25–1.35 conseillé)
// - POP_TRANSLATE_Y : course verticale d'entrée en pixels
// - POP_SCALE_START : échelle initiale avant le pop
// - SCRUB_DAMPING : amortissement exponentiel (aligné sur ScrollBackdrop.jsx)
// ============================================================
const STAGE_HEIGHT_CLASS = 'md:min-h-[165vh]';
const CARD_WINDOWS = [
  [-0.12, 0.3], // Espace Patient
  [0.24, 0.62], // Espace Praticien
  [0.52, 0.88], // Secrétariat Médical
];
const POP_OVERSHOOT = 1.3;
const POP_TRANSLATE_Y = 52;
const POP_SCALE_START = 0.9;
const SCRUB_DAMPING = 18;
const SNAP_EPSILON = 0.0008;

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function easeOutBack(t, overshoot = POP_OVERSHOOT) {
  const c3 = overshoot + 1;
  return 1 + c3 * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
}

function computeGlowOpacity(p, index) {
  const [start, end] = CARD_WINDOWS[index];
  const t = clamp((p - start) / (end - start));

  // Montée rapide du halo quand la carte apparaît
  const rise = clamp((t - 0.15) / 0.55);

  if (index < CARD_WINDOWS.length - 1) {
    const [nextStart, nextEnd] = CARD_WINDOWS[index + 1];
    const nextProgress = clamp((p - nextStart) / (nextEnd - nextStart));
    // S'estompe doucement lorsque la carte suivante prend le relais
    return rise * (1 - nextProgress * 0.88);
  }

  // Dernière carte : s'apaise légèrement pendant la phase de maintien (0.88 -> 1.0)
  const settle = clamp((p - end) / Math.max(0.01, 1 - end));
  return rise * (1 - settle * 0.72);
}

export default function EspacesShowcase({ espaces }) {
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const glowRefs = useRef([]);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const mqDesktop = window.matchMedia('(min-width: 768px)');
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const onDesktopChange = (e) => setIsDesktop(e.matches);
    const onReducedChange = (e) => setReducedMotion(e.matches);

    mqDesktop.addEventListener('change', onDesktopChange);
    mqReduced.addEventListener('change', onReducedChange);

    return () => {
      mqDesktop.removeEventListener('change', onDesktopChange);
      mqReduced.removeEventListener('change', onReducedChange);
    };
  }, []);

  // Animation de scroll échelonnée uniquement sur desktop & hors reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const section = sectionRef.current;
    if (!section) return undefined;

    const resetCardsInline = () => {
      cardRefs.current.forEach((el) => {
        if (!el) return;
        el.style.opacity = '';
        el.style.transform = '';
        el.style.pointerEvents = '';
      });
      glowRefs.current.forEach((el) => {
        if (!el) return;
        el.style.opacity = '0';
      });
    };

    if (!isDesktop || reducedMotion) {
      resetCardsInline();
      return undefined;
    }

    let disposed = false;
    let rafId = null;
    let lastTime = 0;

    const getRawProgress = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      // Permet une légère valeur négative afin que la carte 1 démarre juste avant l'épinglage
      return clamp(-rect.top / scrollable, -0.25, 1);
    };

    let targetP = getRawProgress();
    let currentP = targetP;

    const applyFrame = (p) => {
      CARD_WINDOWS.forEach(([start, end], index) => {
        const cardEl = cardRefs.current[index];
        const glowEl = glowRefs.current[index];
        if (!cardEl) return;

        const t = clamp((p - start) / (end - start));

        // Opacité : montée rapide et fluide sur les premiers 45% de la fenêtre
        const opLinear = clamp(t / 0.45);
        const opacity = opLinear * (2 - opLinear);

        // Déplacement vertical : 52px -> 0px avec décélération douce
        const translateY = POP_TRANSLATE_Y * (1 - easeOutCubic(t));

        // Zoom pop léger (easeOutBack : 0.90 -> ~1.03 -> 1.00)
        const scale = POP_SCALE_START + (1 - POP_SCALE_START) * easeOutBack(t, POP_OVERSHOOT);

        cardEl.style.opacity = opacity.toFixed(4);
        cardEl.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        cardEl.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';

        if (glowEl) {
          glowEl.style.opacity = computeGlowOpacity(p, index).toFixed(4);
        }
      });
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
      if (disposed) return;

      const dt = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const delta = targetP - currentP;
      if (Math.abs(delta) < SNAP_EPSILON) {
        currentP = targetP;
        applyFrame(currentP);
        lastTime = 0;
        return;
      }

      const alpha = 1 - Math.exp(-SCRUB_DAMPING * dt);
      currentP += delta * alpha;
      applyFrame(currentP);
      rafId = window.requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      if (disposed) return;
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      targetP = getRawProgress();
      wakeLoop();
    };

    const handleResize = () => {
      targetP = getRawProgress();
      applyFrame(currentP);
      wakeLoop();
    };

    // Rendu initial synchrone
    applyFrame(currentP);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      disposed = true;
      stopLoop();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [isDesktop, reducedMotion]);

  const useStickyStage = isDesktop && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      id="espaces"
      className={`relative w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-16 ${
        useStickyStage ? STAGE_HEIGHT_CLASS : 'py-20'
      }`}
    >
      <div
        className={
          useStickyStage
            ? 'md:sticky md:top-0 md:flex md:min-h-screen md:flex-col md:justify-center py-16'
            : ''
        }
      >
        <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-slate-900 text-center mb-10 sm:mb-12">
          Accès <span className="font-semibold text-[#0D9488]">dédié</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {espaces.map((espace, index) => {
            const cardContent = (
              <Link
                to={espace.to}
                className="group relative flex flex-col justify-between h-full p-6 rounded-2xl bg-white/65 backdrop-blur-md border border-white/60 ring-1 ring-slate-200/70 shadow-[0_8px_30px_rgba(15,23,42,0.05)] hover:-translate-y-1 hover:border-teal-200/80 hover:ring-teal-200/80 hover:shadow-[0_14px_35px_rgba(13,148,136,0.12)] transition-all duration-300"
              >
                {/* Halo de focus piloté uniquement par opacity (GPU-only) */}
                <div
                  ref={(el) => {
                    glowRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  style={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-[#0D9488]/65 shadow-[0_16px_40px_rgba(13,148,136,0.18)]"
                />

                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mb-4 ${espace.badgeClass}`}
                  >
                    {espace.badge}
                  </span>
                  <h3 className="text-lg font-semibold text-slate-900 mb-1.5">
                    {espace.titre}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {espace.description}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="mt-6 inline-flex items-center text-sm font-medium text-slate-400 group-hover:text-[#0D9488] group-hover:translate-x-1 transition-all duration-200"
                >
                  →
                </span>
              </Link>
            );

            // Desktop avec scène sticky : transform/opacity pilotés par rAF sur le wrapper externe
            if (useStickyStage) {
              return (
                <div
                  key={espace.titre}
                  ref={(el) => {
                    cardRefs.current[index] = el;
                  }}
                  className="h-full will-change-transform"
                >
                  {cardContent}
                </div>
              );
            }

            // Mobile ou reduced-motion : flux normal sans sticky
            return (
              <motion.div
                key={espace.titre}
                initial={reducedMotion ? false : { opacity: 0, y: 28, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, delay: index * 0.06, ease: EASING_CLINICAL }}
                className="h-full"
              >
                {cardContent}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
