// Contexte d'authentification globale pour EasyMedic
import React, { createContext, useContext, useState, useEffect } from 'react';

// Création du contexte d'authentification
const ContexteAuthentification = createContext(null);

// Adresse de base de l'API backend
const URL_API_AUTHENTIFICATION = 'http://localhost:5000/api/auth';

/**
 * Fournisseur du contexte d'authentification
 */
export const FournisseurAuth = ({ children }) => {
  // États réactifs d'authentification
  const [jeton, definirJeton] = useState(() => {
    return localStorage.getItem('easymedic_token') || null;
  });

  const [utilisateur, definirUtilisateur] = useState(() => {
    const donneesSauvegardees = localStorage.getItem('easymedic_utilisateur');
    if (donneesSauvegardees) {
      try {
        return JSON.parse(donneesSauvegardees);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [chargementInitial, definirChargementInitial] = useState(true);

  // Synchronisation et vérification de la validité du profil au montage
  useEffect(() => {
    const synchroniserProfil = async () => {
      const jetonActuel = localStorage.getItem('easymedic_token');

      if (!jetonActuel) {
        definirChargementInitial(false);
        return;
      }

      try {
        const reponse = await fetch(`${URL_API_AUTHENTIFICATION}/profil`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jetonActuel}`,
          },
        });

        if (reponse.ok) {
          const donnees = await reponse.json();
          definirUtilisateur(donnees.utilisateur);
          localStorage.setItem('easymedic_utilisateur', JSON.stringify(donnees.utilisateur));
        } else {
          // Jeton invalide ou expiré
          deconnexion();
        }
      } catch (erreur) {
        console.warn('Impossible de synchroniser le profil avec le serveur :', erreur.message);
      } finally {
        definirChargementInitial(false);
      }
    };

    synchroniserProfil();
  }, []);

  /**
   * Action de connexion utilisateur
   */
  const connexion = async (email, motDePasse) => {
    const reponse = await fetch(`${URL_API_AUTHENTIFICATION}/connexion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        mot_de_passe: motDePasse,
      }),
    });

    const donnees = await reponse.json();

    if (!reponse.ok) {
      throw new Error(donnees.message || 'Échec de la connexion.');
    }

    const jetonRecu = donnees.token || donnees.jeton;
    const utilisateurRecu = donnees.utilisateur;

    // Persistance dans le stockage local
    localStorage.setItem('easymedic_token', jetonRecu);
    localStorage.setItem('easymedic_utilisateur', JSON.stringify(utilisateurRecu));

    definirJeton(jetonRecu);
    definirUtilisateur(utilisateurRecu);

    return utilisateurRecu;
  };

  /**
   * Action d'inscription d'un nouveau patient
   */
  const inscription = async (donneesFormulaire) => {
    const reponse = await fetch(`${URL_API_AUTHENTIFICATION}/inscription`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donneesFormulaire),
    });

    const donnees = await reponse.json();

    if (!reponse.ok) {
      throw new Error(donnees.message || 'Échec de l’inscription.');
    }

    const jetonRecu = donnees.token || donnees.jeton;
    const utilisateurRecu = donnees.utilisateur;

    // Persistance dans le stockage local
    localStorage.setItem('easymedic_token', jetonRecu);
    localStorage.setItem('easymedic_utilisateur', JSON.stringify(utilisateurRecu));

    definirJeton(jetonRecu);
    definirUtilisateur(utilisateurRecu);

    return utilisateurRecu;
  };

  /**
   * Action de déconnexion utilisateur
   */
  const deconnexion = () => {
    localStorage.removeItem('easymedic_token');
    localStorage.removeItem('easymedic_utilisateur');
    definirJeton(null);
    definirUtilisateur(null);
  };

  const valeurFournie = {
    utilisateur,
    jeton,
    token: jeton,
    estAuthentifie: !!utilisateur && !!jeton,
    chargementInitial,
    connexion,
    inscription,
    deconnexion,
  };

  return (
    <ContexteAuthentification.Provider value={valeurFournie}>
      {children}
    </ContexteAuthentification.Provider>
  );
};

/**
 * Hook personnalisé pour consommer le contexte d'authentification
 */
export const useAuth = () => {
  const contexte = useContext(ContexteAuthentification);
  if (!contexte) {
    throw new Error('useAuth doit être utilisé à l’intérieur d’un FournisseurAuth.');
  }
  return contexte;
};

// Alias francophone
export const utiliserAuth = useAuth;

export default ContexteAuthentification;
