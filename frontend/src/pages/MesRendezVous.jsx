// Page de suivi et d'annulation des rendez-vous médicaux
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MotionSection,
  StaggerList,
  StaggerItem,
  InteractiveCard,
  TactileButton,
  AnimatedAlert,
  AnimatedModal,
} from '../components/MotionPrimitives';
import { SkeletonAppointmentsList } from '../components/SkeletonLoaders';

const URL_API_RDV = 'http://localhost:5000/api/rendez-vous';

const ONGLETS_FILTRE = [
  { id: 'TOUS', libelle: 'Tous' },
  { id: 'ACTIFS', libelle: 'Confirmés / À venir' },
  { id: 'TERMINE', libelle: 'Terminés' },
  { id: 'ANNULE', libelle: 'Annulés' },
];

const formaterDateFr = (chaineDate) => {
  if (!chaineDate) return '';
  const parties = chaineDate.split('-');
  if (parties.length !== 3) return chaineDate;
  return `${parties[2]}/${parties[1]}/${parties[0]}`;
};

const obtenirStyleBadgeStatut = (statut) => {
  switch (statut) {
    case 'CONFIRME':
      return {
        libelle: 'Confirmé',
        classe: 'bg-teal-50 text-teal-800 border-teal-200',
      };
    case 'PLANIFIE':
      return {
        libelle: 'Planifié',
        classe: 'bg-sky-50 text-sky-800 border-sky-200',
      };
    case 'EN_COURS':
      return {
        libelle: 'En cours',
        classe: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'TERMINE':
      return {
        libelle: 'Terminé',
        classe: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'ANNULE':
      return {
        libelle: 'Annulé',
        classe: 'bg-rose-50 text-rose-800 border-rose-200',
      };
    case 'ABSENT':
      return {
        libelle: 'Absent',
        classe: 'bg-slate-100 text-slate-700 border-slate-300',
      };
    default:
      return {
        libelle: statut,
        classe: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
};

export default function MesRendezVous() {
  const { utilisateur, jeton } = useAuth();
  const toast = useToast();
  const [rendezVous, definirRendezVous] = useState([]);
  const [chargement, definirChargement] = useState(true);
  const [ongletActif, definirOngletActif] = useState('TOUS');
  const [messageSucces, definirMessageSucces] = useState('');
  const [messageErreur, definirMessageErreur] = useState('');
  const [annulationEnCoursId, definirAnnulationEnCoursId] = useState(null);
  const [suppressionAnnulesEnCours, definirSuppressionAnnulesEnCours] = useState(false);

  // Modales de confirmation animées
  const [rdvAConfirmerAnnulation, definirRdvAConfirmerAnnulation] = useState(null);
  const [modalSuppressionAnnules, definirModalSuppressionAnnules] = useState(false);

  const peutPrendreRdv =
    utilisateur?.role === 'PATIENT' ||
    utilisateur?.role === 'SECRETAIRE' ||
    utilisateur?.role === 'ADMIN';

  const afficherInfosPatient =
    utilisateur?.role === 'MEDECIN' ||
    utilisateur?.role === 'SECRETAIRE' ||
    utilisateur?.role === 'ADMIN';

  const chargerRendezVous = useCallback(async () => {
    if (!jeton) return;
    definirChargement(true);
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
      definirRendezVous(donnees.rendez_vous || []);
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirChargement(false);
    }
  }, [jeton]);

  useEffect(() => {
    chargerRendezVous();
  }, [chargerRendezVous]);

  const aDesRendezVousAnnules = useMemo(
    () => rendezVous.some((rdv) => rdv.statut === 'ANNULE'),
    [rendezVous]
  );

  const rendezVousFiltres = useMemo(() => {
    if (ongletActif === 'TOUS') return rendezVous;
    if (ongletActif === 'ACTIFS') {
      return rendezVous.filter((rdv) =>
        ['CONFIRME', 'PLANIFIE', 'EN_COURS'].includes(rdv.statut)
      );
    }
    return rendezVous.filter((rdv) => rdv.statut === ongletActif);
  }, [rendezVous, ongletActif]);

  const confirmerAnnulation = async () => {
    const rdv = rdvAConfirmerAnnulation;
    if (!rdv) return;

    definirMessageSucces('');
    definirMessageErreur('');
    definirAnnulationEnCoursId(rdv.id);

    try {
      const reponse = await fetch(`${URL_API_RDV}/${rdv.id}/annuler`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${jeton}`,
        },
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible d’annuler ce rendez-vous.');
      }
      const msg = donnees.message || 'Rendez-vous annulé avec succès.';
      definirMessageSucces(msg);
      toast.succes(msg, 'Rendez-vous annulé');
      definirRdvAConfirmerAnnulation(null);
      await chargerRendezVous();
    } catch (erreur) {
      definirMessageErreur(erreur.message);
      toast.erreur(erreur.message, 'Annulation impossible');
    } finally {
      definirAnnulationEnCoursId(null);
    }
  };

  const confirmerSuppressionAnnules = async () => {
    definirMessageSucces('');
    definirMessageErreur('');
    definirSuppressionAnnulesEnCours(true);

    try {
      const reponse = await fetch(`${URL_API_RDV}/annules`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${jeton}`,
        },
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(
          donnees.message || 'Impossible de supprimer les rendez-vous annulés.'
        );
      }
      const msg =
        donnees.message || 'Les rendez-vous annulés ont été supprimés avec succès.';
      definirMessageSucces(msg);
      toast.succes(msg, 'Historique nettoyé');
      definirModalSuppressionAnnules(false);
      await chargerRendezVous();
    } catch (erreur) {
      definirMessageErreur(erreur.message);
      toast.erreur(erreur.message, 'Suppression impossible');
    } finally {
      definirSuppressionAnnulesEnCours(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 w-full">
      {/* En-tête */}
      <MotionSection className="clinical-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 mb-2">
            Suivi des consultations
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {utilisateur?.role === 'PATIENT' ? 'Mes rendez-vous' : 'Gestion des rendez-vous'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Consultez l’historique et les prochains rendez-vous programmés.
          </p>
        </div>

        {peutPrendreRdv && (
          <motion.div whileTap={{ scale: 0.98 }} className="self-start sm:self-auto">
            <Link
              to="/prendre-rdv"
              className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors"
            >
              Prendre un rendez-vous
            </Link>
          </motion.div>
        )}
      </MotionSection>

      {/* Alertes animées */}
      <AnimatedAlert
        show={Boolean(messageSucces)}
        className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 font-medium flex items-center justify-between"
      >
        <span>{messageSucces}</span>
        <button
          type="button"
          onClick={() => definirMessageSucces('')}
          aria-label="Fermer"
          className="text-emerald-700 hover:text-emerald-950 font-bold ml-4 cursor-pointer"
        >
          &times;
        </button>
      </AnimatedAlert>

      <AnimatedAlert
        show={Boolean(messageErreur)}
        className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 font-medium flex items-center justify-between"
      >
        <span>{messageErreur}</span>
        <button
          type="button"
          onClick={() => definirMessageErreur('')}
          aria-label="Fermer"
          className="text-rose-700 hover:text-rose-950 font-bold ml-4 cursor-pointer"
        >
          &times;
        </button>
      </AnimatedAlert>

      {/* Onglets de filtrage par statut et suppression des annulés */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {ONGLETS_FILTRE.map((onglet) => {
            const estActif = ongletActif === onglet.id;
            return (
              <TactileButton
                key={onglet.id}
                type="button"
                onClick={() => definirOngletActif(onglet.id)}
                className={`relative min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  estActif
                    ? 'text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-teal-700'
                }`}
              >
                {estActif && (
                  <motion.span
                    layoutId="rdv-filter-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-teal-700 -z-0"
                  />
                )}
                <span className="relative z-10">{onglet.libelle}</span>
              </TactileButton>
            );
          })}
        </div>

        {aDesRendezVousAnnules && (
          <TactileButton
            type="button"
            disabled={suppressionAnnulesEnCours}
            onClick={() => definirModalSuppressionAnnules(true)}
            className="min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {suppressionAnnulesEnCours ? 'Suppression...' : 'Vider les annulés'}
          </TactileButton>
        )}
      </div>

      {/* Liste des rendez-vous */}
      {chargement ? (
        <SkeletonAppointmentsList count={4} />
      ) : rendezVousFiltres.length === 0 ? (
        <MotionSection className="clinical-card rounded-2xl border-dashed border-slate-300 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-600">
            Aucun rendez-vous trouvé pour ce filtre.
          </p>
          {peutPrendreRdv && (
            <Link
              to="/prendre-rdv"
              className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
            >
              Réserver un créneau
            </Link>
          )}
        </MotionSection>
      ) : (
        <StaggerList className="grid grid-cols-1 gap-4">
          {rendezVousFiltres.map((rdv) => {
            const badge = obtenirStyleBadgeStatut(rdv.statut);
            const peutAnnuler =
              rdv.statut !== 'TERMINE' && rdv.statut !== 'ANNULE';

            return (
              <StaggerItem key={rdv.id}>
                <InteractiveCard className="clinical-card clinical-card-hover rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                      <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800">
                        {formaterDateFr(rdv.date_rdv)}
                      </span>
                      <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                        {rdv.heure_debut} &ndash; {rdv.heure_fin}
                      </span>
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${badge.classe}`}
                      >
                        {badge.libelle}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-sm">
                      <div>
                        <p className="font-bold text-slate-900">
                          Dr. {rdv.medecin_prenom} {rdv.medecin_nom}
                        </p>
                        <p className="text-xs text-slate-500">
                          {rdv.medecin_specialite}
                          {rdv.medecin_tarif !== null && rdv.medecin_tarif !== undefined
                            ? ` • ${parseFloat(rdv.medecin_tarif).toFixed(2)} DH`
                            : ''}
                        </p>
                      </div>

                      {afficherInfosPatient && (
                        <div>
                          <p className="font-semibold text-slate-800">
                            Patient : {rdv.patient_prenom} {rdv.patient_nom}
                          </p>
                          <p className="text-xs text-slate-500">
                            Dossier : {rdv.patient_numero_dossier}
                            {rdv.patient_telephone ? ` • Tél : ${rdv.patient_telephone}` : ''}
                          </p>
                        </div>
                      )}
                    </div>

                    {rdv.motif && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                        <span className="font-semibold text-slate-700">Motif : </span>
                        {rdv.motif}
                      </p>
                    )}
                  </div>

                  {peutAnnuler && (
                    <div className="flex items-center justify-end shrink-0">
                      <TactileButton
                        type="button"
                        disabled={annulationEnCoursId === rdv.id}
                        onClick={() => definirRdvAConfirmerAnnulation(rdv)}
                        className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {annulationEnCoursId === rdv.id ? 'Annulation...' : 'Annuler'}
                      </TactileButton>
                    </div>
                  )}
                </InteractiveCard>
              </StaggerItem>
            );
          })}
        </StaggerList>
      )}

      {/* Modale animée de confirmation d'annulation */}
      <AnimatedModal
        open={Boolean(rdvAConfirmerAnnulation)}
        onClose={() => definirRdvAConfirmerAnnulation(null)}
        title="Confirmer l’annulation"
        subtitle="Cette action libérera le créneau horaire pour d'autres patients."
        maxWidth="max-w-md"
      >
        {rdvAConfirmerAnnulation && (
          <div className="space-y-5">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1.5">
              <p className="font-bold text-slate-900">
                Dr. {rdvAConfirmerAnnulation.medecin_prenom} {rdvAConfirmerAnnulation.medecin_nom}
              </p>
              <p className="text-slate-600 tabular-nums">
                Le <span className="font-semibold">{formaterDateFr(rdvAConfirmerAnnulation.date_rdv)}</span>{' '}
                de{' '}
                <span className="font-semibold text-teal-700">
                  {rdvAConfirmerAnnulation.heure_debut} à {rdvAConfirmerAnnulation.heure_fin}
                </span>
              </p>
              {rdvAConfirmerAnnulation.motif && (
                <p className="text-xs text-slate-500">
                  Motif : {rdvAConfirmerAnnulation.motif}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3">
              <TactileButton
                type="button"
                onClick={() => definirRdvAConfirmerAnnulation(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Conserver
              </TactileButton>
              <TactileButton
                type="button"
                disabled={annulationEnCoursId === rdvAConfirmerAnnulation.id}
                onClick={confirmerAnnulation}
                className="min-h-[42px] px-5 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {annulationEnCoursId === rdvAConfirmerAnnulation.id
                  ? 'Annulation...'
                  : 'Annuler ce rendez-vous'}
              </TactileButton>
            </div>
          </div>
        )}
      </AnimatedModal>

      {/* Modale animée de confirmation de suppression des rendez-vous annulés */}
      <AnimatedModal
        open={modalSuppressionAnnules}
        onClose={() => definirModalSuppressionAnnules(false)}
        title="Vider les rendez-vous annulés"
        subtitle="Les rendez-vous annulés seront définitivement supprimés de la liste."
        maxWidth="max-w-md"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600 leading-relaxed">
            Souhaitez-vous supprimer définitivement tous les rendez-vous ayant le statut{' '}
            <span className="font-semibold text-rose-700">Annulé</span> ?
          </p>
          <div className="flex items-center justify-end gap-3">
            <TactileButton
              type="button"
              onClick={() => definirModalSuppressionAnnules(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Annuler
            </TactileButton>
            <TactileButton
              type="button"
              disabled={suppressionAnnulesEnCours}
              onClick={confirmerSuppressionAnnules}
              className="min-h-[42px] px-5 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {suppressionAnnulesEnCours ? 'Suppression...' : 'Supprimer définitivement'}
            </TactileButton>
          </div>
        </div>
      </AnimatedModal>
    </div>
  );
}
