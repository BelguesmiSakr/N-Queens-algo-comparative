/*
 * nreines.js - Placement de caméras (problème des N reines)
 * Même programme que c/nreines.c, écrit en JavaScript (Node).
 *
 * Lancement :
 *     node javascript/nreines.js <algorithme> <N>          cherche un placement
 *     node javascript/nreines.js <algorithme> <N> tout     compte tous les placements
 *
 * Algorithmes :
 *     naif        backtracking naïf (fiche E1)
 *     occupation  backtracking avec tableaux d'occupation (fiche E2)
 */

// Taille maximale acceptée (même limite que la version C).
const N_MAX = 1000;

// ------------------------------------------------------------------
// Variables partagées par les deux approches
// ------------------------------------------------------------------

let n = 0;                 // taille du parking (N x N)
let colonneDe = [];        // colonneDe[ligne] = colonne de la caméra
let modeTout = false;      // true : compter tous les placements
let trouve = false;        // true : un placement a été trouvé (on arrête)
let noeuds = 0;            // nombre de caméras posées
let nombreSolutions = 0;   // nombre de placements trouvés (mode tout)

// Tableaux d'occupation, utilisés seulement par l'approche "occupation"
let colonneOccupee = [];   // N cases
let diag1Occupee = [];     // 2N-1 cases, indice ligne + colonne
let diag2Occupee = [];     // 2N-1 cases, indice ligne - colonne + N - 1

// Affiche ERREUR + message sur stderr, puis arrête avec le code 1.
function erreur(message) {
    console.error("ERREUR " + message);
    process.exit(1);
}

// Convertit un texte en entier, comme texte_vers_entier en C (strtoll) :
// espaces au début autorisés, signe + ou - autorisé, puis uniquement des chiffres.
// Renvoie null si le texte n'est pas un entier valide ("8a", "8.5", "").
function texteVersEntier(texte) {
    if (!/^\s*[+-]?[0-9]+$/.test(texte)) {
        return null;
    }
    return parseInt(texte, 10);
}

// Appelée quand les N caméras sont posées.
function solutionTrouvee() {
    if (modeTout) {
        nombreSolutions++;     // on compte et on continue à chercher
    } else {
        trouve = true;         // on garde colonneDe et on arrête tout
    }
}

// ------------------------------------------------------------------
// Approche 1 : backtracking naïf (fiche E1)
// ------------------------------------------------------------------

// Renvoie true si la case (ligne, colonne) est attaquée par une caméra
// déjà posée sur les lignes 0 à ligne-1.
function attaquee(ligne, colonne) {
    for (let l = 0; l < ligne; l++) {
        const c = colonneDe[l];
        // même colonne, ou même diagonale (écart de colonnes = écart de lignes)
        if (c === colonne || Math.abs(c - colonne) === ligne - l) {
            return true;
        }
    }
    return false;
}

// Pose une caméra sur la ligne "ligne", puis passe à la ligne suivante.
function placerNaif(ligne) {
    if (ligne === n) {
        solutionTrouvee();
        return;
    }
    for (let colonne = 0; colonne < n; colonne++) {
        if (!attaquee(ligne, colonne)) {
            colonneDe[ligne] = colonne;
            noeuds++;
            placerNaif(ligne + 1);
            if (trouve) {
                return;        // mode "un placement" : on remonte sans rien changer
            }
        }
    }
    // Aucune colonne ne convient : on revient à la ligne précédente.
}

// ------------------------------------------------------------------
// Approche 2 : backtracking avec tableaux d'occupation (fiche E2)
// ------------------------------------------------------------------

function placerOccupation(ligne) {
    if (ligne === n) {
        solutionTrouvee();
        return;
    }
    for (let colonne = 0; colonne < n; colonne++) {
        const d1 = ligne + colonne;          // diagonale descendante vers la gauche
        const d2 = ligne - colonne + n - 1;  // diagonale descendante vers la droite

        // Trois lectures suffisent pour savoir si la case est libre.
        if (!colonneOccupee[colonne] && !diag1Occupee[d1] && !diag2Occupee[d2]) {
            // On pose la caméra : on marque sa colonne et ses deux diagonales.
            colonneOccupee[colonne] = true;
            diag1Occupee[d1] = true;
            diag2Occupee[d2] = true;
            colonneDe[ligne] = colonne;
            noeuds++;

            placerOccupation(ligne + 1);
            if (trouve) {
                return;
            }

            // On retire la caméra pour essayer la colonne suivante.
            colonneOccupee[colonne] = false;
            diag1Occupee[d1] = false;
            diag2Occupee[d2] = false;
        }
    }
}

// ------------------------------------------------------------------
// Programme principal
// ------------------------------------------------------------------

// Vérifie les arguments [algorithme, N, option] et arrête le programme
// avec une erreur s'ils sont invalides. Sinon, renvoie N (un entier).
function verifierArguments(algorithme, texteN, option, nombreArguments) {
    if (nombreArguments !== 2 && nombreArguments !== 3) {
        erreur("utilisation : nreines.js <algorithme> <N> [tout]");
    }
    if (algorithme !== "naif" && algorithme !== "occupation") {
        erreur("algorithme inconnu : " + algorithme);
    }
    const valeur = texteVersEntier(texteN);
    if (valeur === null) {
        erreur("N doit etre un entier : " + texteN);
    }
    if (valeur < 1 || valeur > N_MAX) {
        erreur("N doit etre compris entre 1 et " + N_MAX);
    }
    if (option !== undefined && option !== "tout") {
        erreur("option inconnue : " + option + " (seule l'option tout existe)");
    }
    return valeur;
}

// Affiche le résultat sur stdout, comme la version C.
function afficherResultat() {
    if (modeTout) {
        console.log("SOLUTIONS " + nombreSolutions);
    } else if (trouve) {
        console.log("SOLUTION " + colonneDe.join(" "));
    } else {
        console.log("AUCUNE_SOLUTION");
    }
    console.log("NOEUDS " + noeuds);
}

// args = liste des arguments, par exemple ["naif", "8"] ou ["naif", "8", "tout"]
function main(args) {
    const algorithme = args[0];
    const option = args[2];            // undefined si l'option est absente

    // 1. Vérification des arguments
    n = verifierArguments(algorithme, args[1], option, args.length);
    modeTout = (option === "tout");

    // 2. Création des tableaux (avant le chronomètre)
    colonneDe = new Array(n).fill(0);
    colonneOccupee = new Array(n).fill(false);
    diag1Occupee = new Array(2 * n - 1).fill(false);
    diag2Occupee = new Array(2 * n - 1).fill(false);

    // 3. L'algorithme, et lui seul, est chronométré
    const debut = performance.now();
    if (algorithme === "naif") {
        placerNaif(0);
    } else {
        placerOccupation(0);
    }
    const duree = performance.now() - debut;

    // 4. Résultat sur stdout, temps sur stderr
    afficherResultat();
    console.error("TEMPS_MS " + duree.toFixed(3));
}

// process.argv = ["node", "nreines.js", algorithme, N, option]
// On enlève les deux premiers et on donne le reste à main.
main(process.argv.slice(2));
