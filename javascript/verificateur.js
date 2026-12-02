/*
 * Vérifie la première ligne de la sortie de nreines en O(N).
 * Même programme que c/verificateur.c, écrit en JavaScript (Node).
 */

const fs = require("fs");
const N_MAX = 10000;
const TAILLE_TAMPON = 128000;

function erreur(message) {
    console.error("ERREUR " + message);
    process.exit(1);
}

// Même syntaxe entière que strtoll en C : espaces initiaux, signe, chiffres.
function texteVersEntier(texte) {
    if (!/^[ \t\r\n\v\f]*[+-]?[0-9]+$/.test(texte)) {
        return null;
    }
    return parseInt(texte, 10);
}

function verifierArguments(args) {
    if (args.length !== 1) {
        erreur("utilisation : verificateur.js <N>");
    }
    const valeur = texteVersEntier(args[0]);
    if (valeur === null) {
        erreur("N doit etre un entier : " + args[0]);
    }
    if (valeur < 1 || valeur > N_MAX) {
        erreur("N doit etre compris entre 1 et " + N_MAX);
    }
    return valeur;
}

function verifierPlacement(n, mots, colonneOccupee, diag1Occupee, diag2Occupee) {
    if (mots.length === 0) {
        return "premiere ligne vide";
    }
    if (mots[0] === "AUCUNE_SOLUTION") {
        if (mots.length !== 1 || (n !== 2 && n !== 3)) {
            return "absence de solution injustifiee";
        }
        return null;
    }
    if (mots[0] !== "SOLUTION") {
        return "SOLUTION attendue";
    }
    if (mots.length !== n + 1) {
        return "nombre de colonnes incorrect";
    }
    for (let ligne = 0; ligne < n; ligne++) {
        const colonne = texteVersEntier(mots[ligne + 1]);
        if (colonne === null || colonne < 0 || colonne >= n) {
            return "colonne hors limites ou non entiere";
        }
        const d1 = ligne + colonne;
        const d2 = ligne - colonne + n - 1;

        if (colonneOccupee[colonne]) {
            return "colonne utilisee deux fois";
        }
        if (diag1Occupee[d1] || diag2Occupee[d2]) {
            return "diagonale partagee";
        }
        colonneOccupee[colonne] = true;
        diag1Occupee[d1] = true;
        diag2Occupee[d2] = true;
    }
    return null;
}

function afficherResultat(raison) {
    if (raison !== null) {
        console.log("INVALIDE " + raison);
        return 1;
    }
    console.log("VALIDE");
    return 0;
}

function main(args) {
    // 1. Vérification des arguments
    const n = verifierArguments(args);

    // 2. Création des tableaux et lecture de la première ligne
    const colonneOccupee = new Array(n).fill(false);
    const diag1Occupee = new Array(2 * n - 1).fill(false);
    const diag2Occupee = new Array(2 * n - 1).fill(false);
    let ligne;
    try {
        ligne = fs.readFileSync(0, "utf8").split("\n", 1)[0].replace(/\r$/, "");
    } catch {
        return afficherResultat("lecture impossible");
    }

    // 3. Vérification du placement avec les tableaux d'occupation
    let raison = null;
    if (ligne.length >= TAILLE_TAMPON) {
        raison = "ligne trop longue";
    } else if (ligne.includes("\0")) {
        raison = "caractere nul";
    } else {
        ligne = ligne.replace(/^[ \t]+|[ \t]+$/g, "");
        const mots = ligne === "" ? [] : ligne.split(/[ \t]+/);
        raison = verifierPlacement(n, mots, colonneOccupee, diag1Occupee, diag2Occupee);
    }

    // 4. Affichage du résultat
    return afficherResultat(raison);
}

process.exitCode = main(process.argv.slice(2));
