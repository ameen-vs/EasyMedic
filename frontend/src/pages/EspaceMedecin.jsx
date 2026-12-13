// Tableau de bord de l'espace Médecin avec accès rapides
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function EspaceMedecin() {
  const { utilisateur, deconnexion } = useAuth();
  const navigateur = useNavigate();

  const gererDeconnexion = () => {
    deconnexion();
    navigateur('/connexion', { replace: true });
  };

  const nomComplet = utilisateur?.prenom && utilisateur?.nom
    ? `Dr. ${utilisateur.prenom} ${utilisateur.nom}`
    : 'Docteur';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Bandeau de bienvenue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xl shrink-0">
            {utilisateur?.prenom?.[0] || 'D'}
            {utilisateur?.nom?.[0] || 'R'}
          </div>
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Bienvenue, {nomComplet}
              </h2>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                Médecin
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Courriel : <span className="font-medium text-slate-700">{utilisateur?.email}</span>
              {utilisateur?.specialite && (
                <span className="ml-3">
                  Spécialité : <span className="font-semibold text-teal-700">{utilisateur.specialite}</span>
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

      {/* Cartes d'actions rapides */}
      <div>
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          Outils professionnels
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Carte 0 : Agenda du Cabinet & File d'Attente */}
          <Link
            to="/agenda"
            className="group bg-white rounded-2xl border border-teal-200 p-6 shadow-xs hover:shadow-md hover:border-teal-400 transition-all flex flex-col justify-between md:col-span-2"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center mb-4 group-hover:bg-teal-700 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                  />
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                Agenda du Jour &amp; File d&apos;Attente en Direct
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Suivez vos consultations du jour, appelez le patient suivant depuis la salle d&apos;attente et clôturez vos visites en un clic.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Accéder à mon agenda du jour</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 1 : Mes Rendez-vous */}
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
                Mes Rendez-vous
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Consultez la liste de vos consultations programmées avec les coordonnées et motifs des patients.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Voir mes rendez-vous</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 2 : Gestion des Disponibilités */}
          <Link
            to="/disponibilites"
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
                Mes Disponibilités
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Configurez vos horaires hebdomadaires d’ouverture, vos congés et visualisez vos créneaux libres.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Gérer mon planning</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 2 : Consultations & Ordonnances */}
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
                Consultations &amp; Ordonnances
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Rédigez vos comptes-rendus de consultation, prescrivez des ordonnances et imprimez-les en PDF.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Accéder aux ordonnances</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 2 : Recherche et Dossiers Patients */}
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
                Dossiers Médicaux Patients
              </h4>
              <p className="text-sm text-slate-500 mt-1">
                Recherchez parmi la patientèle, consultez leurs antécédents, allergies et mettez à jour leurs dossiers de soins.
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Consulter les dossiers</span>
              <svg className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          {/* Carte 2 : Annuaire des Confrères et Profil */}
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
                Consultez l'annuaire des praticiens de la clinique et modifiez vos propres paramètres (tarif, durée de consultation).
              </p>
            </div>
            <div className="mt-4 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
              <span>Voir l’annuaire</span>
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
