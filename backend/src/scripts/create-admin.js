const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const AppError = require('../errors/AppError');
const UtilisateurRepository = require('../repositories/UtilisateurRepository');
const UtilisateurService = require('../services/UtilisateurService');

const ALLOWED_KEYS = new Set(['nom', 'prenom', 'email', 'password']);

function printHelp() {
  console.error(`Usage :
  npm run create-admin -- --nom=Dupont --prenom=Alice --email=alice@example.com --password=<mot-de-passe>

Tous les champs sont obligatoires.
Le compte créé est toujours ADMINISTRATEUR et actif.
Le rôle ne peut pas être choisi.`);
}

function parseArgs(argv) {
  const args = {};

  for (let index = 0; index < argv.length; index += 1) {
    const part = argv[index];

    if (part === '--help' || part === '-h') {
      args.help = true;
      continue;
    }

    let key;
    let value;

    if (part.startsWith('--') && part.includes('=')) {
      const separator = part.indexOf('=');
      key = part.slice(2, separator);
      value = part.slice(separator + 1);
    } else if (part.startsWith('--')) {
      key = part.slice(2);
      const next = argv[index + 1];
      if (!next || next.startsWith('--')) {
        throw new Error(`Valeur manquante pour --${key}`);
      }
      value = next;
      index += 1;
    } else {
      throw new Error('Arguments inattendus. Utilisez --nom, --prenom, --email et --password.');
    }

    if (key === 'role' || key === 'actif') {
      throw new Error('Le rôle et le statut ne peuvent pas être choisis. Le compte est ADMINISTRATEUR et actif.');
    }
    if (!ALLOWED_KEYS.has(key)) {
      throw new Error('Arguments inattendus. Utilisez --nom, --prenom, --email et --password.');
    }
    args[key] = value;
  }

  return args;
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (args.help) {
    printHelp();
    return;
  }

  const missing = ['nom', 'prenom', 'email', 'password'].filter((key) => {
    return args[key] === undefined || args[key] === '';
  });
  if (missing.length > 0) {
    console.error(`Champs manquants : ${missing.join(', ')}.`);
    printHelp();
    process.exitCode = 1;
    return;
  }

  const mariadb = require('../config/mariadb');
  const service = new UtilisateurService(new UtilisateurRepository(mariadb.pool));

  try {
    const utilisateur = await service.createAdministrateur({
      nom: args.nom,
      prenom: args.prenom,
      email: args.email,
      password: args.password,
    });
    console.log('Administrateur créé :');
    console.log(`- id : ${utilisateur.utilisateur_id}`);
    console.log(`- email : ${utilisateur.email}`);
    console.log(`- rôle : ${utilisateur.role}`);
  } catch (error) {
    if (error instanceof AppError) {
      console.error(error.message);
    } else {
      console.error('Impossible de créer l’administrateur.');
    }
    process.exitCode = 1;
  } finally {
    await mariadb.pool.end();
  }
}

main();
