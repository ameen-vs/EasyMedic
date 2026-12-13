// Intergiciel d'authentification et de contrôle d'accès basé sur les rôles
import jsonwebtoken from 'jsonwebtoken';

// Clé secrète pour la signature et la vérification des jetons JWT
const cleSecreteJwt = process.env.JWT_SECRET || 'easymedic_cle_secrete_2026';

/**
 * Intergiciel vérifiant la présence et la validité du jeton JWT dans les en-têtes
 */
export const verifierToken = (requete, reponse, suivant) => {
  const enTeteAutorisation = requete.headers.authorization || requete.headers.Authorization;

  if (!enTeteAutorisation || !enTeteAutorisation.startsWith('Bearer ')) {
    return reponse.status(401).json({
      message: 'Accès non autorisé : jeton d’authentification manquant ou format invalide.',
    });
  }

  const jeton = enTeteAutorisation.split(' ')[1];

  try {
    const chargeUtile = jsonwebtoken.verify(jeton, cleSecreteJwt);
    requete.utilisateur = {
      id: chargeUtile.id,
      email: chargeUtile.email,
      role: chargeUtile.role,
    };
    return suivant();
  } catch (erreur) {
    return reponse.status(401).json({
      message: 'Accès non autorisé : jeton expiré ou non valide.',
      erreur: erreur.message,
    });
  }
};

/**
 * Intergiciel pour filtrer l'accès selon les rôles autorisés
 * @param  {...string} rolesAutorises - Liste des rôles ayant accès à la ressource
 */
export const autoriserRoles = (...rolesAutorises) => {
  return (requete, reponse, suivant) => {
    if (!requete.utilisateur) {
      return reponse.status(401).json({
        message: 'Accès non autorisé : utilisateur non authentifié.',
      });
    }

    if (!rolesAutorises.includes(requete.utilisateur.role)) {
      return reponse.status(403).json({
        message: 'Accès refusé : privilèges insuffisants.',
      });
    }

    return suivant();
  };
};

export default {
  verifierToken,
  autoriserRoles,
};
