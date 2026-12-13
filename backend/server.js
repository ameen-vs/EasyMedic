// Point d'entrée principal du serveur EasyMedic
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import poolConnexions, {
  testerConnexion,
  migrerSchemaRendezVous,
  migrerSchemaConsultations,
} from './config/db.js';
import routesAuthentification from './routes/authRoutes.js';
import routesPatients from './routes/patientRoutes.js';
import routesMedecins from './routes/medecinRoutes.js';
import routesContact from './routes/contactRoutes.js';
import routesDisponibilites from './routes/disponibiliteRoutes.js';
import routesRendezVous from './routes/rendezVousRoutes.js';
import routesAgenda from './routes/agendaRoutes.js';
import routesConsultations from './routes/consultationRoutes.js';

// Chargement des variables d'environnement
dotenv.config();

const application = express();
const portServeur = process.env.PORT || 5000;

// Configuration des intergiciels (middlewares)
application.use(cors());
application.use(express.json());

// Montage des routes d'authentification et métiers
application.use('/api/auth', routesAuthentification);
application.use('/api/patients', routesPatients);
application.use('/api/medecins', routesMedecins);
application.use('/api/contact', routesContact);
application.use('/api/disponibilites', routesDisponibilites);
application.use('/api/rendez-vous', routesRendezVous);
application.use('/api/agenda', routesAgenda);
application.use('/api/consultations', routesConsultations);

// Route de test d'état de santé du service
application.get('/api/sante', (requete, reponse) => {
  reponse.status(200).json({
    statut: 'OK',
    message: 'API EasyMedic opérationnelle',
  });
});

// Lancement du serveur et vérification de la base de données
application.listen(portServeur, async () => {
  console.log(`Serveur EasyMedic en écoute sur le port ${portServeur}`);
  const estConnecte = await testerConnexion();
  if (estConnecte) {
    await migrerSchemaRendezVous();
    await migrerSchemaConsultations();
  }
});
