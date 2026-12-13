// Composant racine et configuration du routage pour EasyMedic
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { FournisseurAuth } from './context/AuthContext';
import BarreNavigation from './components/BarreNavigation';
import RouteProtegee from './components/RouteProtegee';

// Pages
import Accueil from './pages/Accueil';
import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import EspacePatient from './pages/EspacePatient';
import EspaceMedecin from './pages/EspaceMedecin';
import EspaceSecretaire from './pages/EspaceSecretaire';
import AnnuaireMedecins from './pages/AnnuaireMedecins';
import DossierPatient from './pages/DossierPatient';
import Contact from './pages/Contact';
import GestionDisponibilites from './pages/GestionDisponibilites';
import PrendreRendezVous from './pages/PrendreRendezVous';
import MesRendezVous from './pages/MesRendezVous';
import AgendaCabinet from './pages/AgendaCabinet';
import SaisieConsultation from './pages/SaisieConsultation';
import ApercuOrdonnance from './pages/ApercuOrdonnance';
import MesConsultations from './pages/MesConsultations';

const ANNEE_EN_COURS = new Date().getFullYear();

export default function Application() {
  return (
    <FournisseurAuth>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 font-sans">
          {/* Barre de navigation globale */}
          <BarreNavigation />

          {/* Corps de l'application avec routage */}
          <main className="flex-1 flex flex-col">
            <Routes>
              {/* Route publique d'accueil */}
              <Route path="/" element={<Accueil />} />

              {/* Routes publiques d'authentification */}
              <Route path="/connexion" element={<Connexion />} />
              <Route path="/inscription" element={<Inscription />} />

              {/* Annuaire des médecins (accessible à tous) */}
              <Route path="/annuaire-medecins" element={<AnnuaireMedecins />} />

              {/* Page publique de contact */}
              <Route path="/contact" element={<Contact />} />

              {/* Dossiers patients (protégés) */}
              <Route
                path="/dossier-patient"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <DossierPatient />
                  </RouteProtegee>
                }
              />
              <Route
                path="/dossier-patient/:id"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <DossierPatient />
                  </RouteProtegee>
                }
              />

              {/* Routes protégées par rôle */}
              <Route
                path="/espace-patient"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT']}>
                    <EspacePatient />
                  </RouteProtegee>
                }
              />

              <Route
                path="/espace-medecin"
                element={
                  <RouteProtegee rolesAutorises={['MEDECIN']}>
                    <EspaceMedecin />
                  </RouteProtegee>
                }
              />

              <Route
                path="/espace-secretaire"
                element={
                  <RouteProtegee rolesAutorises={['SECRETAIRE']}>
                    <EspaceSecretaire />
                  </RouteProtegee>
                }
              />

              <Route
                path="/disponibilites"
                element={
                  <RouteProtegee rolesAutorises={['MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <GestionDisponibilites />
                  </RouteProtegee>
                }
              />

              <Route
                path="/prendre-rdv"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT', 'SECRETAIRE', 'ADMIN']}>
                    <PrendreRendezVous />
                  </RouteProtegee>
                }
              />

              <Route
                path="/mes-rendez-vous"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <MesRendezVous />
                  </RouteProtegee>
                }
              />

              <Route
                path="/agenda"
                element={
                  <RouteProtegee rolesAutorises={['MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <AgendaCabinet />
                  </RouteProtegee>
                }
              />

              <Route
                path="/consultations/nouvelle"
                element={
                  <RouteProtegee rolesAutorises={['MEDECIN', 'ADMIN']}>
                    <SaisieConsultation />
                  </RouteProtegee>
                }
              />

              <Route
                path="/consultations/nouvelle/:rdvId"
                element={
                  <RouteProtegee rolesAutorises={['MEDECIN', 'ADMIN']}>
                    <SaisieConsultation />
                  </RouteProtegee>
                }
              />

              <Route
                path="/ordonnance/:id"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <ApercuOrdonnance />
                  </RouteProtegee>
                }
              />

              <Route
                path="/mes-consultations"
                element={
                  <RouteProtegee rolesAutorises={['PATIENT', 'MEDECIN', 'SECRETAIRE', 'ADMIN']}>
                    <MesConsultations />
                  </RouteProtegee>
                }
              />

              {/* Redirection pour toute autre route inexistante */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Pied de page global */}
          <footer className="print:hidden bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-center sm:text-left">
                EasyMedic &copy; {ANNEE_EN_COURS} &mdash; Application de gestion des rendez-vous médicaux
              </p>
              <div className="flex items-center space-x-6">
                <Link to="/" className="text-slate-600 hover:text-teal-700 transition-colors">
                  Accueil
                </Link>
                <Link to="/annuaire-medecins" className="text-slate-600 hover:text-teal-700 transition-colors">
                  Annuaire des Médecins
                </Link>
                <Link to="/contact" className="text-slate-600 hover:text-teal-700 font-semibold transition-colors">
                  Contact
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </FournisseurAuth>
  );
}
