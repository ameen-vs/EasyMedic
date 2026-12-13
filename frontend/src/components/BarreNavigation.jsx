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
    { to: '/annuaire-medecins', libelle: 'Annuaire des Médecins', visible: true },
    {
      to: '/agenda',
      libelle: 'Agenda du Cabinet',
      visible:
        estAuthentifie &&
        (utilisateur?.role === 'MEDECIN' ||
          utilisateur?.role === 'SECRETAIRE' ||
          utilisateur?.role === 'ADMIN'),
    },
    { to: '/mes-consultations', libelle: 'Ordonnances', visible: estAuthentifie },
    {
      to: '/dossier-patient',
      libelle: utilisateur?.role === 'PATIENT' ? 'Mon Dossier Médical' : 'Dossiers Patients',
      visible: estAuthentifie,
    },
    { to: '/contact', libelle: 'Contact', visible: true },
  ].filter((lien) => lien.visible);

  const lienEspace = obtenirLienEspace();

  return (
    <>
      <header className="print:hidden sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Marque et Logo */}
          <Link to="/" className="flex items-center space-x-3 group shrink-0">
            <motion.div
              whileTap={{ scale: 0.96 }}
              className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-lg shadow-xs group-hover:bg-teal-700 transition-colors"
            >
              EM
            </motion.div>
            <div>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                EasyMedic
              </span>
              <span className="text-[11px] text-slate-500 block leading-tight">
                Gestion médicale intelligente
              </span>
            </div>
          </Link>

          {/* Liens centraux desktop avec indicateur partagé (layoutId) */}
          <nav className="hidden md:flex items-center space-x-1" aria-label="Navigation principale">
            {liensNavigation.map((lien) => {
              const actif = estLienActif(lien.to);
              return (
                <Link
                  key={lien.to}
                  to={lien.to}
                  className={`relative text-sm font-medium px-3.5 py-2 rounded-xl transition-colors ${
                    actif
                      ? 'text-teal-800 font-semibold'
                      : 'text-slate-600 hover:text-teal-700 hover:bg-slate-100/70'
                  }`}
                >
                  {actif && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-0 rounded-xl bg-teal-50 border border-teal-200/80 -z-10"
                    />
                  )}
                  <span className="relative z-10">{lien.libelle}</span>
                </Link>
              );
            })}
          </nav>

          {/* Actions utilisateur desktop & bouton menu mobile */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {estAuthentifie && utilisateur ? (
              <div className="hidden md:flex items-center space-x-2.5">
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Link
                    to={lienEspace}
                    className={`inline-flex items-center text-sm font-semibold px-3.5 py-2 rounded-xl transition-all ${
                      estLienActif(lienEspace)
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-700 bg-slate-100/80 hover:text-teal-700 hover:bg-teal-50 border border-slate-200/80'
                    }`}
                  >
                    Mon Espace
                  </Link>
                </motion.div>
                <span className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                  {utilisateur.role}
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={gererDeconnexion}
                  className="text-sm font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Déconnexion
                </motion.button>
              </div>
            ) : (
              <div className="hidden md:flex items-center space-x-2">
                <Link
                  to="/connexion"
                  className="text-sm font-medium text-slate-700 hover:text-teal-700 px-3.5 py-2 rounded-xl hover:bg-slate-100/80 transition-colors"
                >
                  Connexion
                </Link>
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/inscription"
                    className="inline-flex items-center text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 px-4 py-2 rounded-xl shadow-xs transition-colors"
                  >
                    Créer un compte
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
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 bg-white/90 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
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
                      className="min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                    >
                      Connexion
                    </Link>
                    <Link
                      to="/inscription"
                      className="min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                    >
                      Créer un compte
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
