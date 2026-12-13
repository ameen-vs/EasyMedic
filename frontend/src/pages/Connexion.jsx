// Page de connexion utilisateur pour EasyMedic
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  AnimatedAlert,
  TactileButton,
} from '../components/MotionPrimitives';

export default function Connexion() {
  const navigateur = useNavigate();
  const { connexion, utilisateur } = useAuth();
  const toast = useToast();

  // États locaux du formulaire
  const [courriel, definirCourriel] = useState('');
  const [motDePasse, definirMotDePasse] = useState('');
  const [afficherMotDePasse, definirAfficherMotDePasse] = useState(false);
  const [chargement, definirChargement] = useState(false);
  const [messageErreur, definirMessageErreur] = useState('');

  // Fonction de redirection selon le rôle utilisateur
  const redirigerSelonRole = (role) => {
    switch (role) {
      case 'PATIENT':
        navigateur('/espace-patient', { replace: true });
        break;
      case 'MEDECIN':
        navigateur('/espace-medecin', { replace: true });
        break;
      case 'SECRETAIRE':
        navigateur('/espace-secretaire', { replace: true });
        break;
      default:
        navigateur('/', { replace: true });
    }
  };

  // Si l'utilisateur est déjà connecté, le rediriger directement
  useEffect(() => {
    if (utilisateur && utilisateur.role) {
      redirigerSelonRole(utilisateur.role);
    }
  }, [utilisateur]);

  // Traitement de la soumission du formulaire
  const gererSoumission = async (evenement) => {
    evenement.preventDefault();
    definirMessageErreur('');

    if (!courriel.trim() || !motDePasse) {
      definirMessageErreur('Veuillez renseigner votre adresse courriel et votre mot de passe.');
      return;
    }

    definirChargement(true);

    try {
      const utilisateurConnecte = await connexion(courriel.trim(), motDePasse);
      toast.succes(
        `Ravi de vous revoir, ${utilisateurConnecte.prenom || ''} !`,
        'Connexion réussie'
      );
      redirigerSelonRole(utilisateurConnecte.role);
    } catch (erreur) {
      const msg =
        erreur.message || 'Impossible de se connecter. Veuillez vérifier vos identifiants.';
      definirMessageErreur(msg);
      toast.erreur(msg, 'Connexion refusée');
    } finally {
      definirChargement(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 flex flex-col justify-center py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
      <MotionSection className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Logo et titre */}
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-600 text-white font-bold text-xl shadow-md mb-4">
          EM
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Connexion à EasyMedic
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Accédez à votre espace sécurisé en saisissant vos identifiants.
        </p>
      </MotionSection>

      <MotionSection delay={0.06} className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="clinical-card py-8 px-6 sm:px-10 rounded-2xl">
          {/* Notification d'erreur animée */}
          <AnimatedAlert
            show={Boolean(messageErreur)}
            className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start space-x-3 text-sm"
          >
            <svg
              className="w-5 h-5 text-rose-500 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>{messageErreur}</span>
          </AnimatedAlert>

          <form className="space-y-5" onSubmit={gererSoumission} noValidate>
            <div>
              <label
                htmlFor="courriel"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Adresse courriel
              </label>
              <input
                id="courriel"
                name="courriel"
                type="email"
                autoComplete="email"
                required
                value={courriel}
                onChange={(evenement) => {
                  definirCourriel(evenement.target.value);
                  if (messageErreur) definirMessageErreur('');
                }}
                placeholder="exemple@easymedic.fr"
                className="block w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="motDePasse"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="motDePasse"
                  name="motDePasse"
                  type={afficherMotDePasse ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={motDePasse}
                  onChange={(evenement) => {
                    definirMotDePasse(evenement.target.value);
                    if (messageErreur) definirMessageErreur('');
                  }}
                  placeholder="••••••••"
                  className="block w-full min-h-[44px] pl-3.5 pr-16 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
                <button
                  type="button"
                  onClick={() => definirAfficherMotDePasse((v) => !v)}
                  className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-slate-500 hover:text-teal-700 transition-colors cursor-pointer"
                >
                  {afficherMotDePasse ? 'Masquer' : 'Afficher'}
                </button>
              </div>
            </div>

            <div>
              <TactileButton
                type="submit"
                disabled={chargement}
                className="w-full min-h-[46px] flex items-center justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-xs text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {chargement ? 'Connexion en cours...' : 'Se connecter'}
              </TactileButton>
            </div>
          </form>

          {/* Lien vers l'inscription */}
          <div className="mt-6 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Nouveau patient ?{' '}
              <Link
                to="/inscription"
                className="font-semibold text-teal-600 hover:text-teal-700 transition-colors"
              >
                Créer un compte patient
              </Link>
            </p>
          </div>
        </div>
      </MotionSection>
    </div>
  );
}
