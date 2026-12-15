/// ============================================================
/// Réinitialiser le mot de passe d'un compte (outil d'administration)
///
///   node scripts/reset_password.js <email> <nouveau_mot_de_passe>
///
/// Le mot de passe est chiffré avec bcrypt (comme à l'inscription)
/// via authService.updatePassword.
/// ============================================================
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const authService = require('../src/services/authService');
const pool = require('../src/config/db');

async function main() {
    const [, , email, motDePasse] = process.argv;

    if (!email || !motDePasse) {
        console.log('Usage : node scripts/reset_password.js <email> <nouveau_mot_de_passe>');
        process.exit(1);
    }
    if (motDePasse.length < 8) {
        console.log('Le mot de passe doit contenir au moins 8 caractères.');
        process.exit(1);
    }

    const emailNormalise = email.trim().toLowerCase();
    const compte = await authService.findByEmail(emailNormalise);
    if (!compte) {
        console.log(`Aucun compte trouvé pour ${emailNormalise}`);
        process.exit(1);
    }

    await authService.updatePassword(emailNormalise, motDePasse);
    console.log(`Mot de passe mis à jour pour ${emailNormalise} (compte n° ${compte.id_compte}, rôle : ${compte.role || 'aucun'})`);
}

main()
    .catch((err) => {
        console.error('Erreur :', err.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end().then(() => process.exit()));
