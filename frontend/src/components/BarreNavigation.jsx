// Barre de navigation principale glassmorphique pour EasyMedic
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EASING_CLINICAL } from './MotionPrimitives';

export default function BarreNavigation() {
  const { utilisateur, estAuthentifie, deconnexion } = useAuth();
  const toast = useToast();
  const navigateur = useNavigate();
  const emplacement = useLocation();
  const [menuMobileOuvert, definirMenuMobileOuvert] = useState(false);

  const obtenirLienEspace = () => {
    if (!utilisateur) return '/connexion';
    switch (utilisateur.role) {
      case 'PATIENT':
        return '/espace-patient';
      case 'MEDECIN':
        return '/espace-medecin';
      case 'SECRETAIRE':
        return '/espace-secretaire';
      default:
        return '/';
    }
  };

  const gererDeconnexion = () => {
    definirMenuMobileOuvert(false);
    deconnexion();
    toast.info('Vous avez été déconnecté de votre espace.', 'Session terminée');
    navigateur('/connexion');
  };

  // Fermeture automatique du tiroir mobile lors d'un changement de route
  useEffect(() => {
    definirMenuMobileOuvert(false);
  }, [emplacement.pathname]);

  // Fermeture avec la touche Échap et blocage du défilement arrière-plan
  useEffect(() => {
    if (!menuMobileOuvert) return undefined;

    const gererTouche = (evenement) => {
      if (evenement.key === 'Escape') {
        definirMenuMobileOuvert(false);
      }
    };

    const overflowPrecedent = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', gererTouche);

    return () => {
      document.body.style.overflow = overflowPrecedent;
      window.removeEventListener('keydown', gererTouche);
    };
  }, [menuMobileOuvert]);

  const estLienActif = (chemin) =>
    chemin === '/'
      ? emplacement.pathname === '/'
      : emplacement.pathname === chemin || emplacement.pathname.startsWith(`${chemin}/`);

  const liensNavigation = [
    { to: '/', libelle: 'Accueil' },
    { to: '/annuaire-medecins', libelle: 'Médecins' },
    { to: '/contact', libelle: 'Contact' },
  ];

  const lienEspace = obtenirLienEspace();

  return (
    <>
      <header className="print:hidden fixed top-0 inset-x-0 z-50 w-full md:top-3 md:px-4">
        <div className="w-full md:max-w-5xl md:mx-auto h-14 md:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white/70 backdrop-blur-md border-b md:border border-slate-200/70 md:rounded-full shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          {/* Marque et Logo */}
          <Link to="/" className="flex items-center space-x-2.5 group shrink-0">
            <motion.div
              whileTap={{ scale: 0.96 }}
              className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-sm shadow-xs group-hover:bg-teal-700 transition-colors"
            >
              EM
            </motion.div>
            <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">
              EasyMedic
            </span>
          </Link>

          {/* Liens centraux desktop */}
          <nav className="hidden md:flex items-center space-x-1" aria-label="Navigation principale">
            {liensNavigation.map((lien) => {
              const actif = estLienActif(lien.to);
              return (
                <Link
                  key={lien.to}
                  to={lien.to}
                  className={`relative text-sm font-medium px-4 py-1.5 rounded-full transition-colors ${
                    actif
                      ? 'text-teal-800 font-semibold'
                      : 'text-slate-600 hover:text-teal-700'
                  }`}
                >
                  {actif && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-0 rounded-full bg-teal-50/90 border border-teal-200/70 -z-10"
                    />
                  )}
                  <span className="relative z-10">{lien.libelle}</span>
                </Link>
              );
            })}
          </nav>

          {/* Actions utilisateur desktop & bouton menu mobile */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {estAuthentifie && utilisateur ? (
              <div className="hidden md:flex items-center space-x-2">
                <Link
                  to={lienEspace}
                  className="text-sm font-medium text-slate-600 hover:text-teal-700 px-3 py-1.5 rounded-full transition-colors"
                >
                  Mon Espace
                </Link>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={gererDeconnexion}
                  className="text-sm font-medium text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                >
                  Déconnexion
                </motion.button>
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/prendre-rdv"
                    className="inline-flex items-center text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-4 py-2 rounded-full shadow-xs transition-all"
                  >
                    Prendre RDV
                  </Link>
                </motion.div>
              </div>
            ) : (
              <div className="hidden md:flex items-center space-x-3">
                <Link
                  to="/connexion"
                  className="text-sm font-medium text-slate-600 hover:text-teal-700 px-2 py-1.5 transition-colors"
                >
                  Connexion
                </Link>
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/prendre-rdv"
                    className="inline-flex items-center text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-5 py-2 rounded-full shadow-xs transition-all"
                  >
                    Prendre RDV
                  </Link>
                </motion.div>
              </div>
            )}

            {/* Bouton menu mobile */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => definirMenuMobileOuvert((v) => !v)}
              aria-expanded={menuMobileOuvert}
              aria-label={menuMobileOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200/80 bg-white/80 text-slate-700 hover:bg-white transition-colors cursor-pointer"
            >
              {menuMobileOuvert ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </motion.button>
          </div>
        </div>
      </header>

      {/* Tiroir de navigation mobile animé */}
      <AnimatePresence>
        {menuMobileOuvert && (
          <div className="md:hidden fixed inset-0 z-40 print:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => definirMenuMobileOuvert(false)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: EASING_CLINICAL }}
              className="relative z-10 mt-16 mx-3 rounded-2xl bg-white/95 backdrop-blur-lg border border-slate-200 shadow-2xl p-4 space-y-3"
            >
              {estAuthentifie && utilisateur && (
                <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-teal-50/70 border border-teal-100">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {utilisateur.prenom} {utilisateur.nom}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{utilisateur.email}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-teal-700 border border-teal-200 shrink-0 ml-2">
                    {utilisateur.role}
                  </span>
                </div>
              )}

              <nav className="flex flex-col space-y-1" aria-label="Navigation mobile">
                {liensNavigation.map((lien) => {
                  const actif = estLienActif(lien.to);
                  return (
                    <Link
                      key={`mob-${lien.to}`}
                      to={lien.to}
                      className={`min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        actif
                          ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{lien.libelle}</span>
                      {actif && <span className="w-2 h-2 rounded-full bg-teal-600" />}
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                {estAuthentifie && utilisateur ? (
                  <>
                    <Link
                      to={lienEspace}
                      className="min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                    >
                      Mon Espace
                    </Link>
                    <button
                      type="button"
                      onClick={gererDeconnexion}
                      className="min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                    >
                      Déconnexion
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/connexion"
                      className="min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-full text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      Connexion
                    </Link>
                    <Link
                      to="/prendre-rdv"
                      className="min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 transition-all"
                    >
                      Prendre RDV
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
