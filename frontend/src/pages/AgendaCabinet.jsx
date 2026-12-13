// Tableau de bord du cabinet, agenda quotidien et gestion de la file d'attente
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  InteractiveCard,
  TactileButton,
  AnimatedAlert,
  EASING_CLINICAL,
} from '../components/MotionPrimitives';
import {
  SkeletonBlock,
  SkeletonAgendaTable,
} from '../components/SkeletonLoaders';

const URL_API_AGENDA = 'http://localhost:5000/api/agenda';
const URL_API_MEDECINS = 'http://localhost:5000/api/medecins';
const INTERVALLE_RAFRAICHISSEMENT_MS = 30000;

const obtenirDateDecaleeIso = (decalageJours = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + decalageJours);
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
};

const formaterDateLongueFr = (chaineDate) => {
  if (!chaineDate) return '';
  const parties = chaineDate.split('-');
  if (parties.length !== 3) return chaineDate;
  const dateObj = new Date(
    parseInt(parties[0], 10),
    parseInt(parties[1], 10) - 1,
    parseInt(parties[2], 10)
  );
  return dateObj.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const obtenirBadgeStatut = (statut) => {
  switch (statut) {
    case 'CONFIRME':
      return {
        libelle: 'Confirmé',
        classe: 'bg-teal-50 text-teal-800 border-teal-200',
      };
    case 'EN_ATTENTE':
      return {
        libelle: 'En attente',
        classe: 'bg-sky-50 text-sky-800 border-sky-200',
      };
    case 'EN_SALLE':
      return {
        libelle: "En salle d'attente",
        classe: 'bg-amber-50 text-amber-800 border-amber-300',
      };
    case 'EN_COURS':
      return {
        libelle: 'En consultation',
        classe: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      };
    case 'TERMINE':
      return {
        libelle: 'Terminé',
        classe: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    case 'ANNULE':
      return {
        libelle: 'Annulé',
        classe: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    default:
      return {
        libelle: statut || 'En attente',
        classe: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
};

export default function AgendaCabinet() {
  const { utilisateur, jeton } = useAuth();
  const toast = useToast();

  const [dateSelectionnee, definirDateSelectionnee] = useState(() => obtenirDateDecaleeIso(0));
  const [medecinFiltreId, definirMedecinFiltreId] = useState('');
  const [listeMedecins, definirListeMedecins] = useState([]);

  const [rendezVous, definirRendezVous] = useState([]);
  const [statistiques, definirStatistiques] = useState({
    total: 0,
    confirmes: 0,
    en_salle: 0,
    en_cours: 0,
    termines: 0,
    annules: 0,
  });

  const [chargement, definirChargement] = useState(true);
  const [actualisationSilencieuse, definirActualisationSilencieuse] = useState(false);
  const [miseAJourId, definirMiseAJourId] = useState(null);
  const [messageSucces, definirMessageSucces] = useState('');
  const [messageErreur, definirMessageErreur] = useState('');
  const [derniereSynchronisation, definirDerniereSynchronisation] = useState(null);

  const peutFiltrerMedecins =
    utilisateur?.role === 'SECRETAIRE' || utilisateur?.role === 'ADMIN';

  const peutRedigerConsultation =
    utilisateur?.role === 'MEDECIN' || utilisateur?.role === 'ADMIN';

  const aujourdhuiIso = obtenirDateDecaleeIso(0);
  const demainIso = obtenirDateDecaleeIso(1);

  // Chargement de la liste des praticiens pour le filtre secrétariat / administration
  useEffect(() => {
    if (!peutFiltrerMedecins) return;

    const chargerMedecins = async () => {
      try {
        const reponse = await fetch(URL_API_MEDECINS);
        if (!reponse.ok) return;
        const donnees = await reponse.json();
        definirListeMedecins(donnees.medecins || []);
      } catch {
        // Ignorer silencieusement si l'annuaire ne répond pas
      }
    };

    chargerMedecins();
  }, [peutFiltrerMedecins]);

  // Chargement de l'agenda du jour
  const chargerAgenda = useCallback(
    async (modeSilencieux = false) => {
      if (!jeton) return;

      if (modeSilencieux) {
        definirActualisationSilencieuse(true);
      } else {
        definirChargement(true);
      }
      definirMessageErreur('');

      try {
        const parametres = new URLSearchParams();
        if (dateSelectionnee) {
          parametres.append('date', dateSelectionnee);
        }
        if (peutFiltrerMedecins && medecinFiltreId) {
          parametres.append('medecin_id', medecinFiltreId);
        }

        const reponse = await fetch(`${URL_API_AGENDA}?${parametres.toString()}`, {
          headers: {
            Authorization: `Bearer ${jeton}`,
          },
        });

        const donnees = await reponse.json();
        if (!reponse.ok) {
          throw new Error(donnees.message || "Impossible de charger l'agenda du cabinet.");
        }

        definirRendezVous(donnees.rendez_vous || []);
        definirStatistiques(
          donnees.statistiques || {
            total: 0,
            confirmes: 0,
            en_salle: 0,
            en_cours: 0,
            termines: 0,
            annules: 0,
          }
        );
        definirDerniereSynchronisation(new Date());
      } catch (erreur) {
        definirMessageErreur(erreur.message);
      } finally {
        definirChargement(false);
        definirActualisationSilencieuse(false);
      }
    },
    [jeton, dateSelectionnee, peutFiltrerMedecins, medecinFiltreId]
  );

  // Chargement initial et lors d'un changement de filtre
  useEffect(() => {
    chargerAgenda(false);
  }, [chargerAgenda]);

  // Rafraîchissement automatique léger toutes les 30 secondes
  useEffect(() => {
    const minuteur = setInterval(() => {
      chargerAgenda(true);
    }, INTERVALLE_RAFRAICHISSEMENT_MS);

    return () => clearInterval(minuteur);
  }, [chargerAgenda]);

  // Changement de statut en un clic
  const changerStatutRendezVous = async (identifiantRdv, nouveauStatut) => {
    if (!jeton) return;

    definirMiseAJourId(identifiantRdv);
    definirMessageErreur('');
    definirMessageSucces('');

    try {
      const reponse = await fetch(`${URL_API_AGENDA}/${identifiantRdv}/statut`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify({ statut: nouveauStatut }),
      });

      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible de mettre à jour le statut.');
      }

      const msg = donnees.message || 'Statut mis à jour avec succès.';
      definirMessageSucces(msg);
      toast.succes(msg, 'File d’attente mise à jour');
      await chargerAgenda(true);
    } catch (erreur) {
      definirMessageErreur(erreur.message);
      toast.erreur(erreur.message, 'Mise à jour impossible');
    } finally {
      definirMiseAJourId(null);
    }
  };

  // Patients actuellement en salle d'attente ou en cours de consultation
  const fileAttenteEnDirect = useMemo(
    () =>
      rendezVous.filter(
        (rdv) => rdv.statut === 'EN_SALLE' || rdv.statut === 'EN_COURS'
      ),
    [rendezVous]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 w-full">
      {/* En-tête et barre de pilotage supérieure */}
      <MotionSection className="clinical-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-700 text-white font-bold shadow-xs shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Agenda du Cabinet &amp; File d&apos;Attente
              </h1>
            </div>
            <p className="text-sm text-slate-500 mt-1 capitalize flex flex-wrap items-center gap-x-3">
              <span>{formaterDateLongueFr(dateSelectionnee)}</span>
              {derniereSynchronisation && (
                <span className="normal-case text-xs text-slate-400 tabular-nums">
                  (Actualisé à{' '}
                  {derniereSynchronisation.toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                  )
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {peutFiltrerMedecins && (
              <motion.div whileTap={{ scale: 0.98 }}>
                <Link
                  to="/prendre-rdv"
                  className="min-h-[42px] inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors"
                >
                  + Nouveau rendez-vous
                </Link>
              </motion.div>
            )}
            <TactileButton
              type="button"
              onClick={() => chargerAgenda(false)}
              disabled={chargement || actualisationSilencieuse}
              className="min-h-[42px] inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg
                className={`w-4 h-4 mr-1.5 ${
                  chargement || actualisationSilencieuse ? 'animate-spin' : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Actualiser
            </TactileButton>
          </div>
        </div>

        {/* Contrôles de date et filtre praticien */}
        <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="selecteur-date-agenda" className="text-sm font-medium text-slate-700">
              Date :
            </label>
            <input
              id="selecteur-date-agenda"
              type="date"
              value={dateSelectionnee}
              onChange={(evenement) => definirDateSelectionnee(evenement.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
            <TactileButton
              type="button"
              onClick={() => definirDateSelectionnee(aujourdhuiIso)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                dateSelectionnee === aujourdhuiIso
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Aujourd&apos;hui
            </TactileButton>
            <TactileButton
              type="button"
              onClick={() => definirDateSelectionnee(demainIso)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                dateSelectionnee === demainIso
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Demain
            </TactileButton>
          </div>

          {peutFiltrerMedecins && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <label htmlFor="filtre-praticien" className="text-sm font-medium text-slate-700 shrink-0">
                Praticien :
              </label>
              <select
                id="filtre-praticien"
                value={medecinFiltreId}
                onChange={(evenement) => definirMedecinFiltreId(evenement.target.value)}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 sm:min-w-[220px]"
              >
                <option value="">Tous les praticiens du cabinet</option>
                {listeMedecins.map((medecin) => (
                  <option key={medecin.id} value={medecin.id}>
                    Dr. {medecin.prenom} {medecin.nom} — {medecin.specialite}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </MotionSection>

      {/* Messages de retour */}
      <AnimatedAlert
        show={Boolean(messageErreur)}
        className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between"
      >
        <span>{messageErreur}</span>
        <button
          type="button"
          onClick={() => definirMessageErreur('')}
          aria-label="Fermer"
          className="text-rose-600 hover:text-rose-800 font-bold ml-4 cursor-pointer"
        >
          &times;
        </button>
      </AnimatedAlert>

      <AnimatedAlert
        show={Boolean(messageSucces)}
        className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between"
      >
        <span>{messageSucces}</span>
        <button
          type="button"
          onClick={() => definirMessageSucces('')}
          aria-label="Fermer"
          className="text-emerald-600 hover:text-emerald-800 font-bold ml-4 cursor-pointer"
        >
          &times;
        </button>
      </AnimatedAlert>

      {/* 4 cartes d'indicateurs clés (KPI) du jour */}
      {chargement ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`skel-kpi-${i}`} className="clinical-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-4 w-28" />
                <SkeletonBlock className="w-9 h-9 rounded-xl" />
              </div>
              <SkeletonBlock className="h-8 w-12" />
              <SkeletonBlock className="h-3 w-36" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <InteractiveCard className="clinical-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total rendez-vous</span>
              <span className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center font-bold">
                {statistiques.total}
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">{statistiques.total}</p>
            <p className="text-xs text-slate-400 mt-1">
              Dont {statistiques.confirmes} confirmé(s) et {statistiques.annules} annulé(s)
            </p>
          </InteractiveCard>

          <InteractiveCard className="clinical-card rounded-2xl border-amber-200 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-amber-800">En salle d&apos;attente</span>
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center font-bold">
                {statistiques.en_salle}
              </span>
            </div>
            <p className="text-3xl font-bold text-amber-700 mt-2">{statistiques.en_salle}</p>
            <p className="text-xs text-amber-600/80 mt-1">Patients arrivés au cabinet</p>
          </InteractiveCard>

          <InteractiveCard className="clinical-card rounded-2xl border-emerald-200 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-emerald-800">En consultation</span>
              <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center font-bold">
                {statistiques.en_cours}
              </span>
            </div>
            <p className="text-3xl font-bold text-emerald-700 mt-2">{statistiques.en_cours}</p>
            <p className="text-xs text-emerald-600/80 mt-1">Visite médicale en cours</p>
          </InteractiveCard>

          <InteractiveCard className="clinical-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Consultations terminées</span>
              <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                {statistiques.termines}
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-2">{statistiques.termines}</p>
            <p className="text-xs text-slate-400 mt-1">Passages clôturés ce jour</p>
          </InteractiveCard>
        </div>
      )}

      {/* Encart « File d'attente en direct » */}
      <MotionSection delay={0.05} className="clinical-card rounded-2xl border-teal-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-teal-100 bg-teal-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-base font-bold text-teal-900">
              File d&apos;attente en direct
            </h2>
          </div>
          <span className="text-xs font-semibold text-teal-700 tabular-nums">
            {fileAttenteEnDirect.length} patient(s) présent(s) au cabinet
          </span>
        </div>

        {chargement ? (
          <SkeletonAgendaTable rows={2} />
        ) : fileAttenteEnDirect.length === 0 ? (
          <div className="px-6 py-6 text-sm text-slate-500 text-center">
            Aucun patient en salle d&apos;attente ou en consultation pour le moment.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            <AnimatePresence initial={false}>
              {fileAttenteEnDirect.map((rdv) => {
                const estEnConsultation = rdv.statut === 'EN_COURS';
                const estEnTraitement = miseAJourId === rdv.id;

                return (
                  <motion.div
                    key={`file-${rdv.id}`}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: EASING_CLINICAL }}
                    className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      estEnConsultation ? 'bg-emerald-50/40' : 'bg-amber-50/30'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-center shrink-0 tabular-nums">
                        <span className="block text-sm font-bold text-slate-900">
                          {rdv.heure_debut}
                        </span>
                        <span className="block text-[11px] text-slate-400">Passage</span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {rdv.patient_prenom} {rdv.patient_nom}
                          </span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                            {rdv.patient_numero_dossier}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              estEnConsultation
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                          >
                            {estEnConsultation ? 'En consultation' : "En salle d'attente"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Dr. {rdv.medecin_prenom} {rdv.medecin_nom} ({rdv.medecin_specialite})
                          {rdv.motif ? ` — ${rdv.motif}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {rdv.statut === 'EN_SALLE' && (
                        <TactileButton
                          type="button"
                          disabled={estEnTraitement}
                          onClick={() => changerStatutRendezVous(rdv.id, 'EN_COURS')}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {estEnTraitement ? 'Mise à jour...' : 'Appeler en consultation'}
                        </TactileButton>
                      )}

                      {rdv.statut === 'EN_COURS' && (
                        <TactileButton
                          type="button"
                          disabled={estEnTraitement}
                          onClick={() => changerStatutRendezVous(rdv.id, 'TERMINE')}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {estEnTraitement ? 'Mise à jour...' : 'Terminer la visite'}
                        </TactileButton>
                      )}

                      {peutRedigerConsultation &&
                        (rdv.statut === 'EN_COURS' || rdv.statut === 'EN_SALLE') && (
                          <Link
                            to={`/consultations/nouvelle/${rdv.id}`}
                            className="min-h-[38px] inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 transition-colors"
                          >
                            Rédiger consultation
                          </Link>
                        )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </MotionSection>

      {/* Planning chronologique complet de la journée */}
      <MotionSection delay={0.08} className="clinical-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Planning chronologique de la journée
          </h2>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {rendezVous.length} créneau(x) affiché(s)
          </span>
        </div>

        {chargement ? (
          <SkeletonAgendaTable rows={5} />
        ) : rendezVous.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              Aucun rendez-vous programmé pour cette journée.
            </p>
            <p className="text-xs text-slate-500">
              Sélectionnez une autre date ou modifiez le filtre de praticien pour consulter le planning.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Créneau</th>
                  <th className="py-3.5 px-4">Patient</th>
                  <th className="py-3.5 px-4">Praticien</th>
                  <th className="py-3.5 px-4">Motif</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-4 text-right">Actions rapides</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rendezVous.map((rdv) => {
                  const badge = obtenirBadgeStatut(rdv.statut);
                  const estEnTraitement = miseAJourId === rdv.id;
                  const peutAnnuler = rdv.statut !== 'TERMINE' && rdv.statut !== 'ANNULE';

                  return (
                    <tr key={rdv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-4 whitespace-nowrap align-top tabular-nums">
                        <span className="font-bold text-slate-900">
                          {rdv.heure_debut} – {rdv.heure_fin}
                        </span>
                      </td>

                      <td className="py-4 px-4 align-top">
                        <div className="font-semibold text-slate-900 whitespace-nowrap">
                          {rdv.patient_prenom} {rdv.patient_nom}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                            {rdv.patient_numero_dossier}
                          </span>
                          {rdv.patient_telephone && <span>{rdv.patient_telephone}</span>}
                        </div>
                        {(rdv.patient_allergies || rdv.patient_groupe_sanguin) && (
                          <div className="text-xs text-rose-700 mt-1">
                            {rdv.patient_groupe_sanguin && (
                              <span className="mr-2 font-semibold">
                                Groupe : {rdv.patient_groupe_sanguin}
                              </span>
                            )}
                            {rdv.patient_allergies && (
                              <span>Allergies : {rdv.patient_allergies}</span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          Dr. {rdv.medecin_prenom} {rdv.medecin_nom}
                        </div>
                        <div className="text-xs text-teal-700">{rdv.medecin_specialite}</div>
                      </td>

                      <td className="py-4 px-4 align-top max-w-xs">
                        <p className="text-slate-700">
                          {rdv.motif || 'Consultation médicale'}
                        </p>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap align-top">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.classe}`}
                        >
                          {badge.libelle}
                        </span>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-right align-top">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {(rdv.statut === 'CONFIRME' || rdv.statut === 'EN_ATTENTE') && (
                            <TactileButton
                              type="button"
                              disabled={estEnTraitement}
                              onClick={() => changerStatutRendezVous(rdv.id, 'EN_SALLE')}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 transition-colors cursor-pointer disabled:opacity-60"
                            >
                              Signaler l&apos;arrivée
                            </TactileButton>
                          )}

                          {rdv.statut === 'EN_SALLE' && (
                            <TactileButton
                              type="button"
                              disabled={estEnTraitement}
                              onClick={() => changerStatutRendezVous(rdv.id, 'EN_COURS')}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                            >
                              Appeler en consultation
                            </TactileButton>
                          )}

                          {rdv.statut === 'EN_COURS' && (
                            <TactileButton
                              type="button"
                              disabled={estEnTraitement}
                              onClick={() => changerStatutRendezVous(rdv.id, 'TERMINE')}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                            >
                              Terminer la visite
                            </TactileButton>
                          )}

                          {peutRedigerConsultation &&
                            (rdv.statut === 'EN_COURS' || rdv.statut === 'EN_SALLE') && (
                              <Link
                                to={`/consultations/nouvelle/${rdv.id}`}
                                className="min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 transition-colors"
                              >
                                Rédiger consultation
                              </Link>
                            )}

                          {peutAnnuler && (
                            <TactileButton
                              type="button"
                              disabled={estEnTraitement}
                              onClick={() => changerStatutRendezVous(rdv.id, 'ANNULE')}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-60"
                            >
                              Annuler
                            </TactileButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </MotionSection>
    </div>
  );
}
