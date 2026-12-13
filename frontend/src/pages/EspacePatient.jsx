// Tableau de bord de l'espace Patient avec accès rapides
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function EspacePatient() {
  const { utilisateur, deconnexion } = useAuth();
  const navigateur = useNavigate();

  const gererDeconnexion = () => {
    deconnexion();
    navigateur('/connexion', { replace: true });
  };

  const nomComplet = utilisateur?.prenom && utilisateur?.nom
    ? `${utilisateur.prenom} ${utilisateur.nom}`
    : 'Patient';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Bandeau de bienvenue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xl shrink-0">
            {utilisateur?.prenom?.[0] || 'P'}
            {utilisateur?.nom?.[0] || ''}
          </div>
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Bienvenue, {nomComplet}
              </h2>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                Patient
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Courriel : <span className="font-medium text-slate-700">{utilisateur?.email}</span>
              {utilisateur?.numero_dossier && (
                <span className="ml-3">
                  N° dossier : <span className="font-mono text-teal-700 font-semibold">{utilisateur.numero_dossier}</span>
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Bouton de déconnexion */}
        <button
          type="button"
          onClick={gererDeconnexion}
          className="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
        >
          <svg
            className="w-4 h-4 mr-2 text-rose-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          Se déconnecter
        </button>
      </div>

      {/* Cartes d'action rapide */}
      <div>
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          Services et fonctionnalités disponibles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Carte 1 : Prendre un rendez-vous */}
          <Link
            to="/prendre-rdv"
            className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Prendre un rendez-vous
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Choisissez un praticien, consultez ses créneaux disponibles en temps réel et réservez votre consultation.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Réserver un créneau</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 2 : Mes rendez-vous */}
          <Link
            to="/mes-rendez-vous"
            className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Mes rendez-vous
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Suivez vos prochains rendez-vous confirmés, votre historique ou annulez une réservation si besoin.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Consulter mes rendez-vous</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 3 : Mes Consultations & Ordonnances */}
          <Link
            to="/mes-consultations"
            className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Mes Ordonnances &amp; Consultations
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Retrouvez l&apos;historique de vos consultations médicales et imprimez vos ordonnances.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Voir mes ordonnances</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 3 : Mon Dossier Médical */}
          <Link
            to="/dossier-patient"
            className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Mon Dossier Médical
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Consultez et modifiez vos antécédents, vos allergies connues et vos coordonnées personnelles.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Accéder à mon dossier</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 2 : Annuaire des Médecins */}
          <Link
            to="/annuaire-medecins"
            className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-teal-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Annuaire des Médecins
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Découvrez la liste des praticiens, consultez leurs tarifs et trouvez un médecin spécialiste selon vos besoins.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Explorer l’annuaire</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
