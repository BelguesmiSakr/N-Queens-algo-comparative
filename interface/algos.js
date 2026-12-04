/*
 * algos.js - Les algorithmes du projet, utilisables dans le navigateur (interface) et dans Node.
 *
 * Mêmes règles que javascript/nreines.js : une caméra par ligne, colonnes essayées dans
 * l'ordre croissant, min-conflits avec xorshift32 et graine 42. Les résultats (placement et
 * nombre de nœuds) sont donc les mêmes que ceux des programmes C et JavaScript du projet.
 *
 *   resoudre(algo, n, tout)   résout d'un coup : { solution, solutions, noeuds, ms }
 *   pasAPas(algo, n)          générateur d'événements pour l'animation
 */

const LIMITES = {
    // plus grand N proposé dans l'interface : (un placement, tous les placements)
    naif: { placement: 30, tout: 13 },
    occupation: { placement: 30, tout: 13 },
    bits: { placement: 32, tout: 13 },
    minconflits: { placement: 10000, tout: 0 },
};

const MAX_ESSAIS = 100;

// ------------------------------------------------------------------
// Backtracking : naïf, occupation, bits (résolution immédiate)
// ------------------------------------------------------------------

function resoudreBacktracking(algo, n, tout) {
    const colonneDe = new Array(n).fill(0);
    const colonneOccupee = new Array(n).fill(false);
    const diag1Occupee = new Array(2 * n - 1).fill(false);
    const diag2Occupee = new Array(2 * n - 1).fill(false);
    let noeuds = 0;
    let solutions = 0;
    let trouve = false;

    function solutionTrouvee() {
        if (tout) solutions++; else trouve = true;
    }

    function attaquee(ligne, colonne) {
        for (let l = 0; l < ligne; l++) {
            const c = colonneDe[l];
            if (c === colonne || Math.abs(c - colonne) === ligne - l) return true;
        }
        return false;
    }

    function placerNaif(ligne) {
        if (ligne === n) { solutionTrouvee(); return; }
        for (let colonne = 0; colonne < n; colonne++) {
            if (!attaquee(ligne, colonne)) {
                colonneDe[ligne] = colonne;
                noeuds++;
                placerNaif(ligne + 1);
                if (trouve) return;
            }
        }
    }

    function placerOccupation(ligne) {
        if (ligne === n) { solutionTrouvee(); return; }
        for (let colonne = 0; colonne < n; colonne++) {
            const d1 = ligne + colonne;
            const d2 = ligne - colonne + n - 1;
            if (!colonneOccupee[colonne] && !diag1Occupee[d1] && !diag2Occupee[d2]) {
                colonneOccupee[colonne] = diag1Occupee[d1] = diag2Occupee[d2] = true;
                colonneDe[ligne] = colonne;
                noeuds++;
                placerOccupation(ligne + 1);
                if (trouve) return;
                colonneOccupee[colonne] = diag1Occupee[d1] = diag2Occupee[d2] = false;
            }
        }
    }

    function placerBits(ligne, colonnes, diag1, diag2) {
        if (ligne === n) { solutionTrouvee(); return; }
        for (let colonne = 0; colonne < n; colonne++) {
            const bit = (1 << colonne) >>> 0;
            if (((colonnes | diag1 | diag2) & bit) === 0) {
                colonneDe[ligne] = colonne;
                noeuds++;
                placerBits(ligne + 1, colonnes | bit, (diag1 | bit) >>> 1, (diag2 | bit) << 1);
                if (trouve) return;
            }
        }
    }

    const debut = performance.now();
    if (algo === "naif") placerNaif(0);
    else if (algo === "occupation") placerOccupation(0);
    else placerBits(0, 0, 0, 0);
    const ms = performance.now() - debut;

    return {
        solution: !tout && trouve ? colonneDe.slice() : null,
        solutions, noeuds, ms,
    };
}

