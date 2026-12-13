// Page de prise de rendez-vous médical avec sélection en direct des créneaux libres
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  TactileButton,
  AnimatedAlert,
  AnimatedModal,
} from '../components/MotionPrimitives';
import {
  SkeletonBlock,
  SkeletonSlotsGrid,
} from '../components/SkeletonLoaders';

const URL_API = 'http://localhost:5000/api';

const obtenirDateAujourdhui = () => {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
};

const formaterDateFr = (chaineDate) => {
  if (!chaineDate) return '';
  const parties = chaineDate.split('-');
  if (parties.length !== 3) return chaineDate;
  return `${parties[2]}/${parties[1]}/${parties[0]}`;
};

export default function PrendreRendezVous() {
  const { utilisateur, jeton } = useAuth();
  const toast = useToast();
  const [parametresUrl] = useSearchParams();
  const medecinIdInitial = parametresUrl.get('medecinId') || '';

  const estSecretaireOuAdmin =
    utilisateur?.role === 'SECRETAIRE' || utilisateur?.role === 'ADMIN';

  // Sélection du patient (pour SECRETAIRE / ADMIN)
  const [listePatients, definirListePatients] = useState([]);
  const [patientSelectionneId, definirPatientSelectionneId] = useState('');
  const [chargementPatients, definirChargementPatients] = useState(false);

  // Étape 1 : Choix du praticien
  const [listeMedecins, definirListeMedecins] = useState([]);
  const [specialiteFiltre, definirSpecialiteFiltre] = useState('');
  const [medecinSelectionneId, definirMedecinSelectionneId] = useState(medecinIdInitial);
  const [chargementMedecins, definirChargementMedecins] = useState(true);

  // Étape 2 : Choix de la date et du créneau libre
  const [dateRdv, definirDateRdv] = useState(obtenirDateAujourdhui());
  const [creneauxLibres, definirCreneauxLibres] = useState([]);
  const [creneauSelectionne, definirCreneauSelectionne] = useState(null);
  const [chargementCreneaux, definirChargementCreneaux] = useState(false);
  const [erreurCreneaux, definirErreurCreneaux] = useState('');

  // Étape 3 : Motif & Validation
  const [motif, definirMotif] = useState('');
  const [envoiEnCours, definirEnvoiEnCours] = useState(false);
  const [messageSucces, definirMessageSucces] = useState('');
  const [messageErreur, definirMessageErreur] = useState('');
  const [confirmationRdv, definirConfirmationRdv] = useState(null);

  // Chargement des patients si SECRETAIRE ou ADMIN
  useEffect(() => {
    if (!estSecretaireOuAdmin || !jeton) return;

    const chargerPatients = async () => {
      definirChargementPatients(true);
      try {
        const reponse = await fetch(`${URL_API}/patients`, {
          headers: {
            Authorization: `Bearer ${jeton}`,
          },
        });
        const donnees = await reponse.json();
        if (reponse.ok && Array.isArray(donnees.patients)) {
          definirListePatients(donnees.patients);
        }
      } catch {
        definirMessageErreur('Impossible de charger la liste des patients.');
      } finally {
        definirChargementPatients(false);
      }
    };

    chargerPatients();
  }, [estSecretaireOuAdmin, jeton]);

  // Chargement de la liste des médecins
  useEffect(() => {
    const chargerMedecins = async () => {
      definirChargementMedecins(true);
      try {
        const reponse = await fetch(`${URL_API}/medecins`);
        const donnees = await reponse.json();
        if (reponse.ok && Array.isArray(donnees.medecins)) {
          definirListeMedecins(donnees.medecins);
          if (medecinIdInitial) {
            const existe = donnees.medecins.some(
              (m) => String(m.id) === String(medecinIdInitial)
            );
            if (existe) {
              definirMedecinSelectionneId(String(medecinIdInitial));
            } else if (donnees.medecins.length > 0) {
              definirMedecinSelectionneId(String(donnees.medecins[0].id));
            }
          } else if (donnees.medecins.length > 0) {
            definirMedecinSelectionneId(String(donnees.medecins[0].id));
          }
        }
      } catch {
        definirMessageErreur('Impossible de charger la liste des praticiens.');
      } finally {
        definirChargementMedecins(false);
      }
    };

    chargerMedecins();
  }, [medecinIdInitial]);

  // Liste des spécialités disponibles pour le filtre rapide
  const specialitesDisponibles = useMemo(() => {
    const ensemble = new Set();
    listeMedecins.forEach((m) => {
      if (m.specialite) ensemble.add(m.specialite);
    });
    return Array.from(ensemble).sort();
  }, [listeMedecins]);

  // Médecins filtrés par spécialité
  const medecinsFiltres = useMemo(() => {
    if (!specialiteFiltre) return listeMedecins;
    return listeMedecins.filter((m) => m.specialite === specialiteFiltre);
  }, [listeMedecins, specialiteFiltre]);

  // Ajuster le médecin sélectionné si le filtre spécialité l'exclut
  useEffect(() => {
    if (
      medecinsFiltres.length > 0 &&
      !medecinsFiltres.some((m) => String(m.id) === String(medecinSelectionneId))
    ) {
      definirMedecinSelectionneId(String(medecinsFiltres[0].id));
      definirCreneauSelectionne(null);
    }
  }, [medecinsFiltres, medecinSelectionneId]);

  const medecinActif = useMemo(
    () =>
      listeMedecins.find((m) => String(m.id) === String(medecinSelectionneId)) || null,
    [listeMedecins, medecinSelectionneId]
  );

  const patientActif = useMemo(
    () =>
      listePatients.find((p) => String(p.id) === String(patientSelectionneId)) || null,
    [listePatients, patientSelectionneId]
  );

  // Interrogation en direct du moteur de créneaux libres
  const chargerCreneaux = useCallback(async () => {
    if (!medecinSelectionneId || !dateRdv) {
      definirCreneauxLibres([]);
      return;
    }

    definirChargementCreneaux(true);
    definirErreurCreneaux('');
    definirCreneauSelectionne(null);

    try {
      const reponse = await fetch(
        `${URL_API}/disponibilites/creneaux/${medecinSelectionneId}?date=${encodeURIComponent(
          dateRdv
        )}`
      );
      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible de charger les créneaux libres.');
      }
      definirCreneauxLibres(donnees.creneaux || []);
    } catch (erreur) {
      definirErreurCreneaux(erreur.message);
      definirCreneauxLibres([]);
    } finally {
      definirChargementCreneaux(false);
    }
  }, [medecinSelectionneId, dateRdv]);

  useEffect(() => {
    chargerCreneaux();
  }, [chargerCreneaux]);

  // Soumission du rendez-vous
  const gererConfirmationRendezVous = async (evenement) => {
    evenement.preventDefault();
    definirMessageSucces('');
    definirMessageErreur('');

    if (estSecretaireOuAdmin && !patientSelectionneId) {
      definirMessageErreur('Veuillez sélectionner le patient concerné.');
      return;
    }

    if (!medecinSelectionneId) {
      definirMessageErreur('Veuillez sélectionner un praticien.');
      return;
    }

    if (!creneauSelectionne) {
      definirMessageErreur('Veuillez sélectionner un créneau horaire disponible.');
      return;
    }

    if (!motif.trim()) {
      definirMessageErreur('Veuillez préciser le motif de la consultation.');
      return;
    }

    definirEnvoiEnCours(true);

    try {
      const corps = {
        medecin_id: Number(medecinSelectionneId),
        date_rdv: dateRdv,
        heure_debut: creneauSelectionne.heure_debut,
        heure_fin: creneauSelectionne.heure_fin,
        motif: motif.trim(),
      };

      if (estSecretaireOuAdmin) {
        corps.patient_id = Number(patientSelectionneId);
      }

      const reponse = await fetch(`${URL_API}/rendez-vous`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify(corps),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible de confirmer le rendez-vous.');
      }

      const msg =
        donnees.message ||
        `Rendez-vous confirmé le ${formaterDateFr(dateRdv)} de ${creneauSelectionne.heure_debut} à ${creneauSelectionne.heure_fin}.`;

      definirMessageSucces(msg);
      toast.succes(msg, 'Rendez-vous confirmé');
      definirConfirmationRdv({
        medecin: medecinActif
          ? `Dr. ${medecinActif.prenom} ${medecinActif.nom}`
          : 'Praticien',
        specialite: medecinActif?.specialite || '',
        date: formaterDateFr(dateRdv),
        heureDebut: creneauSelectionne.heure_debut,
        heureFin: creneauSelectionne.heure_fin,
        motif: motif.trim(),
      });
      definirMotif('');
      definirCreneauSelectionne(null);
      await chargerCreneaux();
    } catch (erreur) {
      definirMessageErreur(erreur.message);
      toast.erreur(erreur.message, 'Réservation impossible');
      await chargerCreneaux();
    } finally {
      definirEnvoiEnCours(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 w-full">
      {/* En-tête */}
      <MotionSection className="clinical-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 mb-2">
            Réservation en ligne
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Prendre un rendez-vous
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Choisissez votre praticien, une date et un créneau libre en temps réel.
          </p>
        </div>

        <Link
          to="/mes-rendez-vous"
          className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors self-start sm:self-auto"
        >
          Voir mes rendez-vous
        </Link>
      </MotionSection>

      {/* Alertes animées */}
      <AnimatedAlert
        show={Boolean(messageSucces)}
        className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-emerald-800"
      >
        <span className="font-medium">{messageSucces}</span>
        <Link
          to="/mes-rendez-vous"
          className="min-h-[38px] inline-flex items-center px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          Consulter mes rendez-vous
        </Link>
      </AnimatedAlert>

      <AnimatedAlert
        show={Boolean(messageErreur)}
        className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 font-medium"
      >
        {messageErreur}
      </AnimatedAlert>

      <form onSubmit={gererConfirmationRendezVous} className="space-y-6" noValidate>
        {/* Sélecteur de patient pour SECRETAIRE / ADMIN */}
        {estSecretaireOuAdmin && (
          <MotionSection delay={0.04} className="clinical-card rounded-2xl p-6 space-y-3">
            <label
              htmlFor="select-patient"
              className="block text-sm font-bold text-slate-900"
            >
              Sélectionner le patient concerné *
            </label>
            {chargementPatients ? (
              <SkeletonBlock className="h-11 w-full" />
            ) : (
              <select
                id="select-patient"
                required
                value={patientSelectionneId}
                onChange={(e) => definirPatientSelectionneId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">-- Choisir un patient --</option>
                {listePatients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.prenom} {patient.nom} — Dossier : {patient.numero_dossier}
                    {patient.telephone ? ` (${patient.telephone})` : ''}
                  </option>
                ))}
              </select>
            )}
          </MotionSection>
        )}

        {/* Étape 1 — Choix du praticien */}
        <MotionSection delay={0.06} className="clinical-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center space-x-3">
            <span className="w-7 h-7 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Choix du praticien
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="filtre-specialite"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Filtrer par spécialité
              </label>
              <select
                id="filtre-specialite"
                value={specialiteFiltre}
                onChange={(e) => definirSpecialiteFiltre(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Toutes les spécialités</option>
                {specialitesDisponibles.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-medecin"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Médecin *
              </label>
              {chargementMedecins ? (
                <SkeletonBlock className="h-11 w-full" />
              ) : (
                <select
                  id="select-medecin"
                  required
                  value={medecinSelectionneId}
                  onChange={(e) => {
                    definirMedecinSelectionneId(e.target.value);
                    definirMessageSucces('');
                    definirMessageErreur('');
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {medecinsFiltres.length === 0 && (
                    <option value="">Aucun médecin trouvé</option>
                  )}
                  {medecinsFiltres.map((medecin) => (
                    <option key={medecin.id} value={medecin.id}>
                      Dr. {medecin.prenom} {medecin.nom} — {medecin.specialite}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {medecinActif && (
            <div className="flex flex-wrap items-center gap-4 bg-teal-50/70 border border-teal-200 rounded-xl px-4 py-3 text-sm tabular-nums">
              <div>
                <span className="text-slate-500">Praticien : </span>
                <span className="font-bold text-slate-900">
                  Dr. {medecinActif.prenom} {medecinActif.nom}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Durée : </span>
                <span className="font-semibold text-teal-800">
                  {medecinActif.duree_creneau_min || 30} min
                </span>
              </div>
              <div>
                <span className="text-slate-500">Tarif : </span>
                <span className="font-semibold text-teal-800">
                  {medecinActif.tarif !== null && medecinActif.tarif !== undefined
                    ? `${parseFloat(medecinActif.tarif).toFixed(2)} DH`
                    : 'Non précisé'}
                </span>
              </div>
            </div>
          )}
        </MotionSection>

        {/* Étape 2 — Choix de la date et du créneau libre */}
        <MotionSection delay={0.08} className="clinical-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center space-x-3">
            <span className="w-7 h-7 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Choix de la date et du créneau libre
            </h2>
          </div>

          <div className="max-w-xs">
            <label
              htmlFor="date-rdv"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Date souhaitée *
            </label>
            <input
              id="date-rdv"
              type="date"
              required
              min={obtenirDateAujourdhui()}
              value={dateRdv}
              onChange={(e) => definirDateRdv(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2.5">
              Créneaux disponibles le {formaterDateFr(dateRdv)} :
            </p>

            <AnimatedAlert
              show={Boolean(erreurCreneaux)}
              className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800"
            >
              {erreurCreneaux}
            </AnimatedAlert>

            {chargementCreneaux ? (
              <SkeletonSlotsGrid count={10} />
            ) : creneauxLibres.length === 0 ? (
              <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                Aucun créneau libre disponible à cette date pour ce praticien. Veuillez choisir un autre jour.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 tabular-nums">
                {creneauxLibres.map((creneau) => {
                  const estSelectionne =
                    creneauSelectionne?.heure_debut === creneau.heure_debut &&
                    creneauSelectionne?.heure_fin === creneau.heure_fin;

                  return (
                    <TactileButton
                      key={`${creneau.heure_debut}-${creneau.heure_fin}`}
                      type="button"
                      onClick={() => definirCreneauSelectionne(creneau)}
                      className={`min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                        estSelectionne
                          ? 'bg-teal-700 text-white border-teal-700 shadow-sm ring-2 ring-teal-500/30'
                          : 'bg-teal-50/70 text-teal-800 border-teal-200 hover:bg-teal-100 hover:border-teal-300'
                      }`}
                    >
                      {creneau.heure_debut} &ndash; {creneau.heure_fin}
                    </TactileButton>
                  );
                })}
              </div>
            )}
          </div>
        </MotionSection>

        {/* Étape 3 — Motif & Validation */}
        <MotionSection delay={0.1} className="clinical-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center space-x-3">
            <span className="w-7 h-7 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Motif et confirmation
            </h2>
          </div>

          <div>
            <label
              htmlFor="motif-rdv"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Motif de la consultation *
            </label>
            <input
              id="motif-rdv"
              type="text"
              required
              maxLength={255}
              value={motif}
              onChange={(e) => {
                definirMotif(e.target.value);
                if (messageErreur) definirMessageErreur('');
              }}
              placeholder="Ex. : Consultation de suivi, bilan annuel, douleur abdominale..."
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Récapitulatif */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
            <p className="font-bold text-slate-900">Récapitulatif du rendez-vous</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 tabular-nums">
              {estSecretaireOuAdmin && (
                <p>
                  Patient :{' '}
                  <span className="font-semibold text-slate-800">
                    {patientActif
                      ? `${patientActif.prenom} ${patientActif.nom}`
                      : 'Non sélectionné'}
                  </span>
                </p>
              )}
              <p>
                Praticien :{' '}
                <span className="font-semibold text-slate-800">
                  {medecinActif
                    ? `Dr. ${medecinActif.prenom} ${medecinActif.nom}`
                    : 'Non sélectionné'}
                </span>
              </p>
              <p>
                Date :{' '}
                <span className="font-semibold text-slate-800">
                  {formaterDateFr(dateRdv)}
                </span>
              </p>
              <p>
                Créneau :{' '}
                <span className="font-semibold text-teal-700">
                  {creneauSelectionne
                    ? `${creneauSelectionne.heure_debut} – ${creneauSelectionne.heure_fin}`
                    : 'Aucun créneau sélectionné'}
                </span>
              </p>
              <p>
                Tarif :{' '}
                <span className="font-semibold text-slate-800">
                  {medecinActif?.tarif !== null && medecinActif?.tarif !== undefined
                    ? `${parseFloat(medecinActif.tarif).toFixed(2)} DH`
                    : 'Non précisé'}
                </span>
              </p>
            </div>
          </div>

          <TactileButton
            type="submit"
            disabled={envoiEnCours || !creneauSelectionne || !medecinSelectionneId}
            className="w-full min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-sm py-3 px-4 shadow-xs transition-colors cursor-pointer"
          >
            {envoiEnCours ? 'Confirmation en cours...' : 'Confirmer le rendez-vous'}
          </TactileButton>
        </MotionSection>
      </form>

      {/* Modale animée de confirmation de rendez-vous */}
      <AnimatedModal
        open={Boolean(confirmationRdv)}
        onClose={() => definirConfirmationRdv(null)}
        title="Rendez-vous confirmé"
        subtitle="Votre créneau médical a bien été enregistré dans l'agenda du cabinet."
        maxWidth="max-w-md"
      >
        {confirmationRdv && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div className="text-xs sm:text-sm">
                <p className="font-bold">Réservation validée</p>
                <p className="text-emerald-700">Vous pouvez consulter ce rendez-vous à tout moment.</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm tabular-nums">
              <p className="font-bold text-slate-900">{confirmationRdv.medecin}</p>
              {confirmationRdv.specialite && (
                <p className="text-xs text-teal-700 font-semibold">{confirmationRdv.specialite}</p>
              )}
              <p className="text-slate-700">
                Date : <span className="font-semibold">{confirmationRdv.date}</span>
              </p>
              <p className="text-slate-700">
                Horaire :{' '}
                <span className="font-semibold text-teal-700">
                  {confirmationRdv.heureDebut} – {confirmationRdv.heureFin}
                </span>
              </p>
              <p className="text-xs text-slate-500 pt-1 border-t border-slate-200">
                Motif : {confirmationRdv.motif}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <TactileButton
                type="button"
                onClick={() => definirConfirmationRdv(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Nouvelle réservation
              </TactileButton>
              <Link
                to="/mes-rendez-vous"
                className="min-h-[42px] inline-flex items-center justify-center px-5 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 transition-colors"
              >
                Voir mes rendez-vous
              </Link>
            </div>
          </div>
        )}
      </AnimatedModal>
    </div>
  );
}
