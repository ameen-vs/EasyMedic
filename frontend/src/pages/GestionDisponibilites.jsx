// Page de gestion des disponibilités des médecins et aperçu en direct des créneaux libres
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const URL_API = 'http://localhost:5000/api';

const JOURS_SEMAINE = [
  { valeur: 1, libelle: 'Lundi' },
  { valeur: 2, libelle: 'Mardi' },
  { valeur: 3, libelle: 'Mercredi' },
  { valeur: 4, libelle: 'Jeudi' },
  { valeur: 5, libelle: 'Vendredi' },
  { valeur: 6, libelle: 'Samedi' },
  { valeur: 7, libelle: 'Dimanche' },
];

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

const obtenirLibelleJour = (numeroJour) => {
  const trouve = JOURS_SEMAINE.find((j) => j.valeur === Number(numeroJour));
  return trouve ? trouve.libelle : `Jour ${numeroJour}`;
};

export default function GestionDisponibilites() {
  const { utilisateur, jeton } = useAuth();
  const estSecretaireOuAdmin =
    utilisateur?.role === 'SECRETAIRE' || utilisateur?.role === 'ADMIN';

  // Sélection du médecin
  const [listeMedecins, definirListeMedecins] = useState([]);
  const [medecinSelectionneId, definirMedecinSelectionneId] = useState(
    utilisateur?.role === 'MEDECIN' && utilisateur?.medecin_id
      ? String(utilisateur.medecin_id)
      : ''
  );
  const [chargementMedecins, definirChargementMedecins] = useState(false);

  // Données de disponibilités
  const [horairesHebdomadaires, definirHorairesHebdomadaires] = useState([]);
  const [conges, definirConges] = useState([]);
  const [dureeCreneauMin, definirDureeCreneauMin] = useState(30);
  const [chargementDisponibilites, definirChargementDisponibilites] = useState(false);

  // Messages de retour
  const [messageSucces, definirMessageSucces] = useState('');
  const [messageErreur, definirMessageErreur] = useState('');

  // Formulaire horaire hebdomadaire (OUVERT)
  const [jourSemaine, definirJourSemaine] = useState('1');
  const [heureDebutOuvert, definirHeureDebutOuvert] = useState('09:00');
  const [heureFinOuvert, definirHeureFinOuvert] = useState('12:00');
  const [envoiOuvert, definirEnvoiOuvert] = useState(false);

  // Formulaire congé / indisponibilité (CONGE)
  const [dateConge, definirDateConge] = useState(obtenirDateAujourdhui());
  const [heureDebutConge, definirHeureDebutConge] = useState('08:00');
  const [heureFinConge, definirHeureFinConge] = useState('18:00');
  const [descriptionConge, definirDescriptionConge] = useState('');
  const [envoiConge, definirEnvoiConge] = useState(false);

  // Simulateur de créneaux libres
  const [dateSimulation, definirDateSimulation] = useState(obtenirDateAujourdhui());
  const [creneauxLibres, definirCreneauxLibres] = useState([]);
  const [chargementCreneaux, definirChargementCreneaux] = useState(false);
  const [erreurCreneaux, definirErreurCreneaux] = useState('');

  // Chargement initial de la liste des médecins pour SECRETAIRE / ADMIN
  useEffect(() => {
    if (!estSecretaireOuAdmin) {
      if (utilisateur?.role === 'MEDECIN' && utilisateur?.medecin_id) {
        definirMedecinSelectionneId(String(utilisateur.medecin_id));
      }
      return;
    }

    const chargerMedecins = async () => {
      definirChargementMedecins(true);
      try {
        const reponse = await fetch(`${URL_API}/medecins`);
        const donnees = await reponse.json();
        if (reponse.ok && Array.isArray(donnees.medecins)) {
          definirListeMedecins(donnees.medecins);
          if (donnees.medecins.length > 0) {
            definirMedecinSelectionneId((actuel) =>
              actuel || String(donnees.medecins[0].id)
            );
          }
        }
      } catch {
        definirMessageErreur('Impossible de charger la liste des médecins.');
      } finally {
        definirChargementMedecins(false);
      }
    };

    chargerMedecins();
  }, [estSecretaireOuAdmin, utilisateur]);

  // Chargement des disponibilités du médecin sélectionné
  const chargerDisponibilites = useCallback(async () => {
    if (!medecinSelectionneId) return;
    definirChargementDisponibilites(true);
    try {
      const reponse = await fetch(
        `${URL_API}/disponibilites/medecin/${medecinSelectionneId}`
      );
      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Erreur lors du chargement des disponibilités.');
      }
      definirHorairesHebdomadaires(donnees.horaires_hebdomadaires || []);
      definirConges(donnees.conges || []);
      if (donnees.medecin?.duree_creneau_min) {
        definirDureeCreneauMin(donnees.medecin.duree_creneau_min);
      }
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirChargementDisponibilites(false);
    }
  }, [medecinSelectionneId]);

  // Chargement des créneaux libres pour la date simulée
  const chargerCreneauxSimules = useCallback(async () => {
    if (!medecinSelectionneId || !dateSimulation) {
      definirCreneauxLibres([]);
      return;
    }
    definirChargementCreneaux(true);
    definirErreurCreneaux('');
    try {
      const reponse = await fetch(
        `${URL_API}/disponibilites/creneaux/${medecinSelectionneId}?date=${encodeURIComponent(
          dateSimulation
        )}`
      );
      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Erreur lors du calcul des créneaux.');
      }
      definirCreneauxLibres(donnees.creneaux || []);
      if (donnees.duree_creneau_min) {
        definirDureeCreneauMin(donnees.duree_creneau_min);
      }
    } catch (erreur) {
      definirErreurCreneaux(erreur.message);
      definirCreneauxLibres([]);
    } finally {
      definirChargementCreneaux(false);
    }
  }, [medecinSelectionneId, dateSimulation]);

  useEffect(() => {
    chargerDisponibilites();
  }, [chargerDisponibilites]);

  useEffect(() => {
    chargerCreneauxSimules();
  }, [chargerCreneauxSimules]);

  // Ajout d'une plage horaire hebdomadaire récurrente (OUVERT)
  const gererAjoutHoraire = async (evenement) => {
    evenement.preventDefault();
    definirMessageSucces('');
    definirMessageErreur('');
    definirEnvoiOuvert(true);

    try {
      const corps = {
        type_flux: 'OUVERT',
        jour_semaine: Number(jourSemaine),
        heure_debut: heureDebutOuvert,
        heure_fin: heureFinOuvert,
      };

      if (estSecretaireOuAdmin) {
        corps.medecin_id = Number(medecinSelectionneId);
      }

      const reponse = await fetch(`${URL_API}/disponibilites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify(corps),
      });

      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible d’ajouter la plage horaire.');
      }

      definirMessageSucces(donnees.message || 'Plage horaire ajoutée avec succès.');
      await chargerDisponibilites();
      await chargerCreneauxSimules();
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirEnvoiOuvert(false);
    }
  };

  // Ajout d'un congé / indisponibilité ponctuelle (CONGE)
  const gererAjoutConge = async (evenement) => {
    evenement.preventDefault();
    definirMessageSucces('');
    definirMessageErreur('');
    definirEnvoiConge(true);

    try {
      const corps = {
        type_flux: 'CONGE',
        date_specifique: dateConge,
        heure_debut: heureDebutConge,
        heure_fin: heureFinConge,
        description: descriptionConge.trim(),
      };

      if (estSecretaireOuAdmin) {
        corps.medecin_id = Number(medecinSelectionneId);
      }

      const reponse = await fetch(`${URL_API}/disponibilites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jeton}`,
        },
        body: JSON.stringify(corps),
      });

      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible d’ajouter le congé.');
      }

      definirMessageSucces(donnees.message || 'Congé enregistré avec succès.');
      definirDescriptionConge('');
      await chargerDisponibilites();
      await chargerCreneauxSimules();
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    } finally {
      definirEnvoiConge(false);
    }
  };

  // Suppression d'une règle de disponibilité ou d'un congé
  const gererSuppression = async (idDisponibilite) => {
    definirMessageSucces('');
    definirMessageErreur('');

    try {
      const reponse = await fetch(`${URL_API}/disponibilites/${idDisponibilite}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${jeton}`,
        },
      });

      const donnees = await reponse.json();
      if (!reponse.ok) {
        throw new Error(donnees.message || 'Impossible de supprimer cette plage.');
      }

      definirMessageSucces(donnees.message || 'Disponibilité supprimée avec succès.');
      await chargerDisponibilites();
      await chargerCreneauxSimules();
    } catch (erreur) {
      definirMessageErreur(erreur.message);
    }
  };

  const medecinActif = estSecretaireOuAdmin
    ? listeMedecins.find((m) => String(m.id) === String(medecinSelectionneId))
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 w-full">
      {/* En-tête et Bloc 1 : Sélection du médecin */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-slate-900">
                Gestion des disponibilités
              </h1>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                Créneaux de {dureeCreneauMin} min
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Configurez les horaires hebdomadaires d’ouverture, les congés ponctuels et testez les créneaux disponibles en direct.
            </p>
          </div>

          <Link
            to={utilisateur?.role === 'MEDECIN' ? '/espace-medecin' : '/espace-secretaire'}
            className="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors self-start md:self-auto"
          >
            Retour à mon espace
          </Link>
        </div>

        {/* Sélecteur de médecin pour SECRETAIRE / ADMIN ou affichage du profil MEDECIN */}
        <div className="mt-6 pt-6 border-t border-slate-100">
          {estSecretaireOuAdmin ? (
            <div className="max-w-md">
              <label
                htmlFor="select-medecin"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Praticien sélectionné
              </label>
              {chargementMedecins ? (
                <p className="text-sm text-slate-500">Chargement des médecins...</p>
              ) : (
                <select
                  id="select-medecin"
                  value={medecinSelectionneId}
                  onChange={(e) => {
                    definirMedecinSelectionneId(e.target.value);
                    definirMessageSucces('');
                    definirMessageErreur('');
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                >
                  {listeMedecins.length === 0 && (
                    <option value="">Aucun médecin disponible</option>
                  )}
                  {listeMedecins.map((medecin) => (
                    <option key={medecin.id} value={medecin.id}>
                      Dr. {medecin.prenom} {medecin.nom} — {medecin.specialite}
                    </option>
                  ))}
                </select>
              )}
              {medecinActif && (
                <p className="text-xs text-slate-500 mt-1.5">
                  Durée de consultation configurée :{' '}
                  <span className="font-semibold text-teal-700">
                    {medecinActif.duree_creneau_min || 30} minutes
                  </span>
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-3 text-sm text-slate-700">
              <span className="font-semibold text-teal-700">
                Dr. {utilisateur?.prenom} {utilisateur?.nom}
              </span>
              {utilisateur?.specialite && (
                <span className="text-slate-500">({utilisateur.specialite})</span>
              )}
            </div>
          )}
        </div>

        {/* Alertes de succès ou d'erreur */}
        {messageSucces && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {messageSucces}
          </div>
        )}
        {messageErreur && (
          <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            {messageErreur}
          </div>
        )}
      </div>

      {/* Bloc 2 : Horaires hebdomadaires récurrents et Congés ponctuels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Colonne gauche : Horaires hebdomadaires récurrents (OUVERT) */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Horaires hebdomadaires récurrents
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Définissez les plages d’ouverture habituelles pour chaque jour de la semaine.
            </p>
          </div>

          <form onSubmit={gererAjoutHoraire} className="space-y-4 bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div>
              <label
                htmlFor="jour-semaine"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Jour de la semaine
              </label>
              <select
                id="jour-semaine"
                value={jourSemaine}
                onChange={(e) => definirJourSemaine(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {JOURS_SEMAINE.map((jour) => (
                  <option key={jour.valeur} value={jour.valeur}>
                    {jour.libelle}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="heure-debut-ouvert"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Heure de début
                </label>
                <input
                  id="heure-debut-ouvert"
                  type="time"
                  required
                  value={heureDebutOuvert}
                  onChange={(e) => definirHeureDebutOuvert(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label
                  htmlFor="heure-fin-ouvert"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Heure de fin
                </label>
                <input
                  id="heure-fin-ouvert"
                  type="time"
                  required
                  value={heureFinOuvert}
                  onChange={(e) => definirHeureFinOuvert(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={envoiOuvert || !medecinSelectionneId}
              className="w-full rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-sm py-2.5 px-4 transition-colors cursor-pointer"
            >
              {envoiOuvert ? 'Enregistrement...' : 'Ajouter cette plage horaire'}
            </button>
          </form>

          {/* Liste des horaires hebdomadaires */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-700">
              Plages enregistrées ({horairesHebdomadaires.length})
            </h3>
            {chargementDisponibilites ? (
              <p className="text-sm text-slate-500">Chargement en cours...</p>
            ) : horairesHebdomadaires.length === 0 ? (
              <p className="text-sm text-slate-500 bg-slate-50 rounded-xl p-4 border border-dashed border-slate-200">
                Aucun horaire hebdomadaire défini pour ce médecin.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {horairesHebdomadaires.map((plage) => (
                  <li
                    key={plage.id}
                    className="flex items-center justify-between px-4 py-3 bg-white hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                        {obtenirLibelleJour(plage.jour_semaine)}
                      </span>
                      <span className="text-sm font-medium text-slate-800">
                        {plage.heure_debut} &ndash; {plage.heure_fin}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => gererSuppression(plage.id)}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      Supprimer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Colonne droite : Congés / Indisponibilités ponctuelles (CONGE) */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Congés et indisponibilités ponctuelles
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bloquez une date précise (journée entière ou créneau horaire) pour exclure ces heures.
            </p>
          </div>

          <form onSubmit={gererAjoutConge} className="space-y-4 bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div>
              <label
                htmlFor="date-conge"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Date concernée
              </label>
              <input
                id="date-conge"
                type="date"
                required
                value={dateConge}
                onChange={(e) => definirDateConge(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="heure-debut-conge"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Heure de début
                </label>
                <input
                  id="heure-debut-conge"
                  type="time"
                  required
                  value={heureDebutConge}
                  onChange={(e) => definirHeureDebutConge(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label
                  htmlFor="heure-fin-conge"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Heure de fin
                </label>
                <input
                  id="heure-fin-conge"
                  type="time"
                  required
                  value={heureFinConge}
                  onChange={(e) => definirHeureFinConge(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="description-conge"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Motif / Description
              </label>
              <input
                id="description-conge"
                type="text"
                maxLength={255}
                value={descriptionConge}
                onChange={(e) => definirDescriptionConge(e.target.value)}
                placeholder="Ex. : Réunion d'équipe, Congé, RDV téléphonique (Nom du patient)..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <button
              type="submit"
              disabled={envoiConge || !medecinSelectionneId}
              className="w-full rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-sm py-2.5 px-4 transition-colors cursor-pointer"
            >
              {envoiConge ? 'Enregistrement...' : 'Ajouter cette indisponibilité'}
            </button>
          </form>

          {/* Liste des congés */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-700">
              Indisponibilités enregistrées ({conges.length})
            </h3>
            {chargementDisponibilites ? (
              <p className="text-sm text-slate-500">Chargement en cours...</p>
            ) : conges.length === 0 ? (
              <p className="text-sm text-slate-500 bg-slate-50 rounded-xl p-4 border border-dashed border-slate-200">
                Aucun congé ou absence ponctuelle enregistré.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {conges.map((conge) => (
                  <li
                    key={conge.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-slate-50 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                          {formaterDateFr(conge.date_specifique)}
                        </span>
                        <span className="text-sm font-medium text-slate-800">
                          {conge.heure_debut} &ndash; {conge.heure_fin}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {conge.description && conge.description.trim()
                            ? conge.description
                            : 'Indisponibilité ponctuelle'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => gererSuppression(conge.id)}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      Supprimer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Bloc 3 : Simulateur / Aperçu en direct des créneaux libres */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Aperçu en direct des créneaux libres
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Sélectionnez une date pour vérifier les créneaux calculés automatiquement selon les horaires, congés et rendez-vous existants.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div>
              <label
                htmlFor="date-simulation"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Date à tester
              </label>
              <input
                id="date-simulation"
                type="date"
                value={dateSimulation}
                onChange={(e) => definirDateSimulation(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <button
              type="button"
              onClick={chargerCreneauxSimules}
              disabled={chargementCreneaux || !medecinSelectionneId}
              className="mt-5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 font-semibold text-sm px-4 py-2 transition-colors cursor-pointer"
            >
              Actualiser
            </button>
          </div>
        </div>

        {erreurCreneaux && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            {erreurCreneaux}
          </div>
        )}

        {chargementCreneaux ? (
          <p className="text-sm text-slate-500">Calcul des créneaux disponibles...</p>
        ) : creneauxLibres.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            Aucun créneau libre disponible pour le {formaterDateFr(dateSimulation)}.
          </div>
        ) : (
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-3">
              {creneauxLibres.length} créneau(x) disponible(s) le {formaterDateFr(dateSimulation)} :
            </p>
            <div className="flex flex-wrap gap-2.5">
              {creneauxLibres.map((creneau) => (
                <span
                  key={`${creneau.heure_debut}-${creneau.heure_fin}`}
                  className="inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold bg-teal-50 text-teal-800 border border-teal-200"
                >
                  {creneau.heure_debut} &ndash; {creneau.heure_fin}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
