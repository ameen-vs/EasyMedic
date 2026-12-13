// Conteneur animé des notifications toast pour EasyMedic
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from '../context/ToastContext';

const STYLES_TOAST = {
  succes: {
    bordure: 'border-emerald-200 bg-white/95',
    iconeBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    titre: 'text-emerald-950',
  },
  erreur: {
    bordure: 'border-rose-200 bg-white/95',
    iconeBg: 'bg-rose-50 text-rose-600 border-rose-200',
    titre: 'text-rose-950',
  },
  info: {
    bordure: 'border-teal-200 bg-white/95',
    iconeBg: 'bg-teal-50 text-teal-600 border-teal-200',
    titre: 'text-slate-900',
  },
};

export default function ToastContainer() {
  const { toasts, retirerToast } = useToast();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="print:hidden fixed bottom-4 right-4 left-4 sm:left-auto z-[70] flex flex-col gap-2.5 sm:w-96 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = STYLES_TOAST[toast.type] || STYLES_TOAST.info;

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className={`pointer-events-auto rounded-2xl border ${style.bordure} backdrop-blur-md shadow-lg shadow-slate-900/10 p-4 flex items-start gap-3`}
            >
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${style.iconeBg}`}
              >
                {toast.type === 'succes' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.2"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
                {toast.type === 'erreur' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.2"
                      d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                    />
                  </svg>
                )}
                {toast.type === 'info' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.2"
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                )}
              </div>

              <div className="flex-1 min-w-0">
                {toast.titre && (
                  <p className={`text-xs font-bold ${style.titre}`}>{toast.titre}</p>
                )}
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => retirerToast(toast.id)}
                aria-label="Fermer la notification"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
