// Primitives d'animation et composants interactifs réutilisables pour EasyMedic
import React, { useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

export const VIEWPORT_CONFIG = { once: true, amount: 0.15 };

export const EASING_CLINICAL = [0.22, 1, 0.36, 1];

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.26,
      ease: EASING_CLINICAL,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.16, ease: EASING_CLINICAL },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const modalSpring = {
  initial: { opacity: 0, scale: 0.96, y: 10 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 420,
      damping: 32,
      mass: 0.85,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.15, ease: EASING_CLINICAL },
  },
};

export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: EASING_CLINICAL },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.14, ease: EASING_CLINICAL },
  },
};

export function PageTransition({ children, className = 'flex-1 flex flex-col' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={pageTransition.initial}
      animate={pageTransition.animate}
      exit={pageTransition.exit}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionSection({ children, className = '', delay = 0 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration: 0.26, delay, ease: EASING_CLINICAL }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerList({ children, className = '' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_CONFIG}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={fadeUp} className={className}>
      {children}
    </motion.div>
  );
}

export function InteractiveCard({ children, className = '', onClick }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      onClick={onClick}
      whileHover={prefersReduced ? undefined : { y: -2 }}
      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.16, ease: EASING_CLINICAL }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function TactileButton({
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  title,
  ...rest
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      title={title}
      whileTap={disabled || prefersReduced ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.1 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function AnimatedAlert({ show, children, className = '' }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={{ duration: 0.18, ease: EASING_CLINICAL }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AnimatedModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="easymedic-modal-title"
        >
          {/* Arrière-plan flouté avec fermeture au clic */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Conteneur de la modale */}
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : modalSpring.initial}
            animate={prefersReduced ? { opacity: 1 } : modalSpring.animate}
            exit={prefersReduced ? { opacity: 0 } : modalSpring.exit}
            onClick={(e) => e.stopPropagation()}
            className={`relative z-10 bg-white rounded-2xl ${maxWidth} w-full p-6 sm:p-8 shadow-2xl border border-slate-200/80`}
          >
            <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
              <div>
                <h2
                  id="easymedic-modal-title"
                  className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la fenêtre"
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
