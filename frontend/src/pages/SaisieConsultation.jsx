// Page de saisie d'une consultation médicale et d'édition d'ordonnance
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  TactileButton,
  AnimatedAlert,
  EASING_CLINICAL,
} from '../components/MotionPrimitives';
import { SkeletonBlock } from '../components/SkeletonLoaders';

const URL_API_RDV = 'http://localhost:5000/api/rendez-vous';
const URL_API_PATIENTS = 'http://localhost:5000/api/patients';
const URL_API_CONSULTATIONS = 'http://localhost:5000/api/consultations';

const STATUTS_ACTIFS = ['EN_COURS', 'EN_SALLE', 'CONFIRME', 'EN_ATTENTE'];

let compteurLigneMed = 0;

const creerLigneMedicamentVide = () => {
  compteurLigneMed += 1;
  return {
    _cle: `med-${compteurLigneMed}-${Date.now()}`,
    medicament: '',
    posologie: '',
    frequence: '',
    duree: '',
  };
};

export default function SaisieConsultation() {
  const { rdvId } = useParams();
  const navigateur = useNavigate();
  const { jeton } = useAuth();
  const toast = useToast();

  const [rendezVousActifs, definirRendezVousActifs] = useState([]);
  const [chargementRdv, definirChargementRdv] = useState(true);
  const [rdvSelectionneId, definirRdvSelectionneId] = useState(rdvId ? String(rdvId) : '');

  const [dossierPatient, definirDossierPatient] = useState(null);
  const [chargementPatient, definirChargementPatient] = useState(false);

  const [diagnostic, definirDiagnostic] = useState('');
  const [observations, definirObservations] = useState('');
  const [medicaments, definirMedicaments] = useState(() => [creerLigneMedicamentVide()]);
  const [recommandations, definirRecommandations] = useState('');

  const [soumissionEnCours, definirSoumissionEnCours] = useState(false);
  const [messageErreur, definirMessageErreur] = useState('');

  // Chargement des rendez-vous actifs du praticien
  useEffect(() => {
    if (!jeton) return;

    const chargerRendezVous = async () => {
      definirChargementRdv(true);
      definirMessageErreur('');
      try {
        const reponse = await fetch(URL_API_RDV, {
          headers: {
            Authorization: `Bearer ${jeton}`,
          },
        });
        const donnees = await reponse.json();
        if (!reponse.ok) {
          throw new Error(donnees.message || 'Impossible de charger les rendez-vous.');
        }

        const actifs = (donnees.rendez_vous || []).filter((rdv) =>
          STATUTS_ACTIFS.includes(rdv.statut)
        );
        definirRendezVousActifs(actifs);

        if (rdvId) {
          definirRdvSelectionneId(String(rdvId));
        } else if (actifs.length > 0) {
          const prioritaire =
            actifs.find((item) => item.statut === 'EN_COURS') ||
            actifs.find((item) => item.statut === 'EN_SALLE') ||
            actifs[0];
          definirRdvSelectionneId(String(prioritaire.id));
        }
      } catch (erreur) {
        definirMessageErreur(erreur.message);
      } finally {
        definirChargementRdv(false);
      }
    };

    chargerRendezVous();
  }, [jeton, rdvId]);

  const rendezVousSelectionne = useMemo(
    () =>
      rendezVousActifs.find((rdv) => String(rdv.id) === String(rdvSelectionneId)) || null,
    [rendezVousActifs, rdvSelectionneId]
  );

  // Chargement de la fiche clinique du patient (allergies, groupe sanguin)
  useEffect(() => {
    if (!jeton || !rendezVousSelectionne?.patient_numero_dossier) {
      definirDossierPatient(null);
      return;
    }

    const chargerFichePatient = async () => {
      definirChargementPatient(true);
      try {
        const reponse = await fetch(
          `${URL_API_PATIENTS}?recherche=${encodeURIComponent(
            rendezVousSelectionne.patient_numero_dossier
          )}`,
          {
            headers: {
              Authorization: `Bearer ${jeton}`,
            },
          }
        );
        if (!reponse.ok) {
          definirDossierPatient(null);
          return;
        }
        const donnees = await reponse.json();
        const patientTrouve = (donnees.patients || []).find(
          (p) => p.id === rendezVousSelectionne.patient_id
        );
        definirDossierPatient(patientTrouve || null);
      } catch {
        definirDossierPatient(null);
      } finally {
        definirChargementPatient(false);
      }
    };

    chargerFichePatient();
  }, [jeton, rendezVousSelectionne]);

  const ajouterLigneMedicament = () => {
    definirMedicaments((precedent) => [...precedent, creerLigneMedicamentVide()]);
  };

  const supprimerLigneMedicament = (indexASupprimer) => {
    definirMedicaments((precedent) => {
      if (precedent.length <= 1) {
        return [creerLigneMedicamentVide()];
      }
      return precedent.filter((_, index) => index !== indexASupprimer);
    });
  };

  const modifierLigneMedicament = (indexCible, champ, valeur) => {
    definirMedicaments((precedent) =>
      precedent.map((ligne, index) =>
        index === indexCible ? { ...ligne, [champ]: valeur } : ligne
      )
    );
  };

  const gererSoumission = async (evenement) => {
    evenement.preventDefault();
    definirMessageErreur('');

    if (!rdvSelectionneId) {
      definirMessageErreur('Veuillez sélectionner un rendez-vous actif.');
      return;
    }

    if (!diagnostic.trim()) {
      definirMessageErreur('Veuillez saisir le diagnostic médical.');
      return;
    }

    definirSoumissionEnCours(true);
    try {
      const payloadMedicaments = medicaments.map(({ medicament, posologie, frequence, duree }) => ({
        medicament,
        posologie,
        frequence,
        duree,
      }));

      const reponse = await fetch(URL_API_CONSULTATIONS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify({
          rendez_vous_id: Number(rdvSelectionneId),
          diagnostic: diagnostic.trim(),
          observations: observations.trim(),
          medicaments: payloadMedicaments,
          recommandations: recommandations.trim(),
        }),
      });

      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || "Erreur lors de l'enregistrement de la consultation.");
      }

      const msgSucces =
        donnees.message || 'Consultation enregistrée et rendez-vous clôturé avec succès.';
      toast.succes(msgSucces, 'Ordonnance générée');

      navigateur(`/ordonnance/${donnees.consultation_id}`, {
        replace: true,
        state: {
          messageSucces: msgSucces,
        },
      });
    } catch (erreur) {
      definirMessageErreur(erreur.message);
      toast.erreur(erreur.message, 'Enregistrement impossible');
    } finally {
      definirSoumissionEnCours(false);
    }
  };

  const allergiesPatient = dossierPatient?.allergies?.trim();
  const groupeSanguinPatient = dossierPatient?.groupe_sanguin?.trim();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 w-full">
      {/* En-tête */}
      <MotionSection className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Nouvelle Consultation &amp; Ordonnance
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enregistrez le compte-rendu médical, prescrivez le traitement et clôturez le rendez-vous.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/agenda"
            className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            Retour à l&apos;agenda
          </Link>
          <Link
            to="/mes-consultations"
            className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 border border-teal-200 hover:bg-teal-100 transition-colors"
          >
            Historique
          </Link>
        </div>
      </MotionSection>

      <AnimatedAlert
        show={Boolean(messageErreur)}
        className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm font-medium"
      >
        {messageErreur}
      </AnimatedAlert>

      {/* Sélection du rendez-vous actif */}
      <MotionSection delay={0.04} className="clinical-card rounded-2xl p-6 space-y-4">
        <label
          htmlFor="selecteur-rdv-consultation"
          className="block text-sm font-bold text-slate-800"
        >
          Rendez-vous concerné
        </label>

        {chargementRdv ? (
          <SkeletonBlock className="h-11 w-full" />
        ) : rendezVousActifs.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
            Aucun rendez-vous actif (confirmé, en salle d&apos;attente ou en cours) disponible pour le moment.
          </div>
        ) : (
          <select
            id="selecteur-rdv-consultation"
            value={rdvSelectionneId}
            onChange={(evenement) => definirRdvSelectionneId(evenement.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">-- Sélectionnez un rendez-vous --</option>
            {rendezVousActifs.map((rdv) => (
              <option key={rdv.id} value={rdv.id}>
                {rdv.date_rdv} à {rdv.heure_debut} — {rdv.patient_prenom} {rdv.patient_nom} (
                {rdv.patient_numero_dossier}) [{rdv.statut}]
              </option>
            ))}
          </select>
        )}
      </MotionSection>

      {/* Encart de synthèse clinique du patient */}
      {rendezVousSelectionne && (
        <MotionSection delay={0.06} className="clinical-card rounded-2xl border-teal-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Synthèse clinique du patient
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                {rendezVousSelectionne.patient_prenom} {rendezVousSelectionne.patient_nom}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-mono font-semibold border border-slate-200">
                Dossier : {rendezVousSelectionne.patient_numero_dossier}
              </span>
              {groupeSanguinPatient && (
                <span className="px-3 py-1 rounded-lg bg-rose-50 text-rose-800 text-xs font-bold border border-rose-200">
                  Groupe sanguin : {groupeSanguinPatient}
                </span>
              )}
            </div>
          </div>

          {chargementPatient ? (
            <SkeletonBlock className="h-14 w-full" />
          ) : allergiesPatient ? (
            <div className="bg-rose-50 border-l-4 border-rose-600 rounded-xl p-4 flex items-start gap-3">
              <svg
                className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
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
                <p className="text-sm font-bold text-rose-900">
                  Alerte Allergies Connues
                </p>
                <p className="text-sm text-rose-800 mt-0.5">{allergiesPatient}</p>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs font-medium text-amber-800">
              Aucune allergie signalée dans le dossier patient. Vérifiez toujours auprès du patient avant de prescrire.
            </div>
          )}
        </MotionSection>
      )}

      {/* Formulaire médical et constructeur dynamique d'ordonnance */}
      <MotionSection delay={0.08}>
        <form
          onSubmit={gererSoumission}
          className="clinical-card rounded-2xl p-6 space-y-6"
          noValidate
        >
          <div>
            <label
              htmlFor="champ-diagnostic"
              className="block text-sm font-bold text-slate-800 mb-1.5"
            >
              Diagnostic médical <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="champ-diagnostic"
              rows={3}
              required
              value={diagnostic}
              onChange={(evenement) => {
                definirDiagnostic(evenement.target.value);
                if (messageErreur) definirMessageErreur('');
              }}
              placeholder="Ex. : Rhinopharyngite aiguë non compliquée..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>

          <div>
            <label
              htmlFor="champ-observations"
              className="block text-sm font-bold text-slate-800 mb-1.5"
            >
              Observations cliniques
            </label>
            <textarea
              id="champ-observations"
              rows={3}
              value={observations}
              onChange={(evenement) => definirObservations(evenement.target.value)}
              placeholder="Constantes vitales, examen physique, antécédents pertinents..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>

          {/* Constructeur dynamique d'ordonnance */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Prescription médicamenteuse (Ordonnance)
                </h3>
                <p className="text-xs text-slate-500">
                  Ajoutez chaque médicament avec sa posologie, sa fréquence et sa durée de traitement.
                </p>
              </div>
              <TactileButton
                type="button"
                onClick={ajouterLigneMedicament}
                className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors cursor-pointer self-start sm:self-auto"
              >
                + Ajouter un médicament
              </TactileButton>
            </div>

            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {medicaments.map((ligne, index) => (
                  <motion.div
                    key={ligne._cle}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EASING_CLINICAL }}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 items-end"
                  >
                    <div className="md:col-span-4">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Médicament *
                      </label>
                      <input
                        type="text"
                        value={ligne.medicament}
                        onChange={(evenement) =>
                          modifierLigneMedicament(index, 'medicament', evenement.target.value)
                        }
                        placeholder="Ex. : Paracétamol 1000 mg"
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Posologie / Dosage
                      </label>
                      <input
                        type="text"
                        value={ligne.posologie}
                        onChange={(evenement) =>
                          modifierLigneMedicament(index, 'posologie', evenement.target.value)
                        }
                        placeholder="Ex. : 1 comprimé"
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Fréquence
                      </label>
                      <input
                        type="text"
                        value={ligne.frequence}
                        onChange={(evenement) =>
                          modifierLigneMedicament(index, 'frequence', evenement.target.value)
                        }
                        placeholder="Ex. : 3 fois/jour"
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Durée
                      </label>
                      <input
                        type="text"
                        value={ligne.duree}
                        onChange={(evenement) =>
                          modifierLigneMedicament(index, 'duree', evenement.target.value)
                        }
                        placeholder="Ex. : 5 jours"
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div className="md:col-span-1 flex justify-end">
                      <TactileButton
                        type="button"
                        onClick={() => supprimerLigneMedicament(index)}
                        title="Supprimer cette ligne"
                        className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                      >
                        Retirer
                      </TactileButton>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div>
            <label
              htmlFor="champ-recommandations"
              className="block text-sm font-bold text-slate-800 mb-1.5"
            >
              Recommandations / Examens complémentaires
            </label>
            <textarea
              id="champ-recommandations"
              rows={2}
              value={recommandations}
              onChange={(evenement) => definirRecommandations(evenement.target.value)}
              placeholder="Repos, bilan sanguin, contrôle dans 7 jours..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
            <Link
              to="/agenda"
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 text-center transition-colors"
            >
              Annuler
            </Link>
            <TactileButton
              type="submit"
              disabled={soumissionEnCours || !rdvSelectionneId}
              className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {soumissionEnCours
                ? 'Enregistrement en cours...'
                : "Enregistrer la consultation et éditer l'ordonnance"}
            </TactileButton>
          </div>
        </form>
      </MotionSection>
    </div>
  );
}
