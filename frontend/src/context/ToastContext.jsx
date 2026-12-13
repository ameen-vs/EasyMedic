// Contexte global de notifications toast pour EasyMedic
import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

let compteurToast = 0;

export function FournisseurToast({ children }) {
  const [toasts, definirToasts] = useState([]);

  const retirerToast = useCallback((id) => {
    definirToasts((precedent) => precedent.filter((t) => t.id !== id));
  }, []);

  const ajouterToast = useCallback(
    ({ titre, message, type = 'info', duree = 4200 }) => {
      compteurToast += 1;
      const id = `toast-${compteurToast}-${Date.now()}`;

      definirToasts((precedent) => [
        ...precedent.slice(-3),
        { id, titre, message, type },
      ]);

      if (duree > 0) {
        setTimeout(() => {
          retirerToast(id);
        }, duree);
      }

      return id;
    },
    [retirerToast]
  );

  const valeur = {
    toasts,
    retirerToast,
    succes: (message, titre = 'Succès') =>
      ajouterToast({ titre, message, type: 'succes' }),
    erreur: (message, titre = 'Erreur') =>
      ajouterToast({ titre, message, type: 'erreur', duree: 5200 }),
    info: (message, titre = 'Information') =>
      ajouterToast({ titre, message, type: 'info' }),
  };

  return <ToastContext.Provider value={valeur}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const contexte = useContext(ToastContext);
  if (!contexte) {
    throw new Error('useToast doit être utilisé dans un FournisseurToast.');
  }
  return contexte;
}
