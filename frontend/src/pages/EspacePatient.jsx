// Tableau de bord de l'espace Patient avec accès rapides
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  StaggerList,
  StaggerItem,
  InteractiveCard,
  TactileButton,
} from '../components/MotionPrimitives';

export default function EspacePatient() {
  const { utilisateur, deconnexion } = useAuth();
  const toast = useToast();
  const navigateur = useNavigate();

  const gererDeconnexion = () => {
    deconnexion();
    toast.info('Vous avez été déconnecté.', 'Session terminée');
    navigateur('/connexion', { replace: true });
  };

  const nomComplet =
    utilisateur?.prenom && utilisateur?.nom
      ? `${utilisateur.prenom} ${utilisateur.nom}`
      : 'Patient';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 w-full">
      {/* Bandeau de bienvenue */}
      <MotionSection className="clinical-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center space-x-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 border border-teal-200/80 flex items-center justify-center font-bold text-xl shrink-0">
            {utilisateur?.prenom?.[0] || 'P'}
            {utilisateur?.nom?.[0] || ''}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                Bienvenue, {nomComplet}
              </h1>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                Patient
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Courriel : <span className="font-medium text-slate-700">{utilisateur?.email}</span>
              </span>
              {utilisateur?.numero_dossier && (
                <span>
                  N° dossier :{' '}
                  <span className="font-mono text-teal-700 font-semibold">
                    {utilisateur.numero_dossier}
                  </span>
                </span>
              )}
            </p>
          </div>
        </div>

        <TactileButton
          type="button"
          onClick={gererDeconnexion}
          className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer shrink-0"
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
        </TactileButton>
      </MotionSection>

      {/* Cartes d'action rapide */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4 tracking-tight">
          Services et fonctionnalités disponibles
        </h2>
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Carte 1 : Prendre un rendez-vous */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/prendre-rdv"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Prendre un rendez-vous
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Choisissez un praticien, consultez ses créneaux disponibles en temps réel et réservez votre consultation.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Réserver un créneau</span>
                  <svg
                    className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </InteractiveCard>
          </StaggerItem>

          {/* Carte 2 : Mes rendez-vous */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/mes-rendez-vous"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Mes rendez-vous
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Suivez vos prochains rendez-vous confirmés, votre historique ou annulez une réservation si besoin.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Consulter mes rendez-vous</span>
                  <svg
                    className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </InteractiveCard>
          </StaggerItem>

          {/* Carte 3 : Mes Consultations & Ordonnances */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/mes-consultations"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Mes Ordonnances &amp; Consultations
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Retrouvez l&apos;historique de vos consultations médicales et imprimez vos ordonnances.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Voir mes ordonnances</span>
                  <svg
                    className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </InteractiveCard>
          </StaggerItem>

          {/* Carte 4 : Mon Dossier Médical */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/dossier-patient"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Mon Dossier Médical
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Consultez et modifiez vos antécédents, vos allergies connues et vos coordonnées personnelles.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Accéder à mon dossier</span>
                  <svg
                    className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </InteractiveCard>
          </StaggerItem>

          {/* Carte 5 : Annuaire des Médecins */}
          <StaggerItem className="md:col-span-2">
            <InteractiveCard>
              <Link
                to="/annuaire-medecins"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                      Annuaire des Médecins
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                      Découvrez la liste des praticiens, consultez leurs tarifs et trouvez un médecin spécialiste selon vos besoins.
                    </p>
                  </div>
                </div>
                <div className="flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700 shrink-0">
                  <span>Explorer l’annuaire</span>
                  <svg
                    className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </InteractiveCard>
          </StaggerItem>
        </StaggerList>
      </div>
    </div>
  );
}