// ------------------------------------------------------------------
// Backtracking : animation pas à pas
// ------------------------------------------------------------------
// Les trois approches parcourent le même arbre (mêmes poses, dans le même ordre).
// Seule la façon de TESTER une case change ; chaque événement "test" décrit ce test,
// pour que l'interface montre la différence :
//   naif        -> les caméras déjà posées comparées une à une (jusqu'à N comparaisons) ;
//   occupation  -> les 3 cases de tableau lues (colonne, diagonale /, diagonale \) ;
//   bits        -> un seul ET sur le masque des cases interdites de la ligne.
// Événements : "test", "pose", "retrait" (retour arrière) et "fin".

function* animationBacktracking(algo, n) {
    const colonneDe = new Array(n).fill(-1);
    const colonneOccupee = new Array(n).fill(false);
    const diag1Occupee = new Array(2 * n - 1).fill(false);
    const diag2Occupee = new Array(2 * n - 1).fill(false);
    const masques = new Array(n).fill(null);   // masques reçus par chaque ligne en cours
    let noeuds = 0;
    let tests = 0;          // cases testées
    let operations = 0;     // comparaisons (naif), lectures de tableau (occupation), ET (bits)
    let trouve = false;

    // Teste la case (ligne, colonne) comme le ferait l'approche choisie.
    function tester(ligne, colonne) {
        tests++;
        if (algo === "naif") {
            for (let l = 0; l < ligne; l++) {
                operations++;
                const c = colonneDe[l];
                if (c === colonne || Math.abs(c - colonne) === ligne - l) {
                    return { libre: false, comparees: l + 1, attaquant: l };
                }
            }
            return { libre: true, comparees: ligne, attaquant: -1 };
        }
        if (algo === "occupation") {
            const col = colonneOccupee[colonne];
            const dg1 = diag1Occupee[ligne + colonne];
            const dg2 = diag2Occupee[ligne - colonne + n - 1];
            // le && s'arrête à la première case occupée : 1 à 3 lectures
            operations += col ? 1 : dg1 ? 2 : 3;
            return { libre: !col && !dg1 && !dg2, col, dg1, dg2 };
        }
        operations++;
        const m = masques[ligne];
        const interdit = m.colonnes | m.diag1 | m.diag2;
        return { libre: (interdit & (1 << colonne)) === 0 };
    }

    function evenement(action, ligne, colonne, detail) {
        return Object.assign({ action, ligne, colonne, cols: colonneDe, masques,
                               colonneOccupee, diag1Occupee, diag2Occupee,
                               noeuds, tests, operations }, detail);
    }

    // colonnes, diag1, diag2 : les trois masques de bits de l'approche "bits".
    function* placer(ligne, colonnes, diag1, diag2) {
        if (ligne === n) { trouve = true; return; }
        masques[ligne] = { colonnes, diag1, diag2 };
        for (let colonne = 0; colonne < n; colonne++) {
            const resultat = tester(ligne, colonne);
            yield evenement("test", ligne, colonne, resultat);
            if (resultat.libre) {
                const d1 = ligne + colonne;
                const d2 = ligne - colonne + n - 1;
                const bit = 1 << colonne;
                colonneOccupee[colonne] = diag1Occupee[d1] = diag2Occupee[d2] = true;
                colonneDe[ligne] = colonne;
                noeuds++;
                yield evenement("pose", ligne, colonne, {});
                yield* placer(ligne + 1, colonnes | bit, (diag1 | bit) >>> 1, (diag2 | bit) << 1);
                if (trouve) return;
                colonneOccupee[colonne] = diag1Occupee[d1] = diag2Occupee[d2] = false;
                colonneDe[ligne] = -1;
                yield evenement("retrait", ligne, colonne, {});
            }
        }
        masques[ligne] = null;
    }

    yield* placer(0, 0, 0, 0);
    yield evenement("fin", -1, -1, { trouve });
}

// ------------------------------------------------------------------
// Min-conflits (générateur : un événement par déplacement)
// ------------------------------------------------------------------

