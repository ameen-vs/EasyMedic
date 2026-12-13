// Page d'accueil de la plateforme EasyMedic
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import {
  MotionSection,
  StaggerList,
  StaggerItem,
  InteractiveCard,
  EASING_CLINICAL,
} from '../components/MotionPrimitives';

export default function Accueil() {
  const { estAuthentifie, utilisateur } = useAuth();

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
        return '/connexion';
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-4xl w-full text-center">
        <MotionSection>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200/80 mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Plateforme Clinique Sécurisée</span>
          </div>

          <div className="flex justify-center mb-7">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: EASING_CLINICAL }}
              className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-50 to-emerald-50 text-teal-700 border border-teal-200/80 shadow-sm"
            >
              <svg
                className="w-10 h-10"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </motion.div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight mb-4 leading-tight">
            Plateforme Médicale <span className="text-teal-600">EasyMedic</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
            Coordination clinique fluide, prise de rendez-vous en temps réel et gestion sécurisée
            des dossiers pour patients, praticiens et équipes soignantes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <motion.div whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
              <Link
                to="/annuaire-medecins"
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm sm:text-base text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
              >
                Consulter l’annuaire des médecins
              </Link>
            </motion.div>

            {estAuthentifie ? (
              <motion.div whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
                <Link
                  to={obtenirLienEspace()}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm sm:text-base text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors"
                >
                  Accéder à mon espace ({utilisateur.role})
                </Link>
              </motion.div>
            ) : (
              <>
                <motion.div whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
                  <Link
                    to="/connexion"
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm sm:text-base text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors"
                  >
                    Se connecter
                  </Link>
                </motion.div>
                <motion.div whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
                  <Link
                    to="/inscription"
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm sm:text-base text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs transition-colors"
                  >
                    Inscription patient
                  </Link>
                </motion.div>
              </>
            )}
          </div>
        </MotionSection>

        {/* Présentation rapide des rôles */}
        <StaggerList className="mt-14 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-5 text-left">
          <StaggerItem>
            <InteractiveCard className="clinical-card clinical-card-hover p-6 rounded-2xl h-full">
              <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 text-teal-700 mb-3 border border-teal-100">
                Rôle Patient
              </span>
              <h3 className="font-bold text-slate-900 text-base mb-1.5">
                Espace Patient
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Création de dossier médical autonome, prise de rendez-vous en direct et accès aux ordonnances.
              </p>
            </InteractiveCard>
          </StaggerItem>

          <StaggerItem>
            <InteractiveCard className="clinical-card clinical-card-hover p-6 rounded-2xl h-full">
              <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 mb-3 border border-emerald-100">
                Rôle Médecin
              </span>
              <h3 className="font-bold text-slate-900 text-base mb-1.5">
                Espace Praticien
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Agenda du jour, file d’attente en direct, rédaction de consultations et suivi des patients.
              </p>
            </InteractiveCard>
          </StaggerItem>

          <StaggerItem>
            <InteractiveCard className="clinical-card clinical-card-hover p-6 rounded-2xl h-full">
              <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 mb-3 border border-sky-100">
                Rôle Secrétaire
              </span>
              <h3 className="font-bold text-slate-900 text-base mb-1.5">
                Secrétariat Médical
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Coordination administrative, accueil en salle d’attente et gestion des plannings du cabinet.
              </p>
            </InteractiveCard>
          </StaggerItem>
        </StaggerList>
      </div>
    </div>
  );
}
