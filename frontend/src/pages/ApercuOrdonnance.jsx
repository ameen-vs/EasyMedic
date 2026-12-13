// Page d'aperçu officiel et d'impression d'une ordonnance médicale
import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MotionSection,
  TactileButton,
  AnimatedAlert,
} from '../components/MotionPrimitives';
import { SkeletonOrdonnanceSheet } from '../components/SkeletonLoaders';

const URL_API_CONSULTATIONS = 'http://localhost:5000/api/consultations';

const formaterDateFr = (valeurDate) => {
  if (!valeurDate) return '';
  const dateObj = new Date(valeurDate);
  if (Number.isNaN(dateObj.getTime())) return String(valeurDate);
  return dateObj.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

export default function ApercuOrdonnance() {
  const { id } = useParams();
  const emplacement = useLocation();
  const { jeton } = useAuth();

  const [consultation, definirConsultation] = useState(null);
  const [chargement, definirChargement] = useState(true);
  const [messageErreur, definirMessageErreur] = useState('');

  const messageSucces = emplacement.state?.messageSucces || '';

  useEffect(() => {
    if (!jeton || !id) return;

    const chargerOrdonnance = async () => {
      definirChargement(true);
      definirMessageErreur('');
      try {
        const reponse = await fetch(`${URL_API_CONSULTATIONS}/${id}`, {
          headers: {
            Authorization: `Bearer ${jeton}`,
          },
        });
        const donnees = await reponse.json();
        if (!reponse.ok) {
          throw new Error(donnees.message || "Impossible de charger l'ordonnance.");
        }
        definirConsultation(donnees.consultation);
      } catch (erreur) {
        definirMessageErreur(erreur.message);
      } finally {
        definirChargement(false);
      }
    };

    chargerOrdonnance();
  }, [jeton, id]);

  const gererImpression = () => {
    window.print();
  };

  if (chargement) {
    return <SkeletonOrdonnanceSheet />;
  }

  if (messageErreur || !consultation) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4 w-full">
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm font-medium">
          {messageErreur || 'Ordonnance introuvable.'}
        </div>
        <Link
          to="/mes-consultations"
          className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 border border-teal-200 hover:bg-teal-100"
        >
          Retour aux consultations
        </Link>
      </div>
    );
  }

  const medicaments = Array.isArray(consultation.prescription)
    ? consultation.prescription
    : [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6 w-full">
      {/* Barre d'actions masquée à l'impression */}
      <MotionSection className="print:hidden clinical-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4">
        <Link
          to="/mes-consultations"
          className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          &larr; Retour aux consultations
        </Link>

        <TactileButton
          type="button"
          onClick={gererImpression}
          className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          Imprimer / Enregistrer en PDF
        </TactileButton>
      </MotionSection>

      <AnimatedAlert
        show={Boolean(messageSucces)}
        className="print:hidden bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-medium"
      >
        {messageSucces}
      </AnimatedAlert>

      {/* Feuille d'Ordonnance Médicale officielle */}
      <MotionSection delay={0.05}>
        <article className="bg-white rounded-2xl border border-slate-300 shadow-sm p-6 sm:p-12 print:shadow-none print:border-slate-400 print:rounded-none print:p-6 space-y-8">
          {/* En-tête du cabinet et coordonnées du praticien */}
          <header className="border-b-2 border-teal-700 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div>
              <div className="flex items-center space-x-2.5">
                <div
                  className="w-9 h-9 rounded-lg text-white font-bold flex items-center justify-center text-sm shrink-0"
                  style={{ backgroundColor: '#0D6E6E' }}
                >
                  EM
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Cabinet Médical EasyMedic
                  </h1>
                  <p className="text-xs text-teal-700 font-semibold uppercase tracking-wider">
                    Ordonnance Médicale
                  </p>
                </div>
              </div>
            </div>

            <div className="sm:text-right text-sm text-slate-700 space-y-0.5">
              <p className="text-base font-bold text-slate-900">
                Dr. {consultation.medecin_prenom} {consultation.medecin_nom}
              </p>
              <p className="text-teal-700 font-semibold">{consultation.medecin_specialite}</p>
              <p className="text-xs text-slate-500">
                N° Ordre / RPPS :{' '}
                <span className="font-mono font-semibold text-slate-700">
                  {consultation.medecin_numero_ordre}
                </span>
              </p>
              {consultation.medecin_telephone && (
                <p className="text-xs text-slate-500">Tél. : {consultation.medecin_telephone}</p>
              )}
            </div>
          </header>

          {/* Bloc d'identité du patient et date */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Patient
              </p>
              <p className="text-base font-bold text-slate-900">
                {consultation.patient_prenom} {consultation.patient_nom}
              </p>
              <p className="text-xs text-slate-600">
                N° Dossier :{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {consultation.patient_numero_dossier}
                </span>
              </p>
            </div>

            <div className="sm:text-right space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Date de prescription
              </p>
              <p className="font-semibold text-slate-900">
                {formaterDateFr(consultation.date_consultation)}
              </p>
              <p className="text-xs text-slate-500">
                Réf. consultation : #{consultation.id}
              </p>
            </div>
          </section>

          {/* Corps de l'ordonnance : Prescription médicamenteuse */}
          <section className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-xl font-serif font-bold text-teal-800">Rp/</span>
              <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
                Prescription Médicamenteuse
              </h2>
            </div>

            {medicaments.length === 0 ? (
              <p className="text-sm text-slate-500 italic pl-6">
                Aucun médicament prescrit lors de cette consultation.
              </p>
            ) : (
              <ol className="space-y-4 pl-2">
                {medicaments.map((ligne, index) => (
                  <li
                    key={`rx-${index}`}
                    className="border-l-2 border-teal-600 pl-4 py-1 space-y-1"
                  >
                    <p className="text-base font-bold text-slate-900">
                      {index + 1}. {ligne.medicament}
                    </p>
                    <p className="text-sm text-slate-700">
                      {[ligne.posologie, ligne.frequence, ligne.duree]
                        .filter(Boolean)
                        .join(' — ') || 'Selon avis médical'}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Recommandations / Examens complémentaires */}
          {consultation.recommandations && (
            <section className="border-t border-slate-200 pt-5 space-y-2">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Recommandations &amp; Examens complémentaires
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-line">
                {consultation.recommandations}
              </p>
            </section>
          )}

          {/* Zone de signature du praticien en bas à droite */}
          <footer className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="text-xs text-slate-400">
              Document médical généré via EasyMedic — À conserver par le patient.
            </div>

            <div className="sm:text-right space-y-10 min-w-[220px]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Signature et cachet du praticien
                </p>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  Dr. {consultation.medecin_prenom} {consultation.medecin_nom}
                </p>
              </div>
              <div className="border-b border-dashed border-slate-400 w-48 sm:ml-auto" />
            </div>
          </footer>
        </article>
      </MotionSection>
    </div>
  );
}