function* minconflits(n) {
    let etat = 42;
    function hasard(k) {
        etat ^= etat << 13;
        etat >>>= 0;
        etat ^= etat >>> 17;
        etat ^= etat << 5;
        etat >>>= 0;
        return etat % k;
    }

    const colonneDe = new Array(n).fill(0);
    const nbColonne = new Array(n).fill(0);
    const nbDiag1 = new Array(2 * n - 1).fill(0);
    const nbDiag2 = new Array(2 * n - 1).fill(0);
    const lignesConflit = new Array(n).fill(0);
    const meilleures = new Array(n).fill(0);
    let noeuds = 0;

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
                if (nbColonne[colonne] + nbDiag1[ligne + colonne]
                        + nbDiag2[ligne - colonne + n - 1] > 3) {
                    lignesConflit[nombreLignes++] = ligne;
                }
            }
            yield { action: "etat", essai, cols: colonneDe, noeuds, conflits: lignesConflit.slice(0, n <= 100 ? nombreLignes : 0), nombreConflits: nombreLignes };
            if (nombreLignes === 0) {
                yield { action: "fin", trouve: true, essai, cols: colonneDe, noeuds };
                return;
            }
            if (deplacements === 10 * n) break;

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
                if (conflits === minimum) meilleures[nombreMeilleures++] = colonne;
            }
            colonne = meilleures[hasard(nombreMeilleures)];
            // Pour l'animation : la caméra choisie, avant son déplacement.
            if (n <= 100) {
                yield { action: "choix", essai, ligne, ancienne: colonneDe[ligne], nouvelle: colonne,
                        minimum, meilleures: meilleures.slice(0, nombreMeilleures),
                        cols: colonneDe, noeuds };
            }
            colonneDe[ligne] = colonne;
            nbColonne[colonne]++;
            nbDiag1[ligne + colonne]++;
            nbDiag2[ligne - colonne + n - 1]++;
            deplacements++;
            noeuds++;
        }
    }
    yield { action: "fin", trouve: false, essai: MAX_ESSAIS, cols: colonneDe, noeuds };
}

// ------------------------------------------------------------------
// Interface commune
// ------------------------------------------------------------------

function resoudre(algo, n, tout) {
    if (algo !== "minconflits") return resoudreBacktracking(algo, n, tout);
    const debut = performance.now();
    let dernier = null;
    for (const evenement of minconflits(n)) dernier = evenement;
    const ms = performance.now() - debut;
    return {
        solution: dernier.trouve ? dernier.cols.slice() : null,
        solutions: dernier.trouve ? 1 : 0,
        noeuds: dernier.noeuds, ms,
    };
}

function pasAPas(algo, n) {
    return algo === "minconflits" ? minconflits(n) : animationBacktracking(algo, n);
}

// Vrai si les N caméras sont sur N colonnes distinctes et N diagonales distinctes.
function estValide(cols) {
    const n = cols.length;
    const c = new Set(), d1 = new Set(), d2 = new Set();
    for (let l = 0; l < n; l++) {
        const col = cols[l];
        if (!(col >= 0 && col < n)) return false;
        if (c.has(col) || d1.has(l + col) || d2.has(l - col)) return false;
        c.add(col); d1.add(l + col); d2.add(l - col);
    }
    return true;
}

// Pour chaque case, nombre de caméras des AUTRES lignes qui l'attaquent : c'est le nombre
// de conflits qu'aurait la caméra de cette ligne si on la déplaçait sur cette case.
// (Même calcul que min-conflits ; sert à colorer le parking en dégradé.)
function conflitsParCase(cols) {
    const n = cols.length;
    const nbColonne = new Array(n).fill(0);
    const nbDiag1 = new Array(2 * n - 1).fill(0);
    const nbDiag2 = new Array(2 * n - 1).fill(0);
    for (let l = 0; l < n; l++) {
        nbColonne[cols[l]]++;
        nbDiag1[l + cols[l]]++;
        nbDiag2[l - cols[l] + n - 1]++;
    }
    const grille = [];
    for (let l = 0; l < n; l++) {
        const ligne = new Array(n);
        for (let k = 0; k < n; k++) {
            ligne[k] = nbColonne[k] + nbDiag1[l + k] + nbDiag2[l - k + n - 1];
            if (cols[l] === k) ligne[k] -= 3;   // la caméra ne s'attaque pas elle-même
        }
        grille.push(ligne);
    }
    return grille;
}

if (typeof module !== "undefined") {
    module.exports = { LIMITES, resoudre, pasAPas, estValide, conflitsParCase };
}
