// Tableau de bord de l'espace Médecin avec accès rapides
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

export default function EspaceMedecin() {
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
      ? `Dr. ${utilisateur.prenom} ${utilisateur.nom}`
      : 'Docteur';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 w-full">
      {/* Bandeau de bienvenue */}
      <MotionSection className="clinical-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center space-x-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 border border-teal-200/80 flex items-center justify-center font-bold text-xl shrink-0">
            {utilisateur?.prenom?.[0] || 'D'}
            {utilisateur?.nom?.[0] || 'R'}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                Bienvenue, {nomComplet}
              </h1>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                Médecin
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Courriel : <span className="font-medium text-slate-700">{utilisateur?.email}</span>
              </span>
              {utilisateur?.specialite && (
                <span>
                  Spécialité :{' '}
                  <span className="font-semibold text-teal-700">{utilisateur.specialite}</span>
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

      {/* Cartes d'actions rapides */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4 tracking-tight">
          Outils professionnels
        </h2>
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Carte 0 : Agenda du Cabinet & File d'Attente */}
          <StaggerItem className="md:col-span-2">
            <InteractiveCard>
              <Link
                to="/agenda"
                className="group clinical-card clinical-card-hover rounded-2xl border-teal-200/90 p-6 flex flex-col justify-between bg-gradient-to-br from-white to-teal-50/30"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center mb-4 group-hover:bg-teal-700 transition-colors shadow-xs">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Agenda du Jour &amp; File d&apos;Attente en Direct
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Suivez vos consultations du jour, appelez le patient suivant depuis la salle d&apos;attente et clôturez vos visites en un clic.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Accéder à mon agenda du jour</span>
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

          {/* Carte 1 : Mes Rendez-vous */}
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
                    Mes Rendez-vous
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Consultez la liste de vos consultations programmées avec les coordonnées et motifs des patients.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Voir mes rendez-vous</span>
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

          {/* Carte 2 : Gestion des Disponibilités */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/disponibilites"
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
                    Mes Disponibilités
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Configurez vos horaires hebdomadaires d’ouverture, vos congés et visualisez vos créneaux libres.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Gérer mon planning</span>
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

          {/* Carte 3 : Consultations & Ordonnances */}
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
                    Consultations &amp; Ordonnances
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Rédigez vos comptes-rendus de consultation, prescrivez des ordonnances et imprimez-les en PDF.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Accéder aux ordonnances</span>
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

          {/* Carte 4 : Dossiers Médicaux Patients */}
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
                    Dossiers Médicaux Patients
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Recherchez parmi la patientèle, consultez leurs antécédents, allergies et mettez à jour leurs dossiers de soins.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Consulter les dossiers</span>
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
                      Consultez l&apos;annuaire des praticiens de la clinique et modifiez vos propres paramètres (tarif, durée de consultation).
                    </p>
                  </div>
                </div>
                <div className="flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700 shrink-0">
                  <span>Voir l’annuaire</span>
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
