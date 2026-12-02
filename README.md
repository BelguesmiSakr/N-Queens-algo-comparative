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
scripts/      comparer.py et mesurer.py (fournis par le kit, non modifiés), graphiques.py
results/      mesures (CSV), graphiques (PNG) et rapport.md (analyse des mesures)
docs/         rapport d'analyse (PDF), support d'oral et énoncés
```

## Outils nécessaires

- gcc (MinGW sous Windows, ou WSL / Linux / macOS)
- Python 3 (pour les scripts de comparaison et de mesure), avec `pandas` et `matplotlib`
  pour `scripts/graphiques.py` (`pip install pandas matplotlib`)
- Node.js (version 18 ou plus)

Sous Windows, la commande Python s'appelle `python` ; ailleurs, souvent `python3`.

## Lancement

```
./programme <algorithme> <N>          cherche un placement
./programme <algorithme> <N> tout     compte tous les placements
```

Algorithmes : `naif`, `occupation` (socle), `minconflits` (approfondissement).

## Les approches

### Idée commune : le backtracking ligne par ligne

Un placement valide contient exactement **une caméra par ligne**. On ne cherche donc pas
parmi les N² cases : on choisit une colonne pour la ligne 0, puis pour la ligne 1, etc.
Une solution est simplement un tableau :

```
colonne_de[ligne] = colonne de la caméra de cette ligne
N = 8  ->  0 4 7 5 2 6 1 3
```

Le **backtracking** (retour arrière) essaie, puis défait quand il est bloqué :

1. sur la ligne courante, on essaie les colonnes 0, 1, 2... dans l'ordre croissant ;
2. si la case est libre, on y pose une caméra et on **descend** à la ligne suivante
   (appel récursif) ;
3. si aucune colonne ne convient, on **remonte** à la ligne précédente et on déplace
   sa caméra vers la colonne suivante ;
4. si on atteint la ligne N, les N caméras sont posées : c'est une solution.

En mode « un placement », on s'arrête à la première solution. En mode `tout`, on la
compte et on continue la recherche.

**Exemple pour N = 4** (chaque ● est un nœud, c'est-à-dire une caméra posée) :

```
● (0,0)
  ● (1,2)
      ligne 2 : les 4 colonnes sont attaquées -> on remonte
  ● (1,3)
    ● (2,1)
        ligne 3 : tout est attaqué -> on remonte
      (2,2), (2,3) attaquées -> on remonte
    plus de colonne sur la ligne 1 -> on remonte
● (0,1)
  ● (1,3)
    ● (2,0)
      ● (3,2) -> ligne 4 = N -> SOLUTION 1 3 0 2
