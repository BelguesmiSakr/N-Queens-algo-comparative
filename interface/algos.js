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
// Backtracking : animation (même arbre pour naïf, occupation et bits)
// ------------------------------------------------------------------

function* animationBacktracking(n) {
    const colonneDe = new Array(n).fill(-1);
    const colonneOccupee = new Array(n).fill(false);
    const diag1Occupee = new Array(2 * n - 1).fill(false);
    const diag2Occupee = new Array(2 * n - 1).fill(false);
    let noeuds = 0;
    let trouve = false;

    function* placer(ligne) {
        if (ligne === n) { trouve = true; return; }
        for (let colonne = 0; colonne < n; colonne++) {
            const d1 = ligne + colonne;
            const d2 = ligne - colonne + n - 1;
            if (!colonneOccupee[colonne] && !diag1Occupee[d1] && !diag2Occupee[d2]) {
                colonneOccupee[colonne] = diag1Occupee[d1] = diag2Occupee[d2] = true;
                colonneDe[ligne] = colonne;
                noeuds++;
                yield { action: "pose", ligne, colonne, cols: colonneDe, noeuds };
                yield* placer(ligne + 1);
                if (trouve) return;
                colonneOccupee[colonne] = diag1Occupee[d1] = diag2Occupee[d2] = false;
                colonneDe[ligne] = -1;
                yield { action: "retrait", ligne, colonne, cols: colonneDe, noeuds };
            }
        }
    }

    yield* placer(0);
    yield { action: "fin", trouve, cols: colonneDe, noeuds };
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
    return algo === "minconflits" ? minconflits(n) : animationBacktracking(n);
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

if (typeof module !== "undefined") {
    module.exports = { LIMITES, resoudre, pasAPas, estValide };
}
