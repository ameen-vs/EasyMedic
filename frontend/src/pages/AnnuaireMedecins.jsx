// Page de l'annuaire des médecins avec recherche, filtres et ajout/édition
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const URL_API_MEDECINS = 'http://localhost:5000/api/medecins';

// Liste des spécialités médicales prédéfinies
const SPECIALITES_COURANTES = [
  'Médecine générale',
  'Cardiologie',
  'Pédiatrie',
  'Dermatologie',
  'Ophtalmologie',
  'Gynécologie',
  'Neurologie',
  'Psychiatrie',
  'Radiologie',
  'Orthopédie',
  'ORL',
  'Endocrinologie',
];

export default function AnnuaireMedecins() {
  const { utilisateur, jeton, estAuthentifie } = useAuth();

  // États pour les données et le chargement
  const [listeMedecins, definirListeMedecins] = useState([]);
  const [chargement, definirChargement] = useState(true);
  const [messageErreur, definirMessageErreur] = useState('');
  const [messageSucces, definirMessageSucces] = useState('');

  // États des filtres
  const [rechercheTexte, definirRechercheTexte] = useState('');
  const [specialiteSelectionnee, definirSpecialiteSelectionnee] = useState('');

  // États de la modale d'ajout de médecin
  const [modalAjoutOuverte, definirModalAjoutOuverte] = useState(false);
  const [formulaireAjout, definirFormulaireAjout] = useState({
    nom: '',
    prenom: '',
    email: '',
    mot_de_passe: '',
    telephone: '',
    specialite: 'Médecine générale',
    numero_ordre: '',
    duree_creneau_min: '30',
    tarif: '200.00',
  });
  const [envoiAjoutEnCours, definirEnvoiAjoutEnCours] = useState(false);
  const [erreurModalAjout, definirErreurModalAjout] = useState('');

  // États de la modale d'édition de profil médecin
  const [modalEditionOuverte, definirModalEditionOuverte] = useState(false);
  const [medecinEnEdition, definirMedecinEnEdition] = useState(null);
  const [formulaireEdition, definirFormulaireEdition] = useState({
    nom: '',
    prenom: '',
    specialite: '',
    numero_ordre: '',
    telephone: '',
    duree_creneau_min: '30',
    tarif: '',
  });
  const [envoiEditionEnCours, definirEnvoiEditionEnCours] = useState(false);
  const [erreurModalEdition, definirErreurModalEdition] = useState('');

  // Droits d'administration / secrétariat
  const peutAjouterMedecin =
    estAuthentifie &&
    utilisateur &&
    (utilisateur.role === 'SECRETAIRE' || utilisateur.role === 'ADMIN');

  // Chargement des médecins
  const chargerMedecins = async () => {
    definirChargement(true);
    definirMessageErreur('');
    try {
      const parametres = new URLSearchParams();
      if (rechercheTexte.trim()) {
        parametres.append('recherche', rechercheTexte.trim());
      }
      if (specialiteSelectionnee) {
        parametres.append('specialite', specialiteSelectionnee);
      }

      const url = parametres.toString()
        ? `${URL_API_MEDECINS}?${parametres.toString()}`
        : URL_API_MEDECINS;

      const reponse = await fetch(url);
      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || 'Impossible de charger la liste des praticiens.'
        );
      }

      definirListeMedecins(donnees.medecins || []);
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirChargement(false);
    }
  };

  useEffect(() => {
    // Déclenchement temporisé pour la saisie de texte
    const temporisateur = setTimeout(() => {
      chargerMedecins();
    }, 250);

    return () => clearTimeout(temporisateur);
  }, [rechercheTexte, specialiteSelectionnee]);

  // Détection des spécialités uniques existantes pour enrichir le filtre
  const toutesLesSpecialites = useMemo(() => {
    const ensemble = new Set(SPECIALITES_COURANTES);
    listeMedecins.forEach((m) => {
      if (m.specialite) ensemble.add(m.specialite);
    });
    return Array.from(ensemble);
  }, [listeMedecins]);

  // Gestion de la création d'un nouveau médecin
  const gererSoumissionAjout = async (evenement) => {
    evenement.preventDefault();
    definirErreurModalAjout('');
    definirEnvoiAjoutEnCours(true);

    try {
      const reponse = await fetch(URL_API_MEDECINS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify(formulaireAjout),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || 'Erreur lors de la création du médecin.');
      }

      definirMessageSucces(
        `Le Dr. ${donnees.medecin.prenom} ${donnees.medecin.nom} a été ajouté avec succès à l’annuaire.`
      );
      definirModalAjoutOuverte(false);
      definirFormulaireAjout({
        nom: '',
        prenom: '',
        email: '',
        mot_de_passe: '',
        telephone: '',
        specialite: 'Médecine générale',
        numero_ordre: '',
        duree_creneau_min: '30',
        tarif: '200.00',
      });
      chargerMedecins();
    } catch (erreur) {
      definirErreurModalAjout(erreur.message);
    } finally {
      definirEnvoiAjoutEnCours(false);
    }
  };

  // Préparation de l'édition d'un médecin
  const ouvrirModalEdition = (medecin) => {
    definirMedecinEnEdition(medecin);
    definirFormulaireEdition({
      nom: medecin.nom || '',
      prenom: medecin.prenom || '',
      specialite: medecin.specialite || 'Médecine générale',
      numero_ordre: medecin.numero_ordre || '',
      telephone: medecin.telephone || '',
      duree_creneau_min: medecin.duree_creneau_min || '30',
      tarif: medecin.tarif !== null && medecin.tarif !== undefined ? medecin.tarif : '',
    });
    definirErreurModalEdition('');
    definirModalEditionOuverte(true);
  };

  // Gestion de la mise à jour d'un médecin
  const gererSoumissionEdition = async (evenement) => {
    evenement.preventDefault();
    definirErreurModalEdition('');
    definirEnvoiEditionEnCours(true);

    try {
      const reponse = await fetch(`${URL_API_MEDECINS}/${medecinEnEdition.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify(formulaireEdition),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(donnees.message || 'Erreur lors de la mise à jour du profil.');
      }

      definirMessageSucces(
        `Le profil du Dr. ${donnees.medecin.prenom} ${donnees.medecin.nom} a été mis à jour.`
      );
      definirModalEditionOuverte(false);
      definirMedecinEnEdition(null);
      chargerMedecins();
    } catch (erreur) {
      definirErreurModalEdition(erreur.message);
    } finally {
      definirEnvoiEditionEnCours(false);
    }
  };

  // Vérifier si l'utilisateur courant peut modifier un médecin donné
  const peutModifierMedecin = (medecin) => {
    if (!estAuthentifie || !utilisateur) return false;
    if (utilisateur.role === 'ADMIN' || utilisateur.role === 'SECRETAIRE') return true;
    if (utilisateur.role === 'MEDECIN' && utilisateur.id === medecin.utilisateur_id) return true;
    return false;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      {/* En-tête de la page */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 mb-2">
            Équipe Médicale EasyMedic
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Annuaire des Médecins
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-1">
            Recherchez un praticien par son nom, prénom ou sa spécialité médicale.
          </p>
        </div>

        {peutAjouterMedecin && (
          <button
            type="button"
            onClick={() => {
              definirErreurModalAjout('');
              definirModalAjoutOuverte(true);
            }}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl font-medium text-sm text-white bg-teal-600 hover:bg-teal-700 shadow-sm hover:shadow transition-all cursor-pointer shrink-0"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            Ajouter un médecin
          </button>
        )}
      </div>

      {/* Messages de retour globaux */}
      {messageSucces && (
        <div className="mb-6 p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-sm flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-teal-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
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
            className="text-teal-600 hover:text-teal-900 font-bold ml-4"
          >
            &times;
          </button>
        </div>
      )}

      {messageErreur && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <span>{messageErreur}</span>
          <button
            type="button"
            onClick={() => definirMessageErreur('')}
            className="text-rose-600 hover:text-rose-900 font-bold ml-4"
          >
            &times;
          </button>
        </div>
      )}

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Recherche textuelle */}
          <div className="md:col-span-2 relative">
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
              value={rechercheTexte}
              onChange={(e) => definirRechercheTexte(e.target.value)}
              placeholder="Rechercher par nom, prénom ou spécialité..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm bg-slate-50 focus:bg-white transition-colors"
            />
          </div>

          {/* Sélecteur de spécialité */}
          <div>
            <select
              value={specialiteSelectionnee}
              onChange={(e) => definirSpecialiteSelectionnee(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm bg-slate-50 focus:bg-white transition-colors"
            >
              <option value="">Toutes les spécialités</option>
              {toutesLesSpecialites.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Puces de spécialités populaires pour accès rapide */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-400 mr-1">Filtre rapide :</span>
          <button
            type="button"
            onClick={() => definirSpecialiteSelectionnee('')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              specialiteSelectionnee === ''
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tous
          </button>
          {toutesLesSpecialites.slice(0, 6).map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() =>
                definirSpecialiteSelectionnee(
                  specialiteSelectionnee === spec ? '' : spec
                )
              }
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                specialiteSelectionnee === spec
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des cartes de médecins */}
      {chargement ? (
        <div className="text-center py-16">
          <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Chargement des praticiens...</p>
        </div>
      ) : listeMedecins.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-800">Aucun médecin trouvé</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Aucun praticien ne correspond à vos critères de recherche. Essayez de réinitialiser vos filtres.
          </p>
          {(rechercheTexte || specialiteSelectionnee) && (
            <button
              type="button"
              onClick={() => {
                definirRechercheTexte('');
                definirSpecialiteSelectionnee('');
              }}
              className="mt-4 inline-flex items-center px-4 py-2 rounded-xl text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listeMedecins.map((medecin) => (
            <div
              key={medecin.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
            >
              <div className="p-6">
                {/* En-tête de carte avec avatar et badge spécialité */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center space-x-3.5">
                    <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-lg shrink-0">
                      {medecin.prenom?.[0] || 'D'}
                      {medecin.nom?.[0] || 'R'}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                        Dr. {medecin.prenom} {medecin.nom}
                      </h3>
                      <p className="text-xs text-slate-500">
                        N° Ordre : <span className="font-mono text-slate-700 font-medium">{medecin.numero_ordre}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Badge spécialité */}
                <div className="mb-4">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                    {medecin.specialite}
                  </span>
                </div>

                {/* Coordonnées */}
                <div className="space-y-2 text-xs text-slate-600 mb-6 bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center space-x-2">
                    <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                    <span className="truncate">{medecin.email || 'Email non renseigné'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    <span>{medecin.telephone || 'Téléphone non communiqué'}</span>
                  </div>
                </div>

                {/* Détails consultation : Durée & Tarif */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                  <div className="bg-slate-50 p-2.5 rounded-xl text-center">
                    <span className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                      Consultation
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      {medecin.duree_creneau_min ? `${medecin.duree_creneau_min} min` : '30 min'}
                    </span>
                  </div>
                  <div className="bg-teal-50/60 p-2.5 rounded-xl text-center">
                    <span className="block text-[11px] font-medium text-teal-700 uppercase tracking-wider">
                      Tarif
                    </span>
                    <span className="text-sm font-bold text-teal-900">
                      {medecin.tarif !== null && medecin.tarif !== undefined
                        ? `${parseFloat(medecin.tarif).toFixed(2)} DH`
                        : 'Non précisé'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions sur la carte du médecin */}
              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link
                  to={`/prendre-rdv?medecinId=${medecin.id}`}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                >
                  Prendre rendez-vous
                </Link>

                {peutModifierMedecin(medecin) && (
                  <button
                    type="button"
                    onClick={() => ouvrirModalEdition(medecin)}
                    className="inline-flex items-center text-xs font-medium text-teal-700 hover:text-teal-900 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                    Modifier la fiche
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modale d'ajout d'un nouveau médecin (SECRETAIRE, ADMIN) */}
      {modalAjoutOuverte && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-900">
                Ajouter un nouveau médecin
              </h2>
              <button
                type="button"
                onClick={() => definirModalAjoutOuverte(false)}
                className="text-slate-400 hover:text-slate-600 text-2xl font-semibold leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {erreurModalAjout && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {erreurModalAjout}
              </div>
            )}

            <form onSubmit={gererSoumissionAjout} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formulaireAjout.prenom}
                    onChange={(e) =>
                      definirFormulaireAjout({ ...formulaireAjout, prenom: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="Jean"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formulaireAjout.nom}
                    onChange={(e) =>
                      definirFormulaireAjout({ ...formulaireAjout, nom: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="Dupont"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Adresse courriel *
                  </label>
                  <input
                    type="email"
                    required
                    value={formulaireAjout.email}
                    onChange={(e) =>
                      definirFormulaireAjout({ ...formulaireAjout, email: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="dr.dupont@easymedic.fr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mot de passe initial *
                  </label>
                  <input
                    type="password"
                    required
                    value={formulaireAjout.mot_de_passe}
                    onChange={(e) =>
                      definirFormulaireAjout({
                        ...formulaireAjout,
                        mot_de_passe: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="Minimum 6 caractères"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spécialité médicale *
                  </label>
                  <select
                    value={formulaireAjout.specialite}
                    onChange={(e) =>
                      definirFormulaireAjout({
                        ...formulaireAjout,
                        specialite: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {SPECIALITES_COURANTES.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Numéro d'Ordre *
                  </label>
                  <input
                    type="text"
                    required
                    value={formulaireAjout.numero_ordre}
                    onChange={(e) =>
                      definirFormulaireAjout({
                        ...formulaireAjout,
                        numero_ordre: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none font-mono"
                    placeholder="RPPS / ORD-12345"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formulaireAjout.telephone}
                    onChange={(e) =>
                      definirFormulaireAjout({
                        ...formulaireAjout,
                        telephone: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="01 23 45 67 89"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Durée créneau (min)
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="5"
                    value={formulaireAjout.duree_creneau_min}
                    onChange={(e) =>
                      definirFormulaireAjout({
                        ...formulaireAjout,
                        duree_creneau_min: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarif (DH)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={formulaireAjout.tarif}
                    onChange={(e) =>
                      definirFormulaireAjout({
                        ...formulaireAjout,
                        tarif: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="200.00"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => definirModalAjoutOuverte(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoiAjoutEnCours}
                  className="px-5 py-2 rounded-xl text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {envoiAjoutEnCours ? 'Enregistrement...' : 'Enregistrer le médecin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale d'édition d'un médecin */}
      {modalEditionOuverte && medecinEnEdition && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-900">
                Modifier la fiche du Dr. {medecinEnEdition.prenom} {medecinEnEdition.nom}
              </h2>
              <button
                type="button"
                onClick={() => {
                  definirModalEditionOuverte(false);
                  definirMedecinEnEdition(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-2xl font-semibold leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {erreurModalEdition && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {erreurModalEdition}
              </div>
            )}

            <form onSubmit={gererSoumissionEdition} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prénom
                  </label>
                  <input
                    type="text"
                    required
                    value={formulaireEdition.prenom}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        prenom: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nom
                  </label>
                  <input
                    type="text"
                    required
                    value={formulaireEdition.nom}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        nom: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spécialité
                  </label>
                  <select
                    value={formulaireEdition.specialite}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        specialite: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {toutesLesSpecialites.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Numéro d'Ordre
                  </label>
                  <input
                    type="text"
                    required
                    value={formulaireEdition.numero_ordre}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        numero_ordre: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formulaireEdition.telephone}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        telephone: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Durée créneau (min)
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="5"
                    value={formulaireEdition.duree_creneau_min}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        duree_creneau_min: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarif (DH)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={formulaireEdition.tarif}
                    onChange={(e) =>
                      definirFormulaireEdition({
                        ...formulaireEdition,
                        tarif: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="200.00"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    definirModalEditionOuverte(false);
                    definirMedecinEnEdition(null);
                  }}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoiEditionEnCours}
                  className="px-5 py-2 rounded-xl text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {envoiEditionEnCours ? 'Mise à jour...' : 'Sauvegarder les modifications'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
