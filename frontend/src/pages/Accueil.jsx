// Page d'accueil de la plateforme EasyMedic
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { MotionSection, EASING_CLINICAL } from '../components/MotionPrimitives';
import ScrollBackdrop from '../components/ScrollBackdrop';
import EspacesShowcase from '../components/EspacesShowcase';

const URL_API_MEDECINS = 'http://localhost:5000/api/medecins';
const MAX_CHIPS_SPECIALITES = 6;
const MAX_RESULTATS_POPOVER = 4;

export default function Accueil() {
  const { estAuthentifie, utilisateur } = useAuth();
  const navigate = useNavigate();

  // État Section 3 (#specialites) : recherche en direct & spécialités réelles
  const [termeRecherche, setTermeRecherche] = useState('');
  const [specialitesDisponibles, setSpecialitesDisponibles] = useState([]);
  const [specialitesChargees, setSpecialitesChargees] = useState(false);
  const [resultatsLive, setResultatsLive] = useState([]);
  const [rechercheEnCours, setRechercheEnCours] = useState(false);
  const [popoverOuvert, setPopoverOuvert] = useState(false);
  const [erreurReseau, setErreurReseau] = useState(false);
  const conteneurRechercheRef = useRef(null);

  // Chargement unique des spécialités réelles depuis l'API publique
  useEffect(() => {
    const controller = new AbortController();

    const chargerSpecialites = async () => {
      try {
        const reponse = await fetch(URL_API_MEDECINS, { signal: controller.signal });
        if (!reponse.ok) return;
        const donnees = await reponse.json();
        const liste = Array.isArray(donnees.medecins) ? donnees.medecins : [];
        const compteur = new Map();
        liste.forEach((m) => {
          const spec = typeof m.specialite === 'string' ? m.specialite.trim() : '';
          if (spec) {
            compteur.set(spec, (compteur.get(spec) || 0) + 1);
          }
        });
        const uniques = Array.from(compteur.entries())
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))
          .slice(0, MAX_CHIPS_SPECIALITES)
          .map(([spec]) => spec);
        setSpecialitesDisponibles(uniques);
      } catch {
        // Fallback silencieux si la base est hors ligne
      } finally {
        if (!controller.signal.aborted) {
          setSpecialitesChargees(true);
        }
      }
    };

    void chargerSpecialites();
    return () => controller.abort();
  }, []);

  // Recherche live avec debounce (250ms) et AbortController
  useEffect(() => {
    const query = termeRecherche.trim();
    if (query.length < 2) {
      setResultatsLive([]);
      setRechercheEnCours(false);
      setErreurReseau(false);
      setPopoverOuvert(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setRechercheEnCours(true);
      setErreurReseau(false);
      setPopoverOuvert(true);
      try {
        const url = `${URL_API_MEDECINS}?recherche=${encodeURIComponent(query)}`;
        const reponse = await fetch(url, { signal: controller.signal });
        if (!reponse.ok) {
          setErreurReseau(true);
          setResultatsLive([]);
          return;
        }
        const donnees = await reponse.json();
        const liste = Array.isArray(donnees.medecins) ? donnees.medecins : [];
        setResultatsLive(liste.slice(0, MAX_RESULTATS_POPOVER));
      } catch (erreur) {
        if (erreur.name !== 'AbortError') {
          setErreurReseau(true);
          setResultatsLive([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setRechercheEnCours(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [termeRecherche]);

  // Fermeture du popover au clic extérieur ou avec la touche Échap
  useEffect(() => {
    if (!popoverOuvert) return undefined;

    const handleClickOutside = (event) => {
      if (
        conteneurRechercheRef.current &&
        !conteneurRechercheRef.current.contains(event.target)
      ) {
        setPopoverOuvert(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPopoverOuvert(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOuvert]);

  const gererSoumissionRecherche = (event) => {
    event.preventDefault();
    const query = termeRecherche.trim();
    setPopoverOuvert(false);
    if (query) {
      navigate(`/annuaire-medecins?recherche=${encodeURIComponent(query)}`);
    } else {
      navigate('/annuaire-medecins');
    }
  };

  const obtenirLienRole = (roleCible, cheminEspace) =>
    estAuthentifie && utilisateur?.role === roleCible ? cheminEspace : '/connexion';

  const espaces = [
    {
      badge: 'Patient',
      badgeClass: 'bg-teal-50/90 text-teal-700 border-teal-200/70',
      titre: 'Espace Patient',
      description: 'Rendez-vous et ordonnances en direct.',
      to: obtenirLienRole('PATIENT', '/espace-patient'),
    },
    {
      badge: 'Médecin',
      badgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/70',
      titre: 'Espace Praticien',
      description: 'Agenda, file et consultations.',
      to: obtenirLienRole('MEDECIN', '/espace-medecin'),
    },
    {
      badge: 'Secrétariat',
      badgeClass: 'bg-sky-50/90 text-sky-700 border-sky-200/70',
      titre: 'Secrétariat Médical',
      description: 'Accueil et gestion des plannings.',
      to: obtenirLienRole('SECRETAIRE', '/espace-secretaire'),
    },
  ];

  const scrollToEspaces = (e) => {
    e.preventDefault();
    const section = document.getElementById('espaces');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <ScrollBackdrop
      scrimClassName="bg-gradient-to-b from-white/40 via-white/15 to-white/65"
      bottomGradientClassName="bg-gradient-to-b from-transparent to-[#F2F1F0]"
    >
      {/* Hero avec respiration confortable — titre placé au-dessus de la ligne ECG */}
      <section className="relative bg-transparent min-h-[92svh] flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-[24vh] sm:pb-[26vh] text-center">
        <div className="hero-scroll-exit w-full flex flex-col items-center">
          <MotionSection className="max-w-3xl w-full flex flex-col items-center">
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-light text-slate-900 tracking-tight leading-[1.08] mb-5">
              La santé, simplement{' '}
              <span className="font-semibold text-[#0D9488]">orchestrée.</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 font-normal max-w-xl mx-auto mb-9 leading-relaxed">
              Rendez-vous, dossiers et coordination en temps réel.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
              <motion.div whileTap={{ scale: 0.98 }}>
                <Link
                  to="/annuaire-medecins"
                  className="inline-flex items-center justify-center px-7 py-3.5 rounded-full font-semibold text-sm sm:text-base text-white bg-[#0D9488] hover:bg-teal-700 shadow-sm transition-colors"
                >
                  Trouver un médecin
                </Link>
              </motion.div>

              <a
                href="#espaces"
                onClick={scrollToEspaces}
                className="inline-flex items-center gap-1.5 text-sm sm:text-base font-medium text-slate-700 hover:text-[#0D9488] transition-colors"
              >
                <span>Espace pro</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </MotionSection>
        </div>

        {/* Indicateur de défilement minimal */}
        <a
          href="#espaces"
          onClick={scrollToEspaces}
          aria-label="Découvrir les espaces"
          className="hero-scroll-exit absolute bottom-7 left-1/2 -translate-x-1/2 text-slate-500 hover:text-[#0D9488] transition-colors"
        >
          <motion.svg
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: EASING_CLINICAL }}
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M19 9l-7 7-7-7" />
          </motion.svg>
        </a>
      </section>

      {/* Légère respiration visuelle entre le Hero et la scène #espaces */}
      <div aria-hidden="true" className="h-[8vh]" />

      {/* Section 2 : Accès dédié (scène sticky à pop-up échelonné sur desktop) */}
      <EspacesShowcase espaces={espaces} />

      {/* Section 3 : Recherche de praticien & spécialités réelles */}
      <section
        id="specialites"
        className="w-full max-w-4xl mx-auto min-h-[75svh] flex flex-col justify-center px-4 sm:px-6 lg:px-8 pt-24 pb-36 md:pt-32 md:pb-44 scroll-mt-16"
      >
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.45, ease: EASING_CLINICAL }}
          className="text-2xl sm:text-3xl font-light tracking-tight text-slate-900 text-center mb-8 sm:mb-10"
        >
          Trouver un <span className="font-semibold text-[#0D9488]">praticien.</span>
        </motion.h2>

        {/* Barre de recherche en verre dépoli + popover flottant */}
        <div ref={conteneurRechercheRef} className="relative w-full max-w-2xl mx-auto">
          <form
            onSubmit={gererSoumissionRecherche}
            role="search"
            aria-label="Rechercher un praticien"
            className="flex items-center gap-2 bg-white/75 backdrop-blur-md border border-white/60 ring-1 ring-slate-200/70 rounded-2xl shadow-sm p-2"
          >
            <label htmlFor="accueil-recherche-praticien" className="sr-only">
              Spécialité ou nom du médecin
            </label>
            <svg
              aria-hidden="true"
              className="w-5 h-5 text-slate-400 ml-2.5 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"
              />
            </svg>
            <input
              id="accueil-recherche-praticien"
              type="text"
              value={termeRecherche}
              onChange={(e) => setTermeRecherche(e.target.value)}
              onFocus={() => {
                if (termeRecherche.trim().length >= 2) {
                  setPopoverOuvert(true);
                }
              }}
              placeholder="Spécialité ou nom du médecin…"
              autoComplete="off"
              className="w-full bg-transparent border-0 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none py-2 px-1"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-[#0D9488] hover:bg-teal-700 shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <span className="hidden sm:inline">Rechercher</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>

          {/* Popover de résultats live (positionnement absolu pour ne jamais modifier la hauteur du flux) */}
          <AnimatePresence>
            {popoverOuvert && termeRecherche.trim().length >= 2 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16, ease: EASING_CLINICAL }}
                role="region"
                aria-label="Suggestions de praticiens"
                className="absolute left-0 right-0 top-full mt-2 z-30 rounded-2xl bg-white/85 backdrop-blur-md border border-white/70 ring-1 ring-slate-200/80 shadow-lg overflow-hidden"
              >
                {rechercheEnCours ? (
                  <p className="px-4 py-4 text-sm text-slate-500 text-center">
                    Recherche en cours…
                  </p>
                ) : erreurReseau ? (
                  <p className="px-4 py-4 text-sm text-slate-500 text-center">
                    Aucun résultat disponible pour le moment.
                  </p>
                ) : resultatsLive.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-slate-500 text-center">
                    Aucun praticien trouvé
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200/60">
                    {resultatsLive.map((medecin) => {
                      const nomComplet = `Dr. ${medecin.prenom} ${medecin.nom}`.trim();
                      const queryCible = `${medecin.prenom} ${medecin.nom}`.trim();
                      return (
                        <li key={medecin.id}>
                          <Link
                            to={`/annuaire-medecins?recherche=${encodeURIComponent(queryCible)}`}
                            onClick={() => setPopoverOuvert(false)}
                            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-teal-50/70 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {nomComplet}
                              </p>
                              {medecin.specialite && (
                                <p className="text-xs text-slate-500 truncate">
                                  {medecin.specialite}
                                </p>
                              )}
                            </div>
                            <span aria-hidden="true" className="text-sm text-[#0D9488] shrink-0">
                              →
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="border-t border-slate-200/60 bg-white/50 px-4 py-2.5 text-right">
                  <Link
                    to={`/annuaire-medecins?recherche=${encodeURIComponent(termeRecherche.trim())}`}
                    onClick={() => setPopoverOuvert(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:text-teal-700 transition-colors"
                  >
                    <span>Voir tous les résultats</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Puces de spécialités réelles (ou lien de repli si API indisponible / vide) */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {specialitesDisponibles.length > 0 ? (
            specialitesDisponibles.map((spec) => (
              <Link
                key={spec}
                to={`/annuaire-medecins?specialite=${encodeURIComponent(spec)}`}
                className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-slate-700 bg-white/60 backdrop-blur-md border border-white/60 ring-1 ring-slate-200/70 hover:bg-white/85 hover:text-[#0D9488] hover:ring-teal-200/80 transition-colors"
              >
                {spec}
              </Link>
            ))
          ) : (
            specialitesChargees && (
              <Link
                to="/annuaire-medecins"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0D9488] transition-colors"
              >
                <span>Voir toutes les spécialités</span>
                <span aria-hidden="true">→</span>
              </Link>
            )
          )}
        </div>
      </section>
    </ScrollBackdrop>
  );
}
