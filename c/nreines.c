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
 *     minconflits recherche locale avec compteurs de conflits (fiche E3)
 *     bits        backtracking avec masques de 32 bits (bonus)
 *
 * Sortie (stdout) :
 *     SOLUTION c0 c1 ... c(N-1)   ou   AUCUNE_SOLUTION   ou   SOLUTIONS <nombre>
 *     NOEUDS <caméras posées, ou déplacements pour minconflits>
 * Temps de l'algorithme sur stderr : TEMPS_MS <durée>
 *
 * Compilation (depuis le dossier c/) :
 *     gcc -std=c11 -O2 -Wall -Wextra -o nreines nreines.c commun.c
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

#include "commun.h"

/* Taille maximale acceptée. Le client a des parkings jusqu'à 1000 x 1000.
   La limite évite aussi une récursion trop profonde (le programme ne doit
   jamais planter). */
#define N_MAX 1000
#define N_MAX_MINCONFLITS 10000
#define N_MAX_BITS 32
#define MAX_ESSAIS 100

/* ------------------------------------------------------------------ */
/* Variables partagées par les approches                               */
/* ------------------------------------------------------------------ */

static int n;                      /* taille du parking (N x N)                   */
static int *colonne_de;            /* colonne_de[ligne] = colonne de la caméra    */
static int mode_tout;              /* 1 : compter tous les placements            */
static int trouve;                 /* 1 : un placement a été trouvé (on arrête)  */
static long long noeuds;           /* caméras posées, ou déplacements            */
static long long nombre_solutions; /* nombre de placements trouvés (mode tout)   */

/* Tableaux d'occupation, utilisés seulement par l'approche "occupation" */
static int *colonne_occupee;       /* N cases                                    */
static int *diag1_occupee;         /* 2N-1 cases, indice ligne + colonne         */
static int *diag2_occupee;         /* 2N-1 cases, indice ligne - colonne + N - 1 */

/* Compteurs et listes de travail pour min-conflits. */
static int *nb_colonne;
static int *nb_diag1;
static int *nb_diag2;
static int *lignes_conflit;
static int *meilleures;
static uint32_t etat = 42;         /* une seule suite, même entre les essais */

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
/* Approche 3 : recherche locale min-conflits (fiche E3)                */
/* ------------------------------------------------------------------ */

/* Renvoie un entier entre 0 et k-1, identique en C et en JavaScript. */
static int hasard(int k)
{
    etat ^= etat << 13;
    etat ^= etat >> 17;
    etat ^= etat << 5;
    return (int)(etat % (uint32_t)k);
}

static void placer_minconflits(void)
{
    noeuds = 0;
    for (int essai = 1; essai <= MAX_ESSAIS; essai++) {
        memset(nb_colonne, 0, n * sizeof(int));
        memset(nb_diag1, 0, (2 * n - 1) * sizeof(int));
        memset(nb_diag2, 0, (2 * n - 1) * sizeof(int));
        for (int ligne = 0; ligne < n; ligne++) {
            int colonne = hasard(n);
            colonne_de[ligne] = colonne;
            nb_colonne[colonne]++;
            nb_diag1[ligne + colonne]++;
            nb_diag2[ligne - colonne + n - 1]++;
        }

        int deplacements = 0;
        while (1) {
            int nombre_lignes = 0;
            for (int ligne = 0; ligne < n; ligne++) {
                int colonne = colonne_de[ligne];
                /* La caméra se compte elle-même trois fois. */
                if (nb_colonne[colonne] + nb_diag1[ligne + colonne]
                        + nb_diag2[ligne - colonne + n - 1] > 3) {
                    lignes_conflit[nombre_lignes++] = ligne;
                }
            }
            if (nombre_lignes == 0) {
                trouve = 1;
                return;
            }
            if (deplacements == 10 * n) {
                break;
            }

            int ligne = lignes_conflit[hasard(nombre_lignes)];
            int colonne = colonne_de[ligne];
            nb_colonne[colonne]--;
            nb_diag1[ligne + colonne]--;
            nb_diag2[ligne - colonne + n - 1]--;

            int minimum = 3 * n;
            int nombre_meilleures = 0;
            for (colonne = 0; colonne < n; colonne++) {
                int conflits = nb_colonne[colonne] + nb_diag1[ligne + colonne]
                               + nb_diag2[ligne - colonne + n - 1];
                if (conflits < minimum) {
                    minimum = conflits;
                    nombre_meilleures = 0;
                }
                if (conflits == minimum) {
                    meilleures[nombre_meilleures++] = colonne;
                }
            }
            colonne = meilleures[hasard(nombre_meilleures)];
            colonne_de[ligne] = colonne;
            nb_colonne[colonne]++;
            nb_diag1[ligne + colonne]++;
            nb_diag2[ligne - colonne + n - 1]++;
            /* Même une caméra restée sur place compte comme un déplacement. */
            deplacements++;
            noeuds++;
        }
    }
}

