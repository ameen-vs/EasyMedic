// Composant de protection des routes selon l'état d'authentification et le rôle
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SkeletonBlock } from './SkeletonLoaders';

/**
 * Composant RouteProtegee
 * @param {Array<string>} rolesAutorises - Liste des rôles ayant l'autorisation d'accéder à la route
 * @param {React.ReactNode} children - Contenu protégé à afficher
 */
export default function RouteProtegee({ rolesAutorises = [], children }) {
  const { utilisateur, jeton, chargementInitial } = useAuth();
  const localisation = useLocation();

  // Affichage d'un squelette clinique pendant la synchronisation du profil
  if (chargementInitial) {
    return (
      <div
        className="max-w-5xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6"
        aria-busy="true"
        aria-label="Vérification de l’authentification"
      >
        <div className="clinical-card rounded-2xl p-6 sm:p-8 flex items-center gap-4">
          <SkeletonBlock className="w-14 h-14 rounded-2xl shrink-0" />
          <div className="space-y-2 flex-1">
            <SkeletonBlock className="h-5 w-56 max-w-full" />
            <SkeletonBlock className="h-3.5 w-72 max-w-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SkeletonBlock className="h-44 rounded-2xl" />
          <SkeletonBlock className="h-44 rounded-2xl" />
        </div>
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
