// Barre de navigation principale pour EasyMedic
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function BarreNavigation() {
  const { utilisateur, estAuthentifie, deconnexion } = useAuth();
  const navigateur = useNavigate();
  const emplacement = useLocation();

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
    deconnexion();
    navigateur('/connexion');
  };

  const estLienActif = (chemin) => emplacement.pathname === chemin;

  return (
    <header className="print:hidden bg-white border-b border-slate-200 shadow-xs sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Marque et Logo */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-xl shadow-xs group-hover:bg-teal-700 transition-colors">
            EM
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-slate-900 block leading-tight">
              EasyMedic
            </span>
            <span className="text-xs text-slate-500 block leading-tight">
              Gestion médicale intelligente
            </span>
          </div>
        </Link>

        {/* Liens centraux */}
        <div className="hidden md:flex items-center space-x-1">
          <Link
            to="/annuaire-medecins"
            className={`text-sm font-medium px-3.5 py-2 rounded-xl transition-colors ${
              estLienActif('/annuaire-medecins')
                ? 'bg-teal-50 text-teal-700 font-semibold'
                : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
            }`}
          >
            Annuaire des Médecins
          </Link>

          {estAuthentifie &&
            (utilisateur?.role === 'MEDECIN' ||
              utilisateur?.role === 'SECRETAIRE' ||
              utilisateur?.role === 'ADMIN') && (
              <Link
                to="/agenda"
                className={`text-sm font-medium px-3.5 py-2 rounded-xl transition-colors ${
                  estLienActif('/agenda')
                    ? 'bg-teal-50 text-teal-700 font-semibold'
                    : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
                }`}
              >
                Agenda du Cabinet
              </Link>
            )}

          {estAuthentifie && (
            <Link
              to="/mes-consultations"
              className={`text-sm font-medium px-3.5 py-2 rounded-xl transition-colors ${
                estLienActif('/mes-consultations')
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
              }`}
            >
              Ordonnances
            </Link>
          )}

          {estAuthentifie && (
            <Link
              to="/dossier-patient"
              className={`text-sm font-medium px-3.5 py-2 rounded-xl transition-colors ${
                estLienActif('/dossier-patient')
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
              }`}
            >
              {utilisateur?.role === 'PATIENT' ? 'Mon Dossier Médical' : 'Dossiers Patients'}
            </Link>
          )}

          <Link
            to="/contact"
            className={`text-sm font-medium px-3.5 py-2 rounded-xl transition-colors ${
              estLienActif('/contact')
                ? 'bg-teal-50 text-teal-700 font-semibold'
                : 'text-slate-600 hover:text-teal-700 hover:bg-slate-50'
            }`}
          >
            Contact
          </Link>
        </div>

        {/* Liens et boutons d'action utilisateur */}
        <nav className="flex items-center space-x-2 sm:space-x-3">
          {estAuthentifie && utilisateur ? (
            <div className="flex items-center space-x-2 sm:space-x-3">
              <Link
                to={obtenirLienEspace()}
                className={`text-sm font-medium px-3 py-1.5 rounded-xl transition-colors ${
                  estLienActif(obtenirLienEspace())
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-teal-700 hover:bg-slate-100'
                }`}
              >
                Mon Espace
              </Link>
              <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                {utilisateur.role}
              </span>
              <button
                type="button"
                onClick={gererDeconnexion}
                className="text-sm font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
              >
                Déconnexion
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link
                to="/connexion"
                className="text-sm font-medium text-slate-700 hover:text-teal-700 px-3.5 py-2 rounded-xl hover:bg-slate-100 transition-colors"
              >
                Connexion
              </Link>
              <Link
                to="/inscription"
                className="text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 px-3.5 py-2 rounded-xl shadow-xs transition-colors"
              >
                Créer un compte
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