/* ------------------------------------------------------------------ */
/* Bonus : backtracking avec trois masques de 32 bits                   */
/* ------------------------------------------------------------------ */

/* Les diagonales indiquent les colonnes attaquées sur la ligne courante.
   À la ligne suivante, on les décale d'une colonne. */
static void placer_bits(int ligne, uint32_t colonnes, uint32_t diag1, uint32_t diag2)
{
    if (ligne == n) {
        solution_trouvee();
        return;
    }
    for (int colonne = 0; colonne < n; colonne++) {
        uint32_t bit = (uint32_t)1 << colonne;
        if (((colonnes | diag1 | diag2) & bit) == 0) {
            colonne_de[ligne] = colonne;
            noeuds++;
            placer_bits(ligne + 1, colonnes | bit, (diag1 | bit) >> 1,
                        (diag2 | bit) << 1);
            if (trouve) {
                return;
            }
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
    if (strcmp(argv[1], "naif") != 0 && strcmp(argv[1], "occupation") != 0
            && strcmp(argv[1], "minconflits") != 0 && strcmp(argv[1], "bits") != 0) {
        erreur("algorithme inconnu : %s", argv[1]);
    }
    if (!texte_vers_entier(argv[2], &valeur)) {
        erreur("N doit etre un entier : %s", argv[2]);
    }
    int limite = N_MAX;
    if (strcmp(argv[1], "minconflits") == 0) {
        limite = N_MAX_MINCONFLITS;
    } else if (strcmp(argv[1], "bits") == 0) {
        limite = N_MAX_BITS;
    }
    if (valeur < 1 || valeur > limite) {
        erreur("N doit etre compris entre 1 et %d", limite);
    }
    if (argc == 4 && strcmp(argv[3], "tout") != 0) {
        erreur("option inconnue : %s (seule l'option tout existe)", argv[3]);
    }
    if (argc == 4 && strcmp(argv[1], "minconflits") == 0) {
        erreur("minconflits ne peut pas compter tous les placements");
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
    if (strcmp(argv[1], "naif") == 0 || strcmp(argv[1], "occupation") == 0) {
        colonne_occupee = allouer(n, sizeof(int));
        diag1_occupee = allouer(2 * n - 1, sizeof(int));
        diag2_occupee = allouer(2 * n - 1, sizeof(int));
    }
    if (strcmp(argv[1], "minconflits") == 0) {
        nb_colonne = allouer(n, sizeof(int));
        nb_diag1 = allouer(2 * n - 1, sizeof(int));
        nb_diag2 = allouer(2 * n - 1, sizeof(int));
        lignes_conflit = allouer(n, sizeof(int));
        meilleures = allouer(n, sizeof(int));
    }

    /* 3. L'algorithme, et lui seul, est chronométré */
    debut = chrono_ms();
    if (strcmp(argv[1], "naif") == 0) {
        placer_naif(0);
    } else if (strcmp(argv[1], "occupation") == 0) {
        placer_occupation(0);
    } else if (strcmp(argv[1], "minconflits") == 0) {
        placer_minconflits();
    } else {
        placer_bits(0, 0, 0, 0);
    }
    duree = chrono_ms() - debut;

    /* 4. Résultat sur stdout, temps sur stderr */
    afficher_resultat();
    afficher_temps("TEMPS_MS", duree);

    free(colonne_de);
    free(colonne_occupee);
    free(diag1_occupee);
    free(diag2_occupee);
    free(nb_colonne);
    free(nb_diag1);
    free(nb_diag2);
    free(lignes_conflit);
    free(meilleures);
    return 0;
}
