/*
 * Vérifie la première ligne de la sortie de nreines en O(N).
 * Lancement : nreines minconflits 1000 | verificateur 1000
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "commun.h"

#define N_MAX 10000
#define TAILLE_TAMPON 128000

static int verifier_arguments(int argc, char *argv[])
{
    long long valeur;

    if (argc != 2) {
        erreur("utilisation : %s <N>", argv[0]);
    }
    if (!texte_vers_entier(argv[1], &valeur)) {
        erreur("N doit etre un entier : %s", argv[1]);
    }
    if (valeur < 1 || valeur > N_MAX) {
        erreur("N doit etre compris entre 1 et %d", N_MAX);
    }
    return (int)valeur;
}

/* Lecture bornée : une ligne trop longue doit donner INVALIDE, pas ERREUR.
   Les lignes suivantes (NOEUDS, par exemple) ne sont pas examinées. */
static const char *lire_premiere_ligne(char *ligne)
{
    int caractere;
    int longueur = 0;

    while ((caractere = fgetc(stdin)) != EOF && caractere != '\n') {
        if (longueur == TAILLE_TAMPON - 1) {
            return "ligne trop longue";
        }
        if (caractere == '\0') {
            return "caractere nul";
        }
        ligne[longueur++] = (char)caractere;
    }
    if (ferror(stdin)) {
        return "lecture impossible";
    }
    if (longueur > 0 && ligne[longueur - 1] == '\r') {
        longueur--;
    }
    ligne[longueur] = '\0';
    return NULL;
}

static const char *verifier_placement(int n, char *mots[], int nombre,
                                    int colonne_occupee[], int diag1_occupee[],
                                    int diag2_occupee[])
{
    if (nombre == 0) {
        return "premiere ligne vide";
    }
    if (strcmp(mots[0], "AUCUNE_SOLUTION") == 0) {
        if (nombre != 1 || (n != 2 && n != 3)) {
            return "absence de solution injustifiee";
        }
        return NULL;
    }
    if (strcmp(mots[0], "SOLUTION") != 0) {
        return "SOLUTION attendue";
    }
    if (nombre != n + 1) {
        return "nombre de colonnes incorrect";
    }
    for (int ligne = 0; ligne < n; ligne++) {
        long long valeur;
        if (!texte_vers_entier(mots[ligne + 1], &valeur) || valeur < 0 || valeur >= n) {
            return "colonne hors limites ou non entiere";
        }
        int colonne = (int)valeur;
        int d1 = ligne + colonne;
        int d2 = ligne - colonne + n - 1;

        if (colonne_occupee[colonne]) {
            return "colonne utilisee deux fois";
        }
        if (diag1_occupee[d1] || diag2_occupee[d2]) {
            return "diagonale partagee";
        }
        colonne_occupee[colonne] = 1;
        diag1_occupee[d1] = 1;
        diag2_occupee[d2] = 1;
    }
    return NULL;
}

static int afficher_resultat(const char *raison)
{
    if (raison != NULL) {
        printf("INVALIDE %s\n", raison);
        return 1;
    }
    printf("VALIDE\n");
    return 0;
}

int main(int argc, char *argv[])
{
    /* 1. Vérification des arguments */
    int n = verifier_arguments(argc, argv);

    /* 2. Réservation des tableaux et lecture de la première ligne */
    char *ligne = allouer(TAILLE_TAMPON, sizeof(char));
    char **mots = allouer(n + 1, sizeof(char *));
    int *colonne_occupee = allouer(n, sizeof(int));
    int *diag1_occupee = allouer(2 * n - 1, sizeof(int));
    int *diag2_occupee = allouer(2 * n - 1, sizeof(int));
    const char *raison = lire_premiere_ligne(ligne);

    /* 3. Vérification du placement avec les tableaux d'occupation */
    if (raison == NULL) {
        int nombre = decouper(ligne, mots, n + 1);
        raison = verifier_placement(n, mots, nombre, colonne_occupee,
                                    diag1_occupee, diag2_occupee);
    }

    /* 4. Affichage du résultat et libération de la mémoire */
    int code = afficher_resultat(raison);
    free(ligne);
    free(mots);
    free(colonne_occupee);
    free(diag1_occupee);
    free(diag2_occupee);
    return code;
}
