// Page d'historique des consultations et accès aux ordonnances imprimables
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import {
  MotionSection,
  StaggerList,
  StaggerItem,
  InteractiveCard,
  AnimatedAlert,
} from '../components/MotionPrimitives';
import { SkeletonConsultationsList } from '../components/SkeletonLoaders';

const URL_API_CONSULTATIONS = 'http://localhost:5000/api/consultations';

const formaterDateHeureFr = (valeurDate) => {
  if (!valeurDate) return '';
  const dateObj = new Date(valeurDate);
  if (Number.isNaN(dateObj.getTime())) return String(valeurDate);
  return dateObj.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export default function MesConsultations() {
  const { utilisateur, jeton } = useAuth();
  const [consultations, definirConsultations] = useState([]);
  const [chargement, definirChargement] = useState(true);
  const [messageErreur, definirMessageErreur] = useState('');
  const [recherche, definirRecherche] = useState('');

  const peutRedigerConsultation =
    utilisateur?.role === 'MEDECIN' || utilisateur?.role === 'ADMIN';

  useEffect(() => {
    if (!jeton) return;

    const chargerConsultations = async () => {
      definirChargement(true);
      definirMessageErreur('');
      try {
        const reponse = await fetch(URL_API_CONSULTATIONS, {
          headers: {
            Authorization: `Bearer ${jeton}`,
          },
        });
        const donnees = await reponse.json();
        if (!reponse.ok) {
          throw new Error(donnees.message || 'Impossible de charger les consultations.');
        }
        definirConsultations(donnees.consultations || []);
      } catch (erreur) {
        definirMessageErreur(erreur.message);
      } finally {
        definirChargement(false);
      }
    };

    chargerConsultations();
  }, [jeton]);

  const consultationsFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return consultations;

    return consultations.filter((c) => {
      const nomPatient = `${c.patient_prenom || ''} ${c.patient_nom || ''}`.toLowerCase();
      const nomMedecin = `${c.medecin_prenom || ''} ${c.medecin_nom || ''}`.toLowerCase();
      const diagnostic = (c.diagnostic || '').toLowerCase();
      const dossier = (c.patient_numero_dossier || '').toLowerCase();
      return (
        nomPatient.includes(terme) ||
        nomMedecin.includes(terme) ||
        diagnostic.includes(terme) ||
        dossier.includes(terme)
      );
    });
  }, [consultations, recherche]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 w-full">
      {/* En-tête */}
      <MotionSection className="clinical-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Consultations &amp; Ordonnances
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Consultez l&apos;historique des actes médicaux terminés et imprimez vos ordonnances.
          </p>
        </div>

        {peutRedigerConsultation && (
          <motion.div whileTap={{ scale: 0.98 }} className="self-start sm:self-auto">
            <Link
              to="/consultations/nouvelle"
              className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors"
            >
              + Rédiger une consultation
            </Link>
          </motion.div>
        )}
      </MotionSection>

      {/* Barre de recherche */}
      <MotionSection delay={0.04} className="clinical-card rounded-2xl p-4">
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
            value={recherche}
            onChange={(evenement) => definirRecherche(evenement.target.value)}
            placeholder="Rechercher par patient, numéro de dossier, médecin ou diagnostic..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
          />
        </div>
      </MotionSection>

      <AnimatedAlert
        show={Boolean(messageErreur)}
        className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm font-medium"
      >
        {messageErreur}
      </AnimatedAlert>

      {/* Liste des consultations */}
      {chargement ? (
        <SkeletonConsultationsList count={4} />
      ) : consultationsFiltrees.length === 0 ? (
        <MotionSection className="clinical-card rounded-2xl border-dashed border-slate-300 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">
            Aucune consultation enregistrée ne correspond à votre recherche.
          </p>
          <p className="text-xs text-slate-500">
            Les ordonnances apparaîtront ici dès qu&apos;une consultation médicale sera clôturée.
          </p>
        </MotionSection>
      ) : (
        <StaggerList className="grid grid-cols-1 gap-4">
          {consultationsFiltrees.map((consultation) => {
            const nombreMedicaments = Array.isArray(consultation.prescription)
              ? consultation.prescription.length
              : 0;

            return (
              <StaggerItem key={consultation.id}>
                <InteractiveCard className="clinical-card clinical-card-hover rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                        {formaterDateHeureFr(consultation.date_consultation)}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {consultation.patient_numero_dossier}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {nombreMedicaments} médicament(s) prescrit(s)
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-slate-900">
                      {consultation.patient_prenom} {consultation.patient_nom}
                      <span className="text-sm font-normal text-slate-500 ml-2">
                        — Dr. {consultation.medecin_prenom} {consultation.medecin_nom} (
                        {consultation.medecin_specialite})
                      </span>
                    </h2>

                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">Diagnostic :</span>{' '}
                      {consultation.diagnostic}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <motion.div whileTap={{ scale: 0.98 }}>
                      <Link
                        to={`/ordonnance/${consultation.id}`}
                        className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors"
                      >
                        Voir l&apos;ordonnance
                      </Link>
                    </motion.div>
                  </div>
                </InteractiveCard>
              </StaggerItem>
            );
          })}
        </StaggerList>
      )}
    </div>
  );
}
