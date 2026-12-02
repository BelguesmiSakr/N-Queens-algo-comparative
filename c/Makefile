# Makefile du projet N reines
#
# "make"        : compile nreines, verificateur et le lanceur de mémoire (hors Windows)
# "make clean"  : supprime les programmes compilés
#
# Sans make (Windows), compilez à la main depuis le dossier c/ :
#     gcc -std=c11 -O2 -Wall -Wextra -o nreines nreines.c commun.c

CC = gcc
CFLAGS = -std=c11 -O2 -Wall -Wextra

# Le lanceur du kit utilise les appels système Unix, absents sous Windows.
ifeq ($(OS),Windows_NT)
EXT = .exe
LANCEUR =
else
EXT =
LANCEUR = lanceur_memoire
endif

tout: nreines$(EXT) verificateur$(EXT) vide$(EXT) $(LANCEUR)

.PHONY: tout clean

# Programme principal : toutes les approches (naif, occupation, ...)
nreines$(EXT): nreines.c commun.c commun.h
	$(CC) $(CFLAGS) -o $@ nreines.c commun.c

# Vérification d'un placement lu sur l'entrée standard.
verificateur$(EXT): verificateur.c commun.c commun.h
	$(CC) $(CFLAGS) -o $@ verificateur.c commun.c

# Programme vide : mémoire de base d'un programme C, pour comparer avec nreines.
vide$(EXT): vide.c
	$(CC) $(CFLAGS) -o $@ vide.c

# Lanceur utilisé par scripts/mesurer.py pour mesurer la mémoire
# (Linux, macOS et WSL uniquement, inutile sous Windows).
lanceur_memoire: lanceur_memoire.c
	$(CC) $(CFLAGS) -o lanceur_memoire lanceur_memoire.c

clean:
ifeq ($(OS),Windows_NT)
	if exist nreines.exe del /Q nreines.exe
	if exist verificateur.exe del /Q verificateur.exe
	if exist vide.exe del /Q vide.exe
else
	rm -f nreines verificateur vide lanceur_memoire
endif
