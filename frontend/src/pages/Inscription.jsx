// Page d'inscription pour les nouveaux patients d'EasyMedic
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Inscription() {
  const navigateur = useNavigate();
  const { inscription, utilisateur } = useAuth();

  // États du formulaire
  const [formulaire, definirFormulaire] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    date_naissance: '',
    mot_de_passe: '',
    confirmation_mot_de_passe: '',
  });

  const [chargement, definirChargement] = useState(false);
  const [messageErreur, definirMessageErreur] = useState('');

  // Redirection si déjà authentifié
  useEffect(() => {
    if (utilisateur) {
      navigateur('/espace-patient', { replace: true });
    }
  }, [utilisateur]);

  // Gestion des changements dans les champs du formulaire
  const gererChangement = (evenement) => {
    const { name, value } = evenement.target;
    definirFormulaire((precedent) => ({
      ...precedent,
      [name]: value,
    }));
  };

  // Soumission du formulaire d'inscription
  const gererSoumission = async (evenement) => {
    evenement.preventDefault();
    definirMessageErreur('');

    // Validations locales en français
    if (
      !formulaire.nom.trim() ||
      !formulaire.prenom.trim() ||
      !formulaire.email.trim() ||
      !formulaire.mot_de_passe
    ) {
      definirMessageErreur('Veuillez renseigner tous les champs obligatoires.');
      return;
    }

    if (formulaire.mot_de_passe.length < 6) {
      definirMessageErreur('Le mot de passe doit comporter au moins 6 caractères.');
      return;
    }

    if (formulaire.mot_de_passe !== formulaire.confirmation_mot_de_passe) {
      definirMessageErreur('Les deux mots de passe saisis ne correspondent pas.');
      return;
    }

    definirChargement(true);

    try {
      await inscription({
        nom: formulaire.nom.trim(),
        prenom: formulaire.prenom.trim(),
        email: formulaire.email.trim(),
        telephone: formulaire.telephone.trim() || null,
        date_naissance: formulaire.date_naissance || null,
        mot_de_passe: formulaire.mot_de_passe,
      });

      navigateur('/espace-patient', { replace: true });
    } catch (erreur) {
      definirMessageErreur(
        erreur.message || 'Une erreur est survenue lors de la création de votre compte.'
      );
    } finally {
      definirChargement(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-600 text-white font-bold text-2xl shadow-md mb-4">
          EM
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Créer un compte patient
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Inscrivez-vous pour planifier et suivre vos rendez-vous médicaux en toute simplicité.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10">
          {/* Notification d'erreur */}
          {messageErreur && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start space-x-3 text-sm">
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
            </div>
          )}

          <form className="space-y-4" onSubmit={gererSoumission}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="nom"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Nom <span className="text-rose-500">*</span>
                </label>
                <input
                  id="nom"
                  name="nom"
                  type="text"
                  required
                  value={formulaire.nom}
                  onChange={gererChangement}
                  placeholder="Dupont"
                  className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="prenom"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Prénom <span className="text-rose-500">*</span>
                </label>
                <input
                  id="prenom"
                  name="prenom"
                  type="text"
                  required
                  value={formulaire.prenom}
                  onChange={gererChangement}
                  placeholder="Claire"
                  className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Adresse courriel <span className="text-rose-500">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formulaire.email}
                onChange={gererChangement}
                placeholder="claire.dupont@exemple.fr"
                className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="telephone"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Téléphone
                </label>
                <input
                  id="telephone"
                  name="telephone"
                  type="tel"
                  value={formulaire.telephone}
                  onChange={gererChangement}
                  placeholder="06 12 34 56 78"
                  className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="date_naissance"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Date de naissance
                </label>
                <input
                  id="date_naissance"
                  name="date_naissance"
                  type="date"
                  value={formulaire.date_naissance}
                  onChange={gererChangement}
                  className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="mot_de_passe"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Mot de passe <span className="text-rose-500">*</span>
                </label>
                <input
                  id="mot_de_passe"
                  name="mot_de_passe"
                  type="password"
                  required
                  value={formulaire.mot_de_passe}
                  onChange={gererChangement}
                  placeholder="••••••••"
                  className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmation_mot_de_passe"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Confirmer mot de passe <span className="text-rose-500">*</span>
                </label>
                <input
                  id="confirmation_mot_de_passe"
                  name="confirmation_mot_de_passe"
                  type="password"
                  required
                  value={formulaire.confirmation_mot_de_passe}
                  onChange={gererChangement}
                  placeholder="••••••••"
                  className="block w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-colors"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={chargement}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-xs text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {chargement ? 'Création du compte...' : 'Créer mon compte'}
              </button>
            </div>
          </form>

          {/* Lien de retour vers la connexion */}
          <div className="mt-6 pt-6 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-600">
              Vous possédez déjà un compte ?{' '}
              <Link
                to="/connexion"
                className="font-medium text-teal-600 hover:text-teal-700 transition-colors"
              >
                Se connecter
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
