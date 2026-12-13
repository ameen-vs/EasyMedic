// Routes pour la gestion des demandes de contact EasyMedic
import express from 'express';
import nodemailer from 'nodemailer';

const routeur = express.Router();

// Expression régulière standard pour valider les adresses e-mail
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Route GET /api/contact/infos
 * Renvoie les coordonnées publiques et informations d'accueil du cabinet
 */
routeur.get('/infos', (requete, reponse) => {
  const coordonneesCabinet = {
    email: process.env.EMAIL_CABINET || 'eeasymedic@gmail.com',
    telephone: '+212 5 22 00 11 22',
    adresse: '123 Boulevard Mohammed V, Quartier des Hôpitaux, Casablanca, Maroc',
    horaires: 'Du Lundi au Vendredi : 08h30 - 18h30 | Samedi : 09h00 - 13h00',
    fermeture: 'Dimanche et jours fériés',
  };

  return reponse.status(200).json(coordonneesCabinet);
});

/**
 * Route POST /api/contact
 * Reçoit { nom, email, sujet, message } et transmet le message par e-mail au cabinet
 */
routeur.post('/', async (requete, reponse) => {
  try {
    const { nom, email, sujet, message } = requete.body;

    // Vérification de la présence de tous les champs obligatoires
    if (!nom || !email || !sujet || !message) {
      return reponse.status(400).json({
        message: 'Tous les champs marqués d’un astérisque sont obligatoires.',
      });
    }

    const nomNettoye = String(nom).trim();
    const emailNettoye = String(email).trim().toLowerCase();
    const sujetNettoye = String(sujet).trim();
    const messageNettoye = String(message).trim();

    if (!nomNettoye || !emailNettoye || !sujetNettoye || !messageNettoye) {
      return reponse.status(400).json({
        message: 'Veuillez remplir tous les champs avec des informations valides.',
      });
    }

    // Validation du format de l'e-mail
    if (!REGEX_EMAIL.test(emailNettoye)) {
      return reponse.status(400).json({
        message: 'Veuillez fournir une adresse e-mail valide (ex. exemple@domaine.com).',
      });
    }

    // Récupération des paramètres de configuration SMTP
    const destinationCabinet = process.env.EMAIL_CABINET || 'eeasymedic@gmail.com';
    const hoteSmtp = process.env.SMTP_HOST || 'smtp.gmail.com';
    const portSmtp = parseInt(process.env.SMTP_PORT, 10) || 587;
    const utilisateurSmtp = process.env.SMTP_USER;
    const motDePasseSmtp = process.env.SMTP_PASS;

    // Configuration du transporteur d'e-mail Nodemailer
    const transporteur = nodemailer.createTransport({
      host: hoteSmtp,
      port: portSmtp,
      secure: portSmtp === 465, // true pour le port SSL 465, false pour 587 (TLS/STARTTLS)
      auth: {
        user: utilisateurSmtp,
        pass: motDePasseSmtp,
      },
      tls: {
        // Évite le blocage en environnement local / développement si certificat auto-signé
        rejectUnauthorized: false,
      },
    });

    const dateEnvoi = new Date().toLocaleString('fr-FR', {
      dateStyle: 'full',
      timeStyle: 'medium',
      timeZone: 'Africa/Casablanca',
    });

    // Contenu textuel brut
    const contenuTexteBrut = `
Nouveau message de contact reçu sur EasyMedic

Expéditeur : ${nomNettoye}
E-mail : ${emailNettoye}
Sujet : ${sujetNettoye}
Date : ${dateEnvoi}

--------------------------------------------------
Message :
${messageNettoye}
--------------------------------------------------

Pour répondre directement à cette personne, répondez simplement à cet e-mail.
    `.trim();

    // Contenu HTML soigné aux couleurs d'EasyMedic (#0D6E6E)
    const contenuHtml = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 24px; }
    .conteneur { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; }
    .en-tete { background-color: #0D6E6E; color: #ffffff; padding: 24px; text-align: center; }
    .en-tete h1 { margin: 0; font-size: 20px; font-weight: 700; }
    .en-tete p { margin: 6px 0 0 0; font-size: 13px; opacity: 0.9; }
    .corps { padding: 24px; }
    .bloc-champ { margin-bottom: 16px; }
    .etiquette { font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 600; margin-bottom: 4px; }
    .valeur { font-size: 15px; color: #0f172a; font-weight: 500; }
    .bloc-message { background-color: #f1f5f9; border-left: 4px solid #0D6E6E; padding: 16px; border-radius: 4px; font-size: 14px; line-height: 1.6; white-space: pre-wrap; color: #334155; }
    .pied { background-color: #f8fafc; padding: 16px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="conteneur">
    <div class="en-tete">
      <h1>EasyMedic &mdash; Nouveau message de contact</h1>
      <p>Reçu via le formulaire de contact du site</p>
    </div>
    <div class="corps">
      <div class="bloc-champ">
        <div class="etiquette">Expéditeur</div>
        <div class="valeur">${nomNettoye}</div>
      </div>
      <div class="bloc-champ">
        <div class="etiquette">Adresse e-mail</div>
        <div class="valeur"><a href="mailto:${emailNettoye}" style="color: #0D6E6E; text-decoration: none;">${emailNettoye}</a></div>
      </div>
      <div class="bloc-champ">
        <div class="etiquette">Sujet</div>
        <div class="valeur">${sujetNettoye}</div>
      </div>
      <div class="bloc-champ">
        <div class="etiquette">Date de réception</div>
        <div class="valeur">${dateEnvoi}</div>
      </div>
      <div class="bloc-champ" style="margin-top: 24px;">
        <div class="etiquette">Message</div>
        <div class="bloc-message">${messageNettoye.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
      </div>
    </div>
    <div class="pied">
      Vous pouvez répondre directement à cet e-mail pour écrire à <strong>${emailNettoye}</strong>.
    </div>
  </div>
</body>
</html>
    `.trim();

    // Options du courriel
    const optionsCourriel = {
      from: `"EasyMedic Contact" <${process.env.EMAIL_CABINET || 'eeasymedic@gmail.com'}>`,
      to: process.env.EMAIL_CABINET || 'eeasymedic@gmail.com',
      replyTo: emailNettoye,
      subject: `[Contact EasyMedic] ${sujetNettoye} - ${nomNettoye}`,
      text: contenuTexteBrut,
      html: contenuHtml,
    };

    // Envoi via nodemailer
    await transporteur.sendMail(optionsCourriel);

    return reponse.status(200).json({
      message: 'Votre message a bien été envoyé au cabinet EasyMedic.',
    });
  } catch (erreur) {
    console.error('Erreur détaillée SMTP :', erreur);
    return reponse.status(500).json({
      message: 'Une erreur est survenue lors de l’envoi de votre message au cabinet. Veuillez réessayer plus tard ou nous joindre par téléphone.',
    });
  }
});

export default routeur;
