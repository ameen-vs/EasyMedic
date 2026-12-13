// Page d'accueil de la plateforme EasyMedic
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
    <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 py-12">
      <div className="max-w-3xl w-full text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-teal-100 text-teal-700 mb-8 shadow-sm">
          <svg
            className="w-10 h-10"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
          Plateforme Médicale <span className="text-teal-600">EasyMedic</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto mb-8">
          Module d’authentification sécurisé et de gestion des accès basé sur les rôles
          pour patients, praticiens et équipes soignantes.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/annuaire-medecins"
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl font-medium text-base text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
          >
            Consulter l’annuaire des médecins
          </Link>
          {estAuthentifie ? (
            <Link
              to={obtenirLienEspace()}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl font-medium text-base text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors"
            >
              Accéder à mon espace ({utilisateur.role})
            </Link>
          ) : (
            <>
              <Link
                to="/connexion"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl font-medium text-base text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors"
              >
                Se connecter
              </Link>
              <Link
                to="/inscription"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl font-medium text-base text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 shadow-2xs transition-colors"
              >
                Inscription patient
              </Link>
            </>
          )}
        </div>

        {/* Présentation rapide des rôles */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold bg-teal-50 text-teal-700 mb-3 border border-teal-100">
              Rôle Patient
            </span>
            <h3 className="font-semibold text-slate-900 text-sm mb-1">
              Espace Patient
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Création de dossier médical autonome, gestion du profil et accès aux rendez-vous.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold bg-teal-50 text-teal-700 mb-3 border border-teal-100">
              Rôle Médecin
            </span>
            <h3 className="font-semibold text-slate-900 text-sm mb-1">
              Espace Praticien
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Accès dédié aux professionnels de santé avec numéro d'ordre et suivi des consultations.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold bg-teal-50 text-teal-700 mb-3 border border-teal-100">
              Rôle Secrétaire
            </span>
            <h3 className="font-semibold text-slate-900 text-sm mb-1">
              Secrétariat Médical
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Coordination administrative, accueil et organisation des flux patients.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
