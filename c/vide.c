/*
 * vide.c - Programme vide, pour mesurer la mémoire de base du C.
 *
 * Il ne fait rien, sauf afficher un temps nul pour que scripts/mesurer.py
 * l'accepte. La mémoire mesurée est donc celle d'un programme C minimal :
 * en la comparant à celle de nreines, on voit ce que coûte notre code.
 *
 * Compilation (depuis le dossier c/) :
 *     gcc -std=c11 -O2 -Wall -Wextra -o vide vide.c
 */

#include <stdio.h>

int main(void)
{
    fprintf(stderr, "TEMPS_MS 0.000\n");
    return 0;
}
