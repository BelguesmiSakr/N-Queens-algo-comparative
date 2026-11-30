# Projet N reines - Placement de caméras (Sujet D)

Projet final d'algorithmie comparative. Le client, Sécuriplace, veut placer N caméras
sur un parking de N × N places sans que deux caméras soient sur la même ligne,
la même colonne ou la même diagonale (problème des N reines).

Chaque algorithme est codé deux fois : en **C** et en **JavaScript (Node)**.

## Organisation du dépôt

```
c/            sources C, commun.c, commun.h et Makefile
javascript/   sources JavaScript (Node)
data/         générateur de données
tests/        liste des cas de test (cas_tests.txt)
bench/        liste des cas de mesure
scripts/      comparer.py et mesurer.py (fournis par le kit, non modifiés)
results/      mesures (CSV) et graphiques
docs/         rapport d'analyse (PDF), support d'oral et énoncés
```

## Outils nécessaires

- gcc (MinGW sous Windows, ou WSL / Linux / macOS)
- Python 3 (pour les scripts de comparaison et de mesure)
- Node.js (version 18 ou plus)

Sous Windows, la commande Python s'appelle `python` ; ailleurs, souvent `python3`.

## Lancement

```
./programme <algorithme> <N>          cherche un placement
./programme <algorithme> <N> tout     compte tous les placements
```

Algorithmes : `naif`, `occupation` (socle), `minconflits` (approfondissement).

## Compiler et lancer

Depuis le dossier `c/` :

```
make
```

Sans `make` :

```
gcc -std=c11 -O2 -Wall -Wextra -o nreines nreines.c commun.c
```

Puis, depuis la racine du dépôt :

```
c/nreines naif 8
node javascript/nreines.js naif 8
```

## Vérifier que les deux versions donnent la même sortie

```
python scripts/comparer.py --cmd1 "c/nreines" --cmd2 "node javascript/nreines.js" --cas tests/cas_tests.txt
```

Sous Windows, écrivez le chemin avec une barre oblique inverse et l'extension : `--cmd1 "c\nreines.exe"`.

## Mesurer

```
python scripts/mesurer.py --cmd "c/nreines" --langage C --cas bench/cas_mesures.txt --sortie results/mesures.csv
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_mesures.txt --sortie results/mesures.csv
```

## Avancement

- [x] Étape 1 : structure du dépôt, outils installés, exemple du kit testé
- [ ] Étape 2 : socle (naif, occupation) en C et en JavaScript
- [ ] Étape 3 : cas limites et entrées invalides
- [ ] Étape 4 : mesures et graphiques
- [ ] Étape 5 : min-conflits, vérificateur, optimisation
- [ ] Étape 6 : rapport et oral
