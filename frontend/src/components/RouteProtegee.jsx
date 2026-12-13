// Composant de protection des routes selon l'état d'authentification et le rôle
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Composant RouteProtegee
 * @param {Array<string>} rolesAutorises - Liste des rôles ayant l'autorisation d'accéder à la route
 * @param {React.ReactNode} children - Contenu protégé à afficher
 */
export default function RouteProtegee({ rolesAutorises = [], children }) {
  const { utilisateur, jeton, chargementInitial } = useAuth();
  const localisation = useLocation();

  // Affichage d'un écran d'attente pendant la synchronisation du profil
  if (chargementInitial) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-600 font-medium text-sm">
          Vérification de l’authentification en cours...
        </p>
      </div>
    );
  }

  // Redirection vers la page de connexion si l'utilisateur n'est pas authentifié
  if (!utilisateur || !jeton) {
    return <Navigate to="/connexion" state={{ provenance: localisation }} replace />;
  }

  // Vérification de l'autorisation selon le rôle de l'utilisateur
  if (rolesAutorises.length > 0 && !rolesAutorises.includes(utilisateur.role)) {
    // Redirection vers l'espace propre au rôle de l'utilisateur
    if (utilisateur.role === 'PATIENT') {
      return <Navigate to="/espace-patient" replace />;
    }
    if (utilisateur.role === 'MEDECIN') {
      return <Navigate to="/espace-medecin" replace />;
    }
    if (utilisateur.role === 'SECRETAIRE') {
      return <Navigate to="/espace-secretaire" replace />;
    }
    return <Navigate to="/" replace />;
  }

  // L'utilisateur est authentifié et possède le rôle requis
  return children;
}
