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
 *     minconflits recherche locale avec compteurs de conflits (fiche E3)
 *     bits        backtracking avec masques de 32 bits (bonus)
 */

// Taille maximale acceptée (même limite que la version C).
const N_MAX = 1000;
const N_MAX_MINCONFLITS = 10000;
const N_MAX_BITS = 32;
const MAX_ESSAIS = 100;

// ------------------------------------------------------------------
// Variables partagées par les approches
// ------------------------------------------------------------------

let n = 0;                 // taille du parking (N x N)
let colonneDe = [];        // colonneDe[ligne] = colonne de la caméra
let modeTout = false;      // true : compter tous les placements
let trouve = false;        // true : un placement a été trouvé (on arrête)
let noeuds = 0;            // caméras posées, ou déplacements
let nombreSolutions = 0;   // nombre de placements trouvés (mode tout)

// Tableaux d'occupation, utilisés seulement par l'approche "occupation"
let colonneOccupee = [];   // N cases
let diag1Occupee = [];     // 2N-1 cases, indice ligne + colonne
let diag2Occupee = [];     // 2N-1 cases, indice ligne - colonne + N - 1

// Compteurs et listes de travail pour min-conflits.
let nbColonne = [];
let nbDiag1 = [];
let nbDiag2 = [];
let lignesConflit = [];
let meilleures = [];
let etat = 42;            // une seule suite, même entre les essais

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
// Approche 3 : recherche locale min-conflits (fiche E3)
// ------------------------------------------------------------------

// Renvoie un entier entre 0 et k-1, identique en C et en JavaScript.
function hasard(k) {
    etat ^= etat << 13;
    etat >>>= 0;
    etat ^= etat >>> 17;
    etat ^= etat << 5;
    etat >>>= 0;
    return etat % k;
}

function placerMinconflits() {
    noeuds = 0;
    for (let essai = 1; essai <= MAX_ESSAIS; essai++) {
        nbColonne.fill(0);
        nbDiag1.fill(0);
        nbDiag2.fill(0);
        for (let ligne = 0; ligne < n; ligne++) {
            const colonne = hasard(n);
            colonneDe[ligne] = colonne;
            nbColonne[colonne]++;
            nbDiag1[ligne + colonne]++;
            nbDiag2[ligne - colonne + n - 1]++;
        }

        let deplacements = 0;
        while (true) {
            let nombreLignes = 0;
            for (let ligne = 0; ligne < n; ligne++) {
                const colonne = colonneDe[ligne];
                // La caméra se compte elle-même trois fois.
                if (nbColonne[colonne] + nbDiag1[ligne + colonne]
                        + nbDiag2[ligne - colonne + n - 1] > 3) {
                    lignesConflit[nombreLignes++] = ligne;
                }
            }
            if (nombreLignes === 0) {
                trouve = true;
                return;
            }
            if (deplacements === 10 * n) {
                break;
            }

            const ligne = lignesConflit[hasard(nombreLignes)];
            let colonne = colonneDe[ligne];
            nbColonne[colonne]--;
            nbDiag1[ligne + colonne]--;
            nbDiag2[ligne - colonne + n - 1]--;

            let minimum = 3 * n;
            let nombreMeilleures = 0;
            for (colonne = 0; colonne < n; colonne++) {
                const conflits = nbColonne[colonne] + nbDiag1[ligne + colonne]
                                 + nbDiag2[ligne - colonne + n - 1];
                if (conflits < minimum) {
                    minimum = conflits;
                    nombreMeilleures = 0;
                }
                if (conflits === minimum) {
                    meilleures[nombreMeilleures++] = colonne;
                }
            }
            colonne = meilleures[hasard(nombreMeilleures)];
            colonneDe[ligne] = colonne;
            nbColonne[colonne]++;
            nbDiag1[ligne + colonne]++;
            nbDiag2[ligne - colonne + n - 1]++;
            // Même une caméra restée sur place compte comme un déplacement.
            deplacements++;
            noeuds++;
        }
    }
}

// ------------------------------------------------------------------
// Bonus : backtracking avec trois masques de 32 bits
// ------------------------------------------------------------------

// Les diagonales indiquent les colonnes attaquées sur la ligne courante.
// À la ligne suivante, on les décale d'une colonne.
function placerBits(ligne, colonnes, diag1, diag2) {
    if (ligne === n) {
        solutionTrouvee();
        return;
    }
    for (let colonne = 0; colonne < n; colonne++) {
        const bit = (1 << colonne) >>> 0;
        if (((colonnes | diag1 | diag2) & bit) === 0) {
            colonneDe[ligne] = colonne;
            noeuds++;
            placerBits(ligne + 1, colonnes | bit, (diag1 | bit) >>> 1,
                       (diag2 | bit) << 1);
            if (trouve) {
                return;
            }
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
    if (algorithme !== "naif" && algorithme !== "occupation"
            && algorithme !== "minconflits" && algorithme !== "bits") {
        erreur("algorithme inconnu : " + algorithme);
    }
    const valeur = texteVersEntier(texteN);
    if (valeur === null) {
        erreur("N doit etre un entier : " + texteN);
    }
    let limite = N_MAX;
    if (algorithme === "minconflits") {
        limite = N_MAX_MINCONFLITS;
    } else if (algorithme === "bits") {
        limite = N_MAX_BITS;
    }
    if (valeur < 1 || valeur > limite) {
        erreur("N doit etre compris entre 1 et " + limite);
    }
    if (option !== undefined && option !== "tout") {
        erreur("option inconnue : " + option + " (seule l'option tout existe)");
    }
    if (option === "tout" && algorithme === "minconflits") {
        erreur("minconflits ne peut pas compter tous les placements");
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
    if (algorithme === "naif" || algorithme === "occupation") {
        colonneOccupee = new Array(n).fill(false);
        diag1Occupee = new Array(2 * n - 1).fill(false);
        diag2Occupee = new Array(2 * n - 1).fill(false);
    }
    if (algorithme === "minconflits") {
        nbColonne = new Array(n).fill(0);
        nbDiag1 = new Array(2 * n - 1).fill(0);
        nbDiag2 = new Array(2 * n - 1).fill(0);
        lignesConflit = new Array(n).fill(0);
        meilleures = new Array(n).fill(0);
    }

    // 3. L'algorithme, et lui seul, est chronométré
    const debut = performance.now();
    if (algorithme === "naif") {
        placerNaif(0);
    } else if (algorithme === "occupation") {
        placerOccupation(0);
    } else if (algorithme === "minconflits") {
        placerMinconflits();
    } else {
        placerBits(0, 0, 0, 0);
    }
    const duree = performance.now() - debut;

    // 4. Résultat sur stdout, temps sur stderr
    afficherResultat();
    console.error("TEMPS_MS " + duree.toFixed(3));
}

// process.argv = ["node", "nreines.js", algorithme, N, option]
// On enlève les deux premiers et on donne le reste à main.
main(process.argv.slice(2));
