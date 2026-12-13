// Tableau de bord de l'espace Secrétariat avec accès rapides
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

export default function EspaceSecretaire() {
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
      : 'Secrétariat Médical';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 w-full">
      {/* Bandeau de bienvenue */}
      <MotionSection className="clinical-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center space-x-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 border border-teal-200/80 flex items-center justify-center font-bold text-xl shrink-0">
            {utilisateur?.prenom?.[0] || 'S'}
            {utilisateur?.nom?.[0] || 'M'}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                Bienvenue, {nomComplet}
              </h1>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                Secrétaire
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Courriel : <span className="font-medium text-slate-700">{utilisateur?.email}</span>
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

      {/* Cartes d'actions du secrétariat */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4 tracking-tight">
          Administration et gestion de la clinique
        </h2>
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Carte 0 : Agenda du Cabinet & File d'Attente */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/agenda"
                className="group clinical-card clinical-card-hover rounded-2xl border-teal-200/90 p-6 flex flex-col justify-between h-full bg-gradient-to-br from-white to-teal-50/30"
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
                    Agenda &amp; File d&apos;Attente
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Pilotez l&apos;accueil du jour, signalez l&apos;arrivée des patients et suivez la file d&apos;attente en direct.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Ouvrir l&apos;agenda du jour</span>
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
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Nouveau Rendez-vous
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Réservez un créneau pour un patient sur place ou par téléphone auprès d’un praticien.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Planifier un rendez-vous</span>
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

          {/* Carte 2 : Suivi des Rendez-vous */}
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
                    Gestion des Rendez-vous
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Visualisez l’ensemble des rendez-vous de la clinique et gérez les annulations.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Voir les rendez-vous</span>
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

          {/* Carte 3 : Disponibilités des Médecins */}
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
                    Disponibilités des Médecins
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Paramétrez les plages horaires, les congés des praticiens et vérifiez les créneaux libres en direct.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Gérer les plannings</span>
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

          {/* Carte 4 : Annuaire des Médecins */}
          <StaggerItem>
            <InteractiveCard className="h-full">
              <Link
                to="/annuaire-medecins"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Annuaire &amp; Gestion des Médecins
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Consultez l&apos;annuaire, inscrivez de nouveaux praticiens et modifiez leurs informations.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Gérer les praticiens</span>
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

          {/* Carte 5 : Consultations & Ordonnances */}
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
                    Consultez l&apos;historique des consultations clôturées et imprimez les ordonnances pour les patients.
                  </p>
                </div>
                <div className="mt-5 flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700">
                  <span>Voir les ordonnances</span>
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

          {/* Carte 6 : Dossiers Patients */}
          <StaggerItem className="md:col-span-2 lg:col-span-3">
            <InteractiveCard>
              <Link
                to="/dossier-patient"
                className="group clinical-card clinical-card-hover rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                      Gestion des Dossiers Patients
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                      Recherchez les patients de l&apos;établissement par nom ou numéro de dossier, actualisez leurs coordonnées et fiches médicales.
                    </p>
                  </div>
                </div>
                <div className="flex items-center text-sm font-semibold text-teal-600 group-hover:text-teal-700 shrink-0">
                  <span>Rechercher un dossier</span>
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
