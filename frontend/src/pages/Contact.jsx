// Page de contact d'EasyMedic - Permet aux visiteurs et utilisateurs d'envoyer un message au cabinet
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  AnimatedAlert,
  TactileButton,
} from '../components/MotionPrimitives';

const URL_API_INFOS_CONTACT = 'http://localhost:5000/api/contact/infos';
const URL_API_CONTACT = 'http://localhost:5000/api/contact';

// Liste des sujets suggérés pour orienter la demande
const SUJETS_CONTACT = [
  "Demande d'information",
  'Problème de rendez-vous',
  'Partenariat',
  'Autre',
];

export default function Contact() {
  const { utilisateur } = useAuth();
  const toast = useToast();

  // Coordonnées publiques du cabinet (avec valeurs par défaut résilientes)
  const [coordonnees, definirCoordonnees] = useState({
    email: 'eeasymedic@gmail.com',
    telephone: '+212 5 22 00 11 22',
    adresse: '123 Boulevard Mohammed V, Quartier des Hôpitaux, Casablanca, Maroc',
    horaires: 'Du Lundi au Vendredi : 08h30 - 18h30 | Samedi : 09h00 - 13h00',
    fermeture: 'Dimanche et jours fériés',
  });

  // Données du formulaire
  const [formulaire, definirFormulaire] = useState({
    nom: '',
    email: '',
    sujet: "Demande d'information",
    message: '',
  });

  // États d'envoi et de retour d'information
  const [envoiEnCours, definirEnvoiEnCours] = useState(false);
  const [messageSucces, definirMessageSucces] = useState('');
  const [messageErreur, definirMessageErreur] = useState('');

  // Pré-remplissage avec les informations de l'utilisateur connecté s'il existe
  useEffect(() => {
    if (utilisateur) {
      definirFormulaire((precedent) => ({
        ...precedent,
        nom: precedent.nom || `${utilisateur.prenom || ''} ${utilisateur.nom || ''}`.trim(),
        email: precedent.email || utilisateur.email || '',
      }));
    }
  }, [utilisateur]);

  // Récupération des informations officielles depuis l'API backend
  useEffect(() => {
    const recupererInfosCabinet = async () => {
      try {
        const reponse = await fetch(URL_API_INFOS_CONTACT);
        if (reponse.ok) {
          const donnees = await reponse.json();
          definirCoordonnees((precedent) => ({
            ...precedent,
            ...donnees,
          }));
        }
      } catch (erreur) {
        console.warn('Utilisation des coordonnées locales du cabinet par défaut :', erreur);
      }
    };

    recupererInfosCabinet();
  }, []);

  // Gestion des changements dans les champs du formulaire
  const gererChangementChamp = (evenement) => {
    const { name, value } = evenement.target;
    definirFormulaire((precedent) => ({
      ...precedent,
      [name]: value,
    }));
    if (messageErreur) definirMessageErreur('');
  };

  // Soumission du formulaire
  const gererSoumission = async (evenement) => {
    evenement.preventDefault();
    definirMessageSucces('');
    definirMessageErreur('');

    // Validation locale préalable
    if (
      !formulaire.nom.trim() ||
      !formulaire.email.trim() ||
      !formulaire.sujet.trim() ||
      !formulaire.message.trim()
    ) {
      definirMessageErreur('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    definirEnvoiEnCours(true);

    try {
      const reponse = await fetch(URL_API_CONTACT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formulaire),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || "Une erreur est survenue lors de l'envoi du message.");
      }

      const msgSucces =
        donnees.message || 'Votre message a bien été envoyé au cabinet EasyMedic.';
      definirMessageSucces(msgSucces);
      toast.succes(msgSucces, 'Message envoyé');

      // Réinitialisation du message tout en conservant éventuellement les coordonnées
      definirFormulaire({
        nom: utilisateur ? `${utilisateur.prenom || ''} ${utilisateur.nom || ''}`.trim() : '',
        email: utilisateur ? utilisateur.email || '' : '',
        sujet: "Demande d'information",
        message: '',
      });
    } catch (erreur) {
      const msgErr =
        erreur.message ||
        'Impossible de joindre le serveur. Veuillez vérifier votre connexion ou réessayer plus tard.';
      definirMessageErreur(msgErr);
      toast.erreur(msgErr, "Erreur d'envoi");
    } finally {
      definirEnvoiEnCours(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* En-tête de la page */}
        <MotionSection className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
            Assistance &amp; Écoute
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Contactez le Cabinet <span className="text-teal-600">EasyMedic</span>
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Une question sur un praticien, une demande d&apos;assistance ou une proposition de partenariat ?
            Notre secrétariat médical vous répond dans les meilleurs délais.
          </p>
        </MotionSection>

        {/* Structure principale à 2 colonnes modernes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Colonne de gauche : Carte d'informations du cabinet */}
          <MotionSection
            delay={0.05}
            className="lg:col-span-5 bg-gradient-to-br from-teal-700 to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl space-y-8 relative overflow-hidden"
          >
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-teal-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -left-10 -top-10 w-40 h-40 bg-teal-400/20 rounded-full blur-xl pointer-events-none" />

            <div className="relative z-10 space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Coordonnées du Cabinet
              </h2>
              <p className="text-teal-100 text-sm leading-relaxed">
                Retrouvez toutes les coordonnées utiles pour nous contacter directement ou nous rendre visite au cabinet.
              </p>
            </div>

            <div className="relative z-10 space-y-6">
              {/* Adresse e-mail cliquable */}
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl text-teal-200 border border-white/10 shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-teal-200 font-semibold mb-1">
                    Courrier électronique
                  </div>
                  <a
                    href={`mailto:${coordonnees.email}`}
                    className="text-base font-semibold text-white hover:text-teal-200 underline underline-offset-4 transition-colors break-all"
                  >
                    {coordonnees.email}
                  </a>
                  <div className="text-xs text-teal-100/80 mt-1">
                    Réponse garantie sous 24 à 48 heures ouvrées
                  </div>
                </div>
              </div>

              {/* Téléphone */}
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl text-teal-200 border border-white/10 shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-teal-200 font-semibold mb-1">
                    Standard téléphonique
                  </div>
                  <a
                    href={`tel:${coordonnees.telephone.replace(/\s+/g, '')}`}
                    className="text-base font-semibold text-white hover:text-teal-200 transition-colors"
                  >
                    {coordonnees.telephone}
                  </a>
                  <div className="text-xs text-teal-100/80 mt-1">
                    Accueil téléphonique permanent en journée
                  </div>
                </div>
              </div>

              {/* Adresse physique */}
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl text-teal-200 border border-white/10 shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-teal-200 font-semibold mb-1">
                    Adresse physique
                  </div>
                  <p className="text-sm font-medium text-white leading-relaxed">
                    {coordonnees.adresse}
                  </p>
                  <div className="text-xs text-teal-100/80 mt-1">
                    Accès PMR &amp; parking réservé aux patients
                  </div>
                </div>
              </div>

              {/* Horaires d'accueil */}
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl text-teal-200 border border-white/10 shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-teal-200 font-semibold mb-1">
                    Horaires d&apos;accueil
                  </div>
                  <p className="text-sm font-medium text-white leading-relaxed">
                    {coordonnees.horaires}
                  </p>
                  <p className="text-xs text-teal-200/90 mt-1 italic">
                    Fermeture : {coordonnees.fermeture}
                  </p>
                </div>
              </div>
            </div>

            {/* Note d'information médicale */}
            <div className="relative z-10 bg-teal-800/60 border border-teal-500/30 rounded-2xl p-4 text-xs text-teal-100 leading-relaxed">
              <span className="font-bold text-white block mb-1">Note importante :</span>
              En cas d&apos;urgence médicale vitale, veuillez contacter immédiatement le SAMU (141) ou vous présenter au service des urgences le plus proche.
            </div>
          </MotionSection>

          {/* Colonne de droite : Formulaire de contact */}
          <MotionSection
            delay={0.1}
            className="lg:col-span-7 clinical-card rounded-3xl p-6 sm:p-10 space-y-6"
          >
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Envoyez-nous un message
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                Remplissez les informations ci-dessous. Les champs précédés d&apos;un astérisque (*) sont requis.
              </p>
            </div>

            {/* Bannières animées de confirmation ou d'erreur */}
            <AnimatedAlert
              show={Boolean(messageSucces)}
              className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-start space-x-3"
            >
              <svg
                className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              <div>
                <p className="font-semibold text-emerald-900">Message transmis avec succès !</p>
                <p className="mt-0.5">{messageSucces}</p>
              </div>
            </AnimatedAlert>

            <AnimatedAlert
              show={Boolean(messageErreur)}
              className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-sm flex items-start space-x-3"
            >
              <svg
                className="w-5 h-5 text-rose-600 mt-0.5 shrink-0"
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
              <div>
                <p className="font-semibold text-rose-900">Erreur lors de l&apos;envoi</p>
                <p className="mt-0.5">{messageErreur}</p>
              </div>
            </AnimatedAlert>

            <form onSubmit={gererSoumission} className="space-y-5" noValidate>
              {/* Nom complet */}
              <div>
                <label htmlFor="nom" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nom complet <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  id="nom"
                  name="nom"
                  value={formulaire.nom}
                  onChange={gererChangementChamp}
                  required
                  placeholder="Ex. Youssef El Amrani"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors text-slate-900 placeholder:text-slate-400 text-sm"
                />
              </div>

              {/* Adresse e-mail */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Adresse e-mail <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formulaire.email}
                  onChange={gererChangementChamp}
                  required
                  placeholder="Ex. youssef.elamrani@exemple.ma"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors text-slate-900 placeholder:text-slate-400 text-sm"
                />
              </div>

              {/* Sujet */}
              <div>
                <label htmlFor="sujet" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Sujet <span className="text-rose-500">*</span>
                </label>
                <select
                  id="sujet"
                  name="sujet"
                  value={formulaire.sujet}
                  onChange={gererChangementChamp}
                  required
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors text-slate-900 text-sm bg-white"
                >
                  {SUJETS_CONTACT.map((optionSujet) => (
                    <option key={optionSujet} value={optionSujet}>
                      {optionSujet}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="message" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows="5"
                  value={formulaire.message}
                  onChange={gererChangementChamp}
                  required
                  placeholder="Décrivez votre demande en quelques lignes..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors text-slate-900 placeholder:text-slate-400 text-sm resize-y"
                />
              </div>

              {/* Bouton d'envoi avec état de chargement */}
              <div className="pt-2">
                <TactileButton
                  type="submit"
                  disabled={envoiEnCours}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {envoiEnCours ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-3 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Envoi en cours...
                    </>
                  ) : (
                    <>
                      <span>Envoyer mon message</span>
                      <svg
                        className="ml-2 w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M14 5l7 7m0 0l-7 7m7-7H3"
                        />
                      </svg>
                    </>
                  )}
                </TactileButton>
              </div>
            </form>
          </MotionSection>
        </div>
      </div>
    </div>
  );
}
