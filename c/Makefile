# Makefile du projet N reines
#
# "make"        : compile le programme nreines et le lanceur de mémoire
# "make clean"  : supprime les programmes compilés
#
# Sans make (Windows), compilez à la main depuis le dossier c/ :
#     gcc -std=c11 -O2 -Wall -Wextra -o nreines nreines.c commun.c

CC = gcc
CFLAGS = -std=c11 -O2 -Wall -Wextra

tout: nreines lanceur_memoire

# Programme principal : toutes les approches (naif, occupation, ...)
nreines: nreines.c commun.c commun.h
	$(CC) $(CFLAGS) -o nreines nreines.c commun.c

# Lanceur utilisé par scripts/mesurer.py pour mesurer la mémoire
# (Linux, macOS et WSL uniquement, inutile sous Windows).
lanceur_memoire: lanceur_memoire.c
	$(CC) $(CFLAGS) -o lanceur_memoire lanceur_memoire.c

clean:
	rm -f nreines nreines.exe lanceur_memoire
