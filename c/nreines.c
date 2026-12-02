/*
 * nreines.c - Placement de caméras (problème des N reines)
 *
 * Lancement :
 *     ./nreines <algorithme> <N>          cherche un placement
 *     ./nreines <algorithme> <N> tout     compte tous les placements
 *
 * Algorithmes :
 *     naif        backtracking naïf (fiche E1)
 *     occupation  backtracking avec tableaux d'occupation (fiche E2)
 *
 * Sortie (stdout) :
 *     SOLUTION c0 c1 ... c(N-1)   ou   AUCUNE_SOLUTION   ou   SOLUTIONS <nombre>
 *     NOEUDS <nombre de caméras posées pendant la recherche>
 * Temps de l'algorithme sur stderr : TEMPS_MS <durée>
 *
 * Compilation (depuis le dossier c/) :
 *     gcc -std=c11 -O2 -Wall -Wextra -o nreines nreines.c commun.c
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "commun.h"

/* Taille maximale acceptée. Le client a des parkings jusqu'à 1000 x 1000.
   La limite évite aussi une récursion trop profonde (le programme ne doit
   jamais planter). */
#define N_MAX 1000

/* ------------------------------------------------------------------ */
/* Variables partagées par les deux approches                          */
/* ------------------------------------------------------------------ */

static int n;                      /* taille du parking (N x N)                   */
static int *colonne_de;            /* colonne_de[ligne] = colonne de la caméra    */
static int mode_tout;              /* 1 : compter tous les placements            */
static int trouve;                 /* 1 : un placement a été trouvé (on arrête)  */
static long long noeuds;           /* nombre de caméras posées                   */
static long long nombre_solutions; /* nombre de placements trouvés (mode tout)   */

/* Tableaux d'occupation, utilisés seulement par l'approche "occupation" */
static int *colonne_occupee;       /* N cases                                    */
static int *diag1_occupee;         /* 2N-1 cases, indice ligne + colonne         */
static int *diag2_occupee;         /* 2N-1 cases, indice ligne - colonne + N - 1 */

/* Appelée quand les N caméras sont posées. */
static void solution_trouvee(void)
{
    if (mode_tout) {
        nombre_solutions++;        /* on compte et on continue à chercher */
    } else {
        trouve = 1;                /* on garde colonne_de et on arrête tout */
    }
}

/* ------------------------------------------------------------------ */
/* Approche 1 : backtracking naïf (fiche E1)                           */
/* ------------------------------------------------------------------ */

/* Renvoie 1 si la case (ligne, colonne) est attaquée par une caméra
   déjà posée sur les lignes 0 à ligne-1, 0 sinon. */
static int attaquee(int ligne, int colonne)
{
    for (int l = 0; l < ligne; l++) {
        int c = colonne_de[l];
        /* même colonne, ou même diagonale (écart de colonnes = écart de lignes) */
        if (c == colonne || abs(c - colonne) == ligne - l) {
            return 1;
        }
    }
    return 0;
}

/* Pose une caméra sur la ligne "ligne", puis passe à la ligne suivante. */
static void placer_naif(int ligne)
{
    if (ligne == n) {
        solution_trouvee();
        return;
    }
    for (int colonne = 0; colonne < n; colonne++) {
        if (!attaquee(ligne, colonne)) {
            colonne_de[ligne] = colonne;
            noeuds++;
            placer_naif(ligne + 1);
            if (trouve) {
                return;            /* mode "un placement" : on remonte sans rien changer */
            }
        }
    }
    /* Aucune colonne ne convient : on revient à la ligne précédente. */
}

/* ------------------------------------------------------------------ */
/* Approche 2 : backtracking avec tableaux d'occupation (fiche E2)     */
/* ------------------------------------------------------------------ */

static void placer_occupation(int ligne)
{
    if (ligne == n) {
        solution_trouvee();
        return;
    }
    for (int colonne = 0; colonne < n; colonne++) {
        int d1 = ligne + colonne;          /* diagonale descendante vers la gauche */
        int d2 = ligne - colonne + n - 1;  /* diagonale descendante vers la droite */

        /* Trois lectures suffisent pour savoir si la case est libre. */
        if (!colonne_occupee[colonne] && !diag1_occupee[d1] && !diag2_occupee[d2]) {
            /* On pose la caméra : on marque sa colonne et ses deux diagonales. */
            colonne_occupee[colonne] = 1;
            diag1_occupee[d1] = 1;
            diag2_occupee[d2] = 1;
            colonne_de[ligne] = colonne;
            noeuds++;

            placer_occupation(ligne + 1);
            if (trouve) {
                return;
            }

            /* On retire la caméra pour essayer la colonne suivante. */
            colonne_occupee[colonne] = 0;
            diag1_occupee[d1] = 0;
            diag2_occupee[d2] = 0;
        }
    }
}

/* ------------------------------------------------------------------ */
/* Programme principal                                                 */
/* ------------------------------------------------------------------ */

/* Vérifie les arguments et arrête le programme avec une erreur s'ils sont
   invalides. Sinon, renvoie N (un entier). */
static int verifier_arguments(int argc, char *argv[])
{
    long long valeur;

    if (argc != 3 && argc != 4) {
        erreur("utilisation : %s <algorithme> <N> [tout]", argv[0]);
    }
    if (strcmp(argv[1], "naif") != 0 && strcmp(argv[1], "occupation") != 0) {
        erreur("algorithme inconnu : %s", argv[1]);
    }
    if (!texte_vers_entier(argv[2], &valeur)) {
        erreur("N doit etre un entier : %s", argv[2]);
    }
    if (valeur < 1 || valeur > N_MAX) {
        erreur("N doit etre compris entre 1 et %d", N_MAX);
    }
    if (argc == 4 && strcmp(argv[3], "tout") != 0) {
        erreur("option inconnue : %s (seule l'option tout existe)", argv[3]);
    }
    return (int)valeur;
}

/* Affiche le résultat sur stdout, comme la version JavaScript. */
static void afficher_resultat(void)
{
    if (mode_tout) {
        printf("SOLUTIONS %lld\n", nombre_solutions);
    } else if (trouve) {
        printf("SOLUTION");
        for (int ligne = 0; ligne < n; ligne++) {
            printf(" %d", colonne_de[ligne]);
        }
        printf("\n");
    } else {
        printf("AUCUNE_SOLUTION\n");
    }
    printf("NOEUDS %lld\n", noeuds);
}

/* argv[0] = programme, argv[1] = algorithme, argv[2] = N, argv[3] = option */
int main(int argc, char *argv[])
{
    double debut, duree;

    /* 1. Vérification des arguments */
    n = verifier_arguments(argc, argv);
    mode_tout = (argc == 4);

    /* 2. Réservation des tableaux (avant le chronomètre) */
    colonne_de = allouer(n, sizeof(int));
    colonne_occupee = allouer(n, sizeof(int));
    diag1_occupee = allouer(2 * n - 1, sizeof(int));
    diag2_occupee = allouer(2 * n - 1, sizeof(int));

    /* 3. L'algorithme, et lui seul, est chronométré */
    debut = chrono_ms();
    if (strcmp(argv[1], "naif") == 0) {
        placer_naif(0);
    } else {
        placer_occupation(0);
    }
    duree = chrono_ms() - debut;

    /* 4. Résultat sur stdout, temps sur stderr */
    afficher_resultat();
    afficher_temps("TEMPS_MS", duree);

    free(colonne_de);
    free(colonne_occupee);
    free(diag1_occupee);
    free(diag2_occupee);
    return 0;
}
