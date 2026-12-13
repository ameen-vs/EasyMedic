// Page de gestion et de consultation du Dossier Patient pour EasyMedic
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  TactileButton,
  AnimatedAlert,
} from '../components/MotionPrimitives';
import {
  SkeletonDossierCard,
  SkeletonPatientsTable,
} from '../components/SkeletonLoaders';

const URL_API_PATIENTS = 'http://localhost:5000/api/patients';

export default function DossierPatient() {
  const { utilisateur, jeton } = useAuth();
  const toast = useToast();
  const [parametresUrl, definirParametresUrl] = useSearchParams();

  const estPatient = utilisateur?.role === 'PATIENT';
  const estPersonnelMedical =
    utilisateur?.role === 'MEDECIN' ||
    utilisateur?.role === 'SECRETAIRE' ||
    utilisateur?.role === 'ADMIN';

  // États pour la liste des patients (vue médecin / secrétaire / admin)
  const [listePatients, definirListePatients] = useState([]);
  const [recherchePatient, definirRecherchePatient] = useState('');
  const [chargementListe, definirChargementListe] = useState(false);

  // États pour le dossier patient actif
  const [patientActif, definirPatientActif] = useState(null);
  const [chargementDossier, definirChargementDossier] = useState(false);
  const [modeEdition, definirModeEdition] = useState(false);
  const [enregistrementEnCours, definirEnregistrementEnCours] = useState(false);

  // Formulaire d'édition
  const [formulaireDossier, definirFormulaireDossier] = useState({
    nom: '',
    prenom: '',
    date_naissance: '',
    telephone: '',
    allergies: '',
    antecedents: '',
  });

  // Messages d'alerte et notifications
  const [messageSucces, definirMessageSucces] = useState('');
  const [messageErreur, definirMessageErreur] = useState('');

  // 1. Chargement de la liste des patients pour le personnel médical
  const chargerTousLesPatients = async (terme = '') => {
    definirChargementListe(true);
    definirMessageErreur('');
    try {
      const url = terme.trim()
        ? `${URL_API_PATIENTS}?recherche=${encodeURIComponent(terme.trim())}`
        : URL_API_PATIENTS;

      const reponse = await fetch(url, {
        headers: {
          Authorization: `Bearer ${jeton}`,
        },
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible de récupérer la liste des patients.');
      }

      definirListePatients(donnees.patients || []);
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirChargementListe(false);
    }
  };

  // 2. Chargement du dossier d'un patient spécifique
  const chargerDossierPatient = async (identifiant) => {
    definirChargementDossier(true);
    definirMessageErreur('');
    definirMessageSucces('');
    try {
      const url = estPatient
        ? `${URL_API_PATIENTS}/mon-profil`
        : `${URL_API_PATIENTS}/${identifiant}`;

      const reponse = await fetch(url, {
        headers: {
          Authorization: `Bearer ${jeton}`,
        },
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible de charger le dossier médical.');
      }

      const donneesPatient = donnees.patient;
      definirPatientActif(donneesPatient);

      // Formatage de la date de naissance pour l'input type="date"
      let dateFormatee = '';
      if (donneesPatient.date_naissance) {
        dateFormatee = donneesPatient.date_naissance.split('T')[0];
      }

      definirFormulaireDossier({
        nom: donneesPatient.nom || '',
        prenom: donneesPatient.prenom || '',
        date_naissance: dateFormatee,
        telephone: donneesPatient.telephone || '',
        allergies: donneesPatient.allergies || '',
        antecedents: donneesPatient.antecedents || '',
      });
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirChargementDossier(false);
    }
  };

  // Synchronisation initiale selon le rôle
  useEffect(() => {
    if (!jeton) return;

    if (estPatient) {
      chargerDossierPatient();
    } else if (estPersonnelMedical) {
      const idParam = parametresUrl.get('id');
      if (idParam) {
        chargerDossierPatient(idParam);
      }
      chargerTousLesPatients(recherchePatient);
    }
  }, [jeton, estPatient, estPersonnelMedical, parametresUrl.get('id')]);

  // Déclencheur avec debounce pour la recherche des patients
  useEffect(() => {
    if (!estPersonnelMedical) return;

    const temporisateur = setTimeout(() => {
      chargerTousLesPatients(recherchePatient);
    }, 300);

    return () => clearTimeout(temporisateur);
  }, [recherchePatient]);

  // Gestion de la sélection d'un patient par un médecin/secrétaire
  const selectionnerPatient = (idPatient) => {
    definirParametresUrl({ id: idPatient });
    definirModeEdition(false);
    chargerDossierPatient(idPatient);
  };

  // Revenir à la vue liste pour le médecin/secrétaire
  const retournerALaListe = () => {
    definirPatientActif(null);
    definirModeEdition(false);
    definirParametresUrl({});
  };

  // Enregistrement des modifications du dossier
  const gererSoumissionMiseAJour = async (evenement) => {
    evenement.preventDefault();
    if (!patientActif) return;

    definirEnregistrementEnCours(true);
    definirMessageErreur('');
    definirMessageSucces('');

    try {
      const reponse = await fetch(`${URL_API_PATIENTS}/${patientActif.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify(formulaireDossier),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || 'Échec de la mise à jour du dossier.');
      }

      definirPatientActif(donnees.patient);
      definirModeEdition(false);
      const msg = 'Dossier médical mis à jour avec succès.';
      definirMessageSucces(msg);
      toast.succes(msg, 'Dossier sauvegardé');

      if (estPersonnelMedical) {
        chargerTousLesPatients(recherchePatient);
      }
    } catch (erreur) {
      definirMessageErreur(erreur.message);
      toast.erreur(erreur.message, 'Sauvegarde impossible');
    } finally {
      definirEnregistrementEnCours(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      {/* Messages de statut animés */}
      <AnimatedAlert
        show={Boolean(messageSucces)}
        className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between"
      >
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-emerald-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span>{messageSucces}</span>
        </div>
        <button
          type="button"
          onClick={() => definirMessageSucces('')}
          aria-label="Fermer"
          className="text-emerald-700 hover:text-emerald-950 font-bold ml-4 cursor-pointer px-1"
        >
          &times;
        </button>
      </AnimatedAlert>

      <AnimatedAlert
        show={Boolean(messageErreur)}
        className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between"
      >
        <span>{messageErreur}</span>
        <button
          type="button"
          onClick={() => definirMessageErreur('')}
          aria-label="Fermer"
          className="text-rose-700 hover:text-rose-950 font-bold ml-4 cursor-pointer px-1"
        >
          &times;
        </button>
      </AnimatedAlert>

      {/* CAS 1 : Interface pour le PATIENT */}
      {estPatient && (
        <div className="space-y-6">
          <MotionSection className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 mb-2">
                Dossier Médical Personnel
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Mon Dossier Patient
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Consultez et tenez à jour vos antécédents, allergies et coordonnées de contact.
              </p>
            </div>

            {!modeEdition && patientActif && (
              <TactileButton
                type="button"
                onClick={() => definirModeEdition(true)}
                className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl font-semibold text-sm text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                  />
                </svg>
                Modifier mes informations
              </TactileButton>
            )}
          </MotionSection>

          {chargementDossier ? (
            <SkeletonDossierCard />
          ) : patientActif ? (
            <MotionSection delay={0.05} className="clinical-card rounded-2xl overflow-hidden">
              {/* En-tête de la fiche patient */}
              <div className="p-6 sm:p-8 bg-gradient-to-r from-teal-50/70 to-slate-50 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-2xl shadow-sm shrink-0">
                    {patientActif.prenom?.[0] || 'P'}
                    {patientActif.nom?.[0] || ''}
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                      {patientActif.prenom} {patientActif.nom}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Courriel de contact :{' '}
                      <span className="font-medium text-slate-700">{patientActif.email}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-white px-4 py-2.5 rounded-xl border border-teal-200 text-left sm:text-right shadow-xs">
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Numéro de dossier
                  </span>
                  <span className="font-mono text-sm sm:text-base font-bold text-teal-700">
                    {patientActif.numero_dossier}
                  </span>
                </div>
              </div>

              {/* Contenu du dossier : mode lecture ou édition */}
              {modeEdition ? (
                <form onSubmit={gererSoumissionMiseAJour} className="p-6 sm:p-8 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Prénom
                      </label>
                      <input
                        type="text"
                        required
                        value={formulaireDossier.prenom}
                        onChange={(e) =>
                          definirFormulaireDossier({ ...formulaireDossier, prenom: e.target.value })
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Nom
                      </label>
                      <input
                        type="text"
                        required
                        value={formulaireDossier.nom}
                        onChange={(e) =>
                          definirFormulaireDossier({ ...formulaireDossier, nom: e.target.value })
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Date de naissance
                      </label>
                      <input
                        type="date"
                        value={formulaireDossier.date_naissance}
                        onChange={(e) =>
                          definirFormulaireDossier({
                            ...formulaireDossier,
                            date_naissance: e.target.value,
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Numéro de téléphone
                      </label>
                      <input
                        type="tel"
                        value={formulaireDossier.telephone}
                        onChange={(e) =>
                          definirFormulaireDossier({
                            ...formulaireDossier,
                            telephone: e.target.value,
                          })
                        }
                        placeholder="06 12 34 56 78"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Allergies connues (médicaments, aliments, etc.)
                    </label>
                    <textarea
                      rows="3"
                      value={formulaireDossier.allergies}
                      onChange={(e) =>
                        definirFormulaireDossier({
                          ...formulaireDossier,
                          allergies: e.target.value,
                        })
                      }
                      placeholder="Ex : Pénicilline, arachides, acariens..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Antécédents médicaux et chirurgicaux
                    </label>
                    <textarea
                      rows="4"
                      value={formulaireDossier.antecedents}
                      onChange={(e) =>
                        definirFormulaireDossier({
                          ...formulaireDossier,
                          antecedents: e.target.value,
                        })
                      }
                      placeholder="Ex : Asthme dans l'enfance, hypertension artérielle, appendicectomie..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                    <TactileButton
                      type="button"
                      onClick={() => definirModeEdition(false)}
                      className="min-h-[42px] px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Annuler
                    </TactileButton>
                    <TactileButton
                      type="submit"
                      disabled={enregistrementEnCours}
                      className="min-h-[42px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {enregistrementEnCours ? 'Sauvegarde...' : 'Enregistrer les modifications'}
                    </TactileButton>
                  </div>
                </form>
              ) : (
                <div className="p-6 sm:p-8 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <span className="block text-xs font-medium text-slate-400">
                        Date de naissance
                      </span>
                      <span className="text-sm font-bold text-slate-800 mt-1 block">
                        {patientActif.date_naissance
                          ? new Date(patientActif.date_naissance).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })
                          : 'Non renseignée'}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <span className="block text-xs font-medium text-slate-400">Téléphone</span>
                      <span className="text-sm font-bold text-slate-800 mt-1 block">
                        {patientActif.telephone || 'Non communiqué'}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <span className="block text-xs font-medium text-slate-400">
                        Date d&apos;inscription
                      </span>
                      <span className="text-sm font-bold text-slate-800 mt-1 block">
                        {patientActif.date_creation
                          ? new Date(patientActif.date_creation).toLocaleDateString('fr-FR')
                          : 'Récemment'}
                      </span>
                    </div>
                  </div>

                  {/* Section Allergies */}
                  <div className="border border-slate-200 rounded-2xl p-5">
                    <div className="flex items-center space-x-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-bold">
                        !
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                        Allergies et intolérances
                      </h3>
                    </div>
                    {patientActif.allergies ? (
                      <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-100 text-sm text-slate-800 whitespace-pre-line">
                        {patientActif.allergies}
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-400 italic">
                        Aucune allergie connue signalée à ce jour.
                      </p>
                    )}
                  </div>

                  {/* Section Antécédents */}
                  <div className="border border-slate-200 rounded-2xl p-5">
                    <div className="flex items-center space-x-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center font-bold">
                        +
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                        Antécédents médicaux et chirurgicaux
                      </h3>
                    </div>
                    {patientActif.antecedents ? (
                      <div className="p-3.5 bg-teal-50/40 rounded-xl border border-teal-100 text-sm text-slate-800 whitespace-pre-line">
                        {patientActif.antecedents}
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-400 italic">
                        Aucun antécédent particulier mentionné.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </MotionSection>
          ) : null}
        </div>
      )}

      {/* CAS 2 : Interface pour le personnel médical */}
      {estPersonnelMedical && (
        <div className="space-y-6">
          {chargementDossier ? (
            <SkeletonDossierCard />
          ) : patientActif ? (
            <MotionSection className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <TactileButton
                    type="button"
                    onClick={retournerALaListe}
                    className="w-11 h-11 inline-flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer shrink-0"
                    title="Retourner à la liste des patients"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M10 19l-7-7m0 0l7-7m-7 7h18"
                      />
                    </svg>
                  </TactileButton>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                      Dossier de {patientActif.prenom} {patientActif.nom}
                    </h1>
                    <p className="text-xs text-slate-500">
                      Consultation et mise à jour du dossier médical patient.
                    </p>
                  </div>
                </div>

                {!modeEdition && (
                  <TactileButton
                    type="button"
                    onClick={() => definirModeEdition(true)}
                    className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl font-semibold text-sm text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                    Mettre à jour ce dossier
                  </TactileButton>
                )}
              </div>

              {/* Fiche patient */}
              <div className="clinical-card rounded-2xl overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-teal-50/70 to-slate-50 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
                      {patientActif.prenom?.[0] || 'P'}
                      {patientActif.nom?.[0] || ''}
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        {patientActif.prenom} {patientActif.nom}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                        <span>
                          Courriel :{' '}
                          <span className="font-medium text-slate-700">{patientActif.email}</span>
                        </span>
                        {patientActif.telephone && (
                          <span>
                            Tél :{' '}
                            <span className="font-medium text-slate-700">
                              {patientActif.telephone}
                            </span>
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white px-4 py-2 rounded-xl border border-teal-200 shadow-xs">
                    <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      N° Dossier
                    </span>
                    <span className="font-mono text-sm font-bold text-teal-700">
                      {patientActif.numero_dossier}
                    </span>
                  </div>
                </div>

                {modeEdition ? (
                  <form onSubmit={gererSoumissionMiseAJour} className="p-6 sm:p-8 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Prénom
                        </label>
                        <input
                          type="text"
                          required
                          value={formulaireDossier.prenom}
                          onChange={(e) =>
                            definirFormulaireDossier({
                              ...formulaireDossier,
                              prenom: e.target.value,
                            })
                          }
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Nom
                        </label>
                        <input
                          type="text"
                          required
                          value={formulaireDossier.nom}
                          onChange={(e) =>
                            definirFormulaireDossier({ ...formulaireDossier, nom: e.target.value })
                          }
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Date de naissance
                        </label>
                        <input
                          type="date"
                          value={formulaireDossier.date_naissance}
                          onChange={(e) =>
                            definirFormulaireDossier({
                              ...formulaireDossier,
                              date_naissance: e.target.value,
                            })
                          }
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Numéro de téléphone
                        </label>
                        <input
                          type="tel"
                          value={formulaireDossier.telephone}
                          onChange={(e) =>
                            definirFormulaireDossier({
                              ...formulaireDossier,
                              telephone: e.target.value,
                            })
                          }
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Allergies signalées
                      </label>
                      <textarea
                        rows="3"
                        value={formulaireDossier.allergies}
                        onChange={(e) =>
                          definirFormulaireDossier({
                            ...formulaireDossier,
                            allergies: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Antécédents médicaux
                      </label>
                      <textarea
                        rows="4"
                        value={formulaireDossier.antecedents}
                        onChange={(e) =>
                          definirFormulaireDossier({
                            ...formulaireDossier,
                            antecedents: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                      <TactileButton
                        type="button"
                        onClick={() => definirModeEdition(false)}
                        className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        Annuler
                      </TactileButton>
                      <TactileButton
                        type="submit"
                        disabled={enregistrementEnCours}
                        className="min-h-[42px] px-6 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {enregistrementEnCours ? 'Enregistrement...' : 'Valider les modifications'}
                      </TactileButton>
                    </div>
                  </form>
                ) : (
                  <div className="p-6 sm:p-8 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <span className="block text-xs font-medium text-slate-400">
                          Date de naissance
                        </span>
                        <span className="text-sm font-bold text-slate-800 mt-1 block">
                          {patientActif.date_naissance
                            ? new Date(patientActif.date_naissance).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })
                            : 'Non renseignée'}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <span className="block text-xs font-medium text-slate-400">Téléphone</span>
                        <span className="text-sm font-bold text-slate-800 mt-1 block">
                          {patientActif.telephone || 'Non renseigné'}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <span className="block text-xs font-medium text-slate-400">
                          Création du dossier
                        </span>
                        <span className="text-sm font-bold text-slate-800 mt-1 block">
                          {patientActif.date_creation
                            ? new Date(patientActif.date_creation).toLocaleDateString('fr-FR')
                            : 'Inconnue'}
                        </span>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-5">
                      <h3 className="font-bold text-slate-900 text-sm mb-2 flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                        <span>Allergies et contre-indications</span>
                      </h3>
                      {patientActif.allergies ? (
                        <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-100 text-sm text-slate-800 whitespace-pre-line">
                          {patientActif.allergies}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Aucune allergie répertoriée.</p>
                      )}
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-5">
                      <h3 className="font-bold text-slate-900 text-sm mb-2 flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block" />
                        <span>Antécédents médicaux</span>
                      </h3>
                      {patientActif.antecedents ? (
                        <div className="p-3 bg-teal-50/40 rounded-xl border border-teal-100 text-sm text-slate-800 whitespace-pre-line">
                          {patientActif.antecedents}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Aucun antécédent répertorié.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </MotionSection>
          ) : (
            /* Vue principale : Liste de recherche des dossiers patients */
            <div className="space-y-6">
              <MotionSection>
                <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 mb-2">
                  Espace Praticiens &amp; Secrétariat
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Gestion des Dossiers Patients
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Recherchez et accédez aux dossiers médicaux des patients de la clinique.
                </p>
              </MotionSection>

              {/* Barre de recherche */}
              <MotionSection delay={0.04} className="clinical-card rounded-2xl p-4 sm:p-6">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={recherchePatient}
                    onChange={(e) => definirRecherchePatient(e.target.value)}
                    placeholder="Rechercher par nom, prénom, n° dossier, email ou téléphone..."
                    className="w-full min-h-[46px] pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm bg-slate-50 focus:bg-white transition-colors"
                  />
                </div>
              </MotionSection>

              {/* Tableau / Cartes des patients */}
              {chargementListe ? (
                <SkeletonPatientsTable rows={5} />
              ) : listePatients.length === 0 ? (
                <MotionSection className="clinical-card rounded-2xl border-dashed border-slate-300 p-12 text-center">
                  <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                  <h2 className="font-bold text-slate-800">Aucun patient trouvé</h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                    Aucun patient ne correspond à votre critère de recherche.
                  </p>
                </MotionSection>
              ) : (
                <MotionSection delay={0.06} className="clinical-card rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700">
                      <thead className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-4">Patient</th>
                          <th className="px-6 py-4">N° Dossier</th>
                          <th className="px-6 py-4">Contact</th>
                          <th className="px-6 py-4">Date de naissance</th>
                          <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {listePatients.map((patient) => (
                          <tr
                            key={patient.id}
                            className="hover:bg-teal-50/40 transition-colors cursor-pointer"
                            onClick={() => selectionnerPatient(patient.id)}
                          >
                            <td className="px-6 py-4 font-semibold text-slate-900">
                              <div className="flex items-center space-x-3">
                                <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs shrink-0">
                                  {patient.prenom?.[0] || 'P'}
                                  {patient.nom?.[0] || ''}
                                </div>
                                <span className="whitespace-nowrap">
                                  {patient.prenom} {patient.nom}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-teal-800 border border-slate-200/70">
                                {patient.numero_dossier}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-600">
                              <div className="truncate max-w-[200px]">{patient.email}</div>
                              <div className="text-slate-400">
                                {patient.telephone || 'Non renseigné'}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                              {patient.date_naissance
                                ? new Date(patient.date_naissance).toLocaleDateString('fr-FR')
                                : 'Non renseignée'}
                            </td>
                            <td className="px-6 py-4 text-right whitespace-nowrap">
                              <TactileButton
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  selectionnerPatient(patient.id);
                                }}
                                className="min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors cursor-pointer"
                              >
                                Ouvrir le dossier
                              </TactileButton>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </MotionSection>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