```

Le programme affiche `NOEUDS 8` : 8 caméras ont été posées pendant la recherche.

### Approche 1 : backtracking naïf (`naif`, fiche E1)

Avant de poser une caméra en (ligne, colonne), on **parcourt toutes les caméras déjà
posées** sur les lignes 0 à ligne-1 :

- **même colonne** : `c == colonne` ;
- **même diagonale** : sur une diagonale, quand on avance d'une ligne, on avance
  d'une colonne. Deux cases sont donc sur la même diagonale si
  **écart de colonnes = écart de lignes** : `|c - colonne| == ligne - l`
  (pas besoin de valeur absolue à droite, car `l < ligne`) ;
- **même ligne** : impossible, puisqu'on pose une seule caméra par ligne.

Quand on remonte, il n'y a rien à défaire : `colonne_de[ligne]` sera simplement
écrasé, et la vérification ne lit que les lignes au-dessus de la ligne courante.

Défaut : la vérification devient plus lente en profondeur. Sur la ligne 30, on compare
avec 30 caméras.

### Approche 2 : tableaux d'occupation (`occupation`, fiche E2)

Au lieu de tout reparcourir, on **mémorise** ce qui est occupé dans trois tableaux :

| Tableau | Taille | Indice | Pourquoi |
|---|---|---|---|
| `colonne_occupee` | N | `colonne` | une case par colonne |
| `diag1_occupee` | 2N-1 | `ligne + colonne` | constant sur une diagonale « / » |
| `diag2_occupee` | 2N-1 | `ligne - colonne + N - 1` | constant sur une diagonale « \ » |

Le `+ N - 1` décale les valeurs de -(N-1)...N-1 vers 0...2N-2, pour pouvoir les
utiliser comme indice de tableau.

Valeurs de `ligne + colonne` pour N = 4 : les cases qui ont le même nombre forment
une diagonale « / », d'où 2N-1 = 7 diagonales.

```
0 1 2 3
1 2 3 4
2 3 4 5
3 4 5 6
```

Tester une case coûte maintenant **3 lectures de tableau**, quelle que soit la
profondeur.

Règle importante : quand on pose une caméra, on marque 3 cases. Quand on la retire
(retour arrière), on doit **les démarquer**, sinon les tableaux indiqueraient une
caméra qui n'est plus là.

### Comparaison des deux approches du socle

Les deux approches essaient **les mêmes colonnes dans le même ordre** et rejettent
**exactement les mêmes cases**. Elles parcourent donc le même arbre de recherche et
affichent **le même nombre de nœuds**. Exemple mesuré :

| N = 12, `tout` | NOEUDS | C | JavaScript |
|---|---|---|---|
| naif | 856 188 | 131 ms | 210 ms |
| occupation | 856 188 | 57 ms | 121 ms |

Le gain de la seconde approche ne vient donc pas d'un nombre de nœuds plus faible,
mais de **nœuds traités plus vite** : la vérification d'une case passe de O(N) à O(1).

| | naif | occupation |
|---|---|---|
| Temps | exponentiel en N, O(N) par case testée | exponentiel en N, O(1) par case testée |
| Mémoire | O(N) : `colonne_de` + récursion de profondeur N | O(N) : en plus, 3 tableaux (N + 2 × (2N-1) cases) |

### Choix d'implémentation

- **Variables globales** (`n`, `colonne_de`, `noeuds`, `trouve`...) : tous les appels
  récursifs les partagent, comme dans le pseudo-code du sujet. C'est le plus simple.
- **`if (trouve) return;`** après chaque appel récursif : dès qu'une solution est trouvée,
  chaque niveau remonte sans rien modifier, donc `colonne_de` contient encore la solution.
- **`N_MAX = 1000`** : la récursion descend à N niveaux. Un N énorme pourrait saturer la
  pile d'appels (en JavaScript, environ 10 000 niveaux), et le programme ne doit jamais
  planter. Le client a des parkings jusqu'à 1000 × 1000.
- **Lecture de N en JavaScript** : on utilise une expression régulière, et pas
  `parseInt` seul, car `parseInt("8a")` renvoie 8 alors que la version C refuse « 8a ».
  Les deux versions doivent accepter et refuser exactement les mêmes entrées.
- **Les tableaux sont créés avant le chronomètre** : seul l'algorithme est mesuré.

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

Cas mesurés : `bench/cas_mesures.txt` (un placement pour N = 8 à 32, tous les placements pour N = 4 à 14).
Sous Windows, écrivez `--cmd "c\nreines.exe"` (la barre oblique simple n'est pas acceptée).

```
python scripts/mesurer.py --cmd "c/nreines" --langage C --cas bench/cas_mesures.txt --sortie results/mesures.csv
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_mesures.txt --sortie results/mesures.csv
```

## Résultats (étape 4)

Mesures dans `results/mesures.csv` (médiane de 5 exécutions, 3 échauffements pour Node),
graphiques générés par `python scripts/graphiques.py` : `results/temps_un_placement.png`,
`results/temps_tout.png`, `results/memoire.png`.

| Cas | C naif | C occupation | JS naif | JS occupation |
|---|---|---|---|---|
| un placement, N = 32 | 18,6 s | 6,7 s | 45,7 s | 13,7 s |
| `tout`, N = 14 | 2,9 s | 1,3 s | 5,0 s | 2,6 s |

- Le temps croît de façon **exponentielle** (droites sur l'échelle logarithmique).
- `occupation` est environ **2 à 3 fois plus rapide** que `naif`, dans les deux langages,
  pour un même nombre de nœuds.
- C est environ 2 fois plus rapide que JavaScript sur les grands N.
- Mémoire : ~4 Mo en C, ~34 Mo en JavaScript (essentiellement la base de Node), quasi
  identique entre les deux algorithmes.

Explication simplifiée des mesures et des comparaisons : [results/rapport.md](results/rapport.md).

## Point de reprise (dernière mise à jour : 02/12/2026)

Cette section permet de reprendre le travail dans une nouvelle session.

### État actuel

- Socle terminé : `naif` et `occupation` fonctionnent en C (`c/nreines.c`) et en
  JavaScript (`javascript/nreines.js`), avec la même structure : `verifier_arguments` /
  `verifierArguments`, `afficher_resultat` / `afficherResultat`, puis `main` en 4 étapes.
- `comparer.py` donne **29 cas identiques sur 29** (revérifié après la fusion du 02/12).
- **Étape 4 faite** (commit `03c3c3a`) :
  - `bench/cas_mesures.txt` : un placement N = 8 à 32 (pas de 4), `tout` N = 4 à 14 ;
  - `results/mesures.csv` : 56 cas × 2 langages, médiane de 5, 3 échauffements pour Node ;
  - `scripts/graphiques.py` → `temps_un_placement.png`, `temps_tout.png`, `memoire.png` ;
  - `results/rapport.md` : explication des mesures et conclusions (exponentiel,
    `occupation` 2 à 3 fois plus rapide, C ≈ 2 fois plus rapide, mémoire ~4 Mo / ~34 Mo).
- Le dépôt est sur GitHub : `BelguesmiSakr/N-Queens-algo-comparative`.

### Décisions déjà prises

- Second langage : **JavaScript (Node)**.
- Règle d'or du groupe : **le code le plus simple possible**, commentaires et rapport
  **en français**.
- Noms des algorithmes : `naif`, `occupation`, puis `minconflits` (approfondissement).
- `N_MAX = 1000` : évite une récursion trop profonde (le programme ne doit jamais planter).
- En JavaScript, N est lu avec une expression régulière (et pas `parseInt` seul), pour
  accepter et refuser exactement les mêmes entrées que `strtoll` en C.
- Sous Windows, `comparer.py` a besoin du chemin `c
reines.exe`. Dans PowerShell, on lance
  un programme du dossier courant avec `.\` devant.
- Un seul fichier de cas de mesure (`bench/cas_mesures.txt`) plutôt que deux.

### Reste à compléter pour l'étape 4

- **Machine de mesure** : noter dans `results/rapport.md` le processeur, la RAM, le système
  (Windows ou WSL) et les versions de gcc et Node. Sans cela les mesures ne sont pas
  reproductibles.
- **Mémoire de base** : programmes vides `c/vide.c` et `javascript/vide.js`, pour montrer
  que les ~4 Mo / ~34 Mo viennent du langage et pas de l'algorithme (affirmé dans le
  rapport, mais pas encore mesuré).
- **Nœuds en fonction de N** : `mesures.csv` ne contient pas les NOEUDS. Les relever
  (ils sont identiques pour `naif` et `occupation`, et en C et en JS) et tracer un graphique :
  c'est la preuve que les deux approches parcourent le même arbre.
- Facultatif : temps par nœud (temps / NOEUDS), qui montre directement le gain O(N) → O(1).

### Prochaines étapes

1. **Étape 5 - Approfondissement** :
   - `minconflits` en C et en JS, avec un générateur de hasard écrit à la main, identique
     dans les deux langages (même graine donc même sortie, pour que `comparer.py` passe) ;
   - le programme **vérificateur** (relit un placement et dit s'il est valide) ;
   - ajouter des cas `minconflits` dans `tests/cas_tests.txt` ;
   - mesurer N = 100, 1 000 et 10 000 (attention : `N_MAX = 1000` limite aujourd'hui N ;
     `minconflits` n'est pas récursif, il peut accepter plus) ;
   - une optimisation (masques de bits sur `occupation`) avec le gain mesuré.
2. **Étape 6** : rapport PDF (6 parties, en français) en reprenant `results/rapport.md`,
   support d'oral, répétition.

### Points d'attention

- Les deux membres du groupe doivent faire des commits (l'historique est vérifié).
- À l'oral, l'enseignant peut supprimer du code et demander de le réécrire : chacun doit
  comprendre chaque ligne (y compris `scripts/graphiques.py`).
- Lors d'une fusion (merge) du README, vérifier que cette section n'est pas perdue.

## Avancement

- [x] Étape 1 : structure du dépôt, outils installés, exemple du kit testé
- [x] Étape 2 : socle (naif, occupation) en C et en JavaScript
- [x] Étape 3 : cas limites et entrées invalides (29 cas identiques sur 29)
- [x] Étape 4 : mesures et graphiques (reste : machine de mesure, mémoire de base, nœuds)
- [ ] Étape 5 : min-conflits, vérificateur, optimisation
- [ ] Étape 6 : rapport et oral
