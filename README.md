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
scripts/      comparer.py et mesurer.py (fournis par le kit, non modifiés), graphiques.py, noeuds.py
results/      mesures (CSV), graphiques (PNG) et rapport.md (analyse des mesures)
docs/         rapport d'analyse (PDF), support d'oral (PDF), notes d'oral et énoncés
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

Algorithmes disponibles : `naif`, `occupation` (socle), `minconflits` (recherche locale)
et `bits` (bonus avec masques de bits).

| Algorithme | N accepté | Option `tout` |
|---|---|---|
| `naif`, `occupation` | 1 à 1 000 | oui |
| `minconflits` | 1 à 10 000 | refusée, code de sortie 1 |
| `bits` | 1 à 32 | oui |

`NOEUDS` compte les caméras posées pour les backtrackings et les **déplacements** pour
`minconflits`. Celui-ci utilise une graine fixe (42) et conserve la même suite de hasard
entre les essais : les sorties C et JavaScript sont reproductibles et identiques.
Voir la [spécification de l'étape 5](#spécification-de-létape-5) pour les détails.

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

Sous Windows avec MinGW, utilisez `mingw32-make` si la commande `make` n'existe pas.
Le Makefile compile `nreines` et `verificateur` ; le lanceur de mémoire du kit est
compilé uniquement sous Linux, macOS ou WSL.

Sans `make`, depuis `c/` :

```
gcc -std=c11 -O2 -Wall -Wextra -o nreines nreines.c commun.c
gcc -std=c11 -O2 -Wall -Wextra -o verificateur verificateur.c commun.c
```

Puis, depuis la racine du dépôt :

```
c/nreines naif 8
node javascript/nreines.js naif 8
c/nreines minconflits 1000
node javascript/nreines.js bits 8 tout
```

## Interface graphique

Ouvrez `interface/index.html` dans un navigateur (double-clic, aucune installation). Elle permet de
choisir l'algorithme et N, de résoudre d'un coup ou d'animer la recherche pas à pas, et affiche le
placement sur le parking, les nœuds, le temps et la validité. `interface/algos.js` reprend les
algorithmes du projet : mêmes placements et mêmes nœuds que les programmes C et JavaScript.

L'animation montre ce qui distingue chaque approche (bouton « Pas suivant » pour avancer étape
par étape, utile à l'oral) :

- `naif` : pour chaque case testée, des traits vers les caméras comparées une à une ; la
  caméra qui attaque est en rouge. Seule mémoire affichée : `colonneDe`.
- `occupation` : la zone de conflit (colonnes et diagonales prises) est colorée ; à chaque
  pose, les 3 lignes surveillées par la nouvelle caméra ; à chaque refus, la ligne déjà prise.
  Sous le parking, les 3 tableaux avec la case lue encadrée.
- `bits` : chaque ligne en cours affiche ses bits (1 = colonne interdite) ; sous le parking, les
  masques `colonnes`, `diag1`, `diag2` et leur OU, alignés sur les colonnes.
- `minconflits` : dégradé du vert au rouge selon le nombre de conflits de chaque case, flèche du
  déplacement choisi, courbe des caméras en conflit et coûts de la ligne choisie.

Le compteur « Coût des tests » compare le travail par case : pour N = 16 (même arbre, 10 052
nœuds), 827 932 comparaisons pour `naif`, 246 043 lectures de tableau pour `occupation`,
160 712 ET pour `bits`.
Pour dessiner dans le terminal : `python scripts/afficher.py occupation 8`.

## Vérifier que les deux versions donnent la même sortie

```
python scripts/comparer.py --cmd1 "c/nreines" --cmd2 "node javascript/nreines.js" --cas tests/cas_tests.txt
```

Sous Windows, écrivez le chemin avec une barre oblique inverse et l'extension : `--cmd1 "c\nreines.exe"`.

Le fichier contient **57 cas** : socle, références min-conflits, grands N, bonus `bits`
et entrées invalides. Les vérifications propres à l'étape 5 se lancent avec :

```
python tests/verifier_etape5.py
```

Ce programme contrôle les valeurs de référence du 5.4, les codes de sortie, les
vérificateurs et l'égalité des sorties de `bits` et `occupation`.

## Vérifier un placement

Les vérificateurs lisent la première ligne de la sortie de `nreines` et contrôlent
en O(N) le nombre de colonnes, leurs bornes et l'absence de conflit :

```
c/nreines minconflits 1000 | c/verificateur 1000
node javascript/nreines.js minconflits 1000 | node javascript/verificateur.js 1000
c/nreines occupation 8 | c/verificateur 8
echo "SOLUTION 0 1 2 3" | c/verificateur 4
```

Sous PowerShell, remplacez les exécutables C par `.\c\nreines.exe` et
`.\c\verificateur.exe`. Un placement correct donne `VALIDE` et le code 0 ; une sortie
incorrecte donne `INVALIDE <raison>` et le code 1. `AUCUNE_SOLUTION` est accepté
uniquement pour N = 2 ou 3. L'argument N doit être compris entre 1 et 10 000.

## Mesurer

Cas mesurés : `bench/cas_mesures.txt` (un placement pour N = 8 à 32, tous les placements pour N = 4 à 14).
Sous Windows, écrivez `--cmd "c\nreines.exe"` (la barre oblique simple n'est pas acceptée).

```
python scripts/mesurer.py --cmd "c/nreines" --langage C --cas bench/cas_mesures.txt --sortie results/mesures.csv
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_mesures.txt --sortie results/mesures.csv
```

Pour l'étape 5, trois listes distinctes permettent de comparer les approches sur
la même machine, en conservant les mesures historiques du socle :

| Cas | Tailles | Résultats |
|---|---|---|
| `bench/cas_minconflits.txt` | un placement, 8 à 32 par pas de 4, puis 100, 1 000 et 10 000 | `results/mesures_minconflits.csv` |
| `bench/cas_bits.txt` | mêmes tailles que le socle, un placement et `tout` | `results/mesures_bits.csv` |
| `bench/cas_occupation_etape5.txt` | mêmes tailles que `bits`, référence mesurée à nouveau | `results/mesures_occupation_etape5.csv` |

Depuis la racine, sous Windows :

```
python scripts/mesurer.py --cmd "c\nreines.exe" --langage C --cas bench/cas_minconflits.txt --sortie results/mesures_minconflits.csv
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_minconflits.txt --sortie results/mesures_minconflits.csv
python scripts/mesurer.py --cmd "c\nreines.exe" --langage C --cas bench/cas_bits.txt --sortie results/mesures_bits.csv --timeout 180
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_bits.txt --sortie results/mesures_bits.csv --timeout 180
python scripts/mesurer.py --cmd "c\nreines.exe" --langage C --cas bench/cas_occupation_etape5.txt --sortie results/mesures_occupation_etape5.csv --timeout 180
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_occupation_etape5.txt --sortie results/mesures_occupation_etape5.csv --timeout 180
python scripts/graphiques.py
```

Sous Linux, macOS ou WSL, remplacez `c\nreines.exe` par `c/nreines`.
Le script ajoute les résultats au CSV : avant de refaire une campagne, conservez
l'ancienne dans un autre fichier pour éviter les doublons. Chaque cas est répété
5 fois ; Node reçoit 3 échauffements par cas.

Les déplacements identiques dans les deux langages sont relevés dans
`results/noeuds_minconflits.csv`. Les nouveaux graphiques sont
`temps_minconflits.png`, `deplacements_minconflits.png`,
`temps_bits_un_placement.png` et `temps_bits_tout.png`, dans `results/`.
Leur analyse figure dans le [rapport de l'étape 5](results/rapport.md#6-approfondissement).

Machine des **nouvelles mesures de l'étape 5** (02/12/2026) : AMD Ryzen 5 4600H,
7,37 Gio de RAM visibles (7 916 032 000 octets), Windows 11 Home 10.0.21996,
GCC 16.2.0 (MSYS2 UCRT64), Node v24.22.3 et Python 3.13.15.
La machine d'origine de `results/mesures.csv` n'est pas documentée ; ces métadonnées
ne s'appliquent pas aux mesures historiques.

Compléments de l'étape 4 (nœuds et mémoire de base), depuis la racine, sous Windows :

```
python scripts/noeuds.py
python scripts/mesurer.py --cmd "c\vide.exe" --langage C --cas bench/cas_vide.txt --sortie results/memoire_base.csv
python scripts/mesurer.py --cmd "node javascript/vide.js" --langage JavaScript --echauffement 3 --cas bench/cas_vide.txt --sortie results/memoire_base.csv
python scripts/mesurer.py --cmd "c\nreines.exe" --langage C --cas bench/cas_memoire.txt --sortie results/memoire_base.csv
python scripts/mesurer.py --cmd "node javascript/nreines.js" --langage JavaScript --echauffement 3 --cas bench/cas_memoire.txt --sortie results/memoire_base.csv
python scripts/graphiques.py
```

`noeuds.py` prend environ 2 minutes (`naif 32` en JavaScript). Supprimez
`results/memoire_base.csv` avant de refaire la mesure de mémoire (le script ajoute à la fin).

## Résultats (étape 4)

Mesures dans `results/mesures.csv` (médiane de 5 exécutions, 3 échauffements pour Node),
graphiques générés par `python scripts/graphiques.py` : `results/temps_un_placement.png`,
`results/temps_tout.png`, `results/memoire.png`, `results/noeuds_socle.png`,
`results/temps_par_noeud.png` et `results/memoire_base.png`.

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

## Point de reprise (dernière mise à jour : 04/12/2026)

Groupe : Sakr Belguesmi, Amani Cherif, Mouloud Oumaouche.

Cette section permet de reprendre le travail dans une nouvelle session.

### État actuel

- Socle terminé : `naif` et `occupation` fonctionnent en C (`c/nreines.c`) et en
  JavaScript (`javascript/nreines.js`), avec la même structure : `verifier_arguments` /
  `verifierArguments`, `afficher_resultat` / `afficherResultat`, puis `main` en 4 étapes.
- **Étape 5 implémentée**, bonus compris : `minconflits` jusqu'à 10 000 en respectant
  l'ordre des appels au hasard et les références 5.4 ; `bits` jusqu'à 32, avec les
  mêmes solutions et nœuds que `occupation` ; vérificateurs C et JavaScript en O(N).
- `comparer.py` donne **57 cas identiques sur 57** (02/12/2026).
- `tests/verifier_etape5.py` ajoute les contrôles des références 5.4, des erreurs,
  des placements et du bonus : **234 exécutions, toutes les vérifications réussies** (02/12/2026).
- Mesures de l'étape 5 : listes `bench/cas_minconflits.txt`, `bench/cas_bits.txt` et
  `bench/cas_occupation_etape5.txt`, CSV et graphiques dédiés dans `results/`.
  Voir [les commandes](#mesurer) et le [rapport](results/rapport.md#6-approfondissement).
- **Étape 4 faite** (commit `03c3c3a`) :
  - `bench/cas_mesures.txt` : un placement N = 8 à 32 (pas de 4), `tout` N = 4 à 14 ;
  - `results/mesures.csv` : 36 cas × 2 langages, médiane de 5, 3 échauffements pour Node ;
  - `scripts/graphiques.py` → `temps_un_placement.png`, `temps_tout.png`, `memoire.png` ;
  - `results/rapport.md` : explication des mesures et conclusions (exponentiel,
    `occupation` 2 à 3 fois plus rapide, C ≈ 2 fois plus rapide, mémoire ~4 Mo / ~34 Mo).
- Le dépôt est sur GitHub : `BelguesmiSakr/N-Queens-algo-comparative`.

### Décisions déjà prises

- Second langage : **JavaScript (Node)**.
- Règle d'or du groupe : **le code le plus simple possible**, commentaires et rapport
  **en français**.
- Noms des algorithmes : `naif`, `occupation`, `minconflits` et `bits`.
- Limites : `N_MAX = 1000` pour le socle récursif, `N_MAX_MINCONFLITS = 10000`
  pour la recherche locale sans récursion, `N_MAX_BITS = 32` pour les masques de bits.
- Min-conflits : `xorshift32`, graine 42, au plus 100 essais de 10 × N déplacements ;
  l'option `tout` est refusée. Les nœuds additionnent les déplacements de tous les essais.
- En JavaScript, N est lu avec une expression régulière (et pas `parseInt` seul), pour
  accepter et refuser exactement les mêmes entrées que `strtoll` en C.
- Sous Windows, `comparer.py` a besoin du chemin `c\nreines.exe`. Dans PowerShell, on lance
  un programme du dossier courant avec `.\` devant.
- Un fichier de cas de mesure par campagne, partagé par C et JavaScript ; les mesures
  historiques du socle restent dans `results/mesures.csv`.

### Compléments de l'étape 4 (faits le 02/12/2026)

- **Nœuds du socle** : `scripts/noeuds.py` → `results/noeuds_socle.csv` et
  `noeuds_socle.png`. Identiques pour `naif` et `occupation`, en C et en JS, sur les 36 cas.
- **Temps par nœud** : `temps_par_noeud.png` ; `naif` coûte plus cher par nœud quand N
  grandit (O(N) par case), `occupation` reste presque stable (O(1) par case).
- **Mémoire de base** : `c/vide.c` et `javascript/vide.js`, mesurés avec `nreines` sur une
  même machine → `results/memoire_base.csv` et `memoire_base.png`. C : ~4,3 Mo dans tous les
  cas, comme le programme vide ; JS : ~41 Mo pour Node seul, + 5 Mo au plus (minconflits 10000).
- **Seuil d'une seconde** par approche et par langage : `results/rapport.md`, section 4.
- Reste inconnu : la machine des mesures historiques (`results/mesures.csv`).

### Interface (04/12/2026)

- `interface/index.html` montre la différence entre les approches (voir
  [Interface graphique](#interface-graphique)). Animation vérifiée : mêmes placements et mêmes
  nœuds que `resoudre` pour N = 1 à 14 (60 pour min-conflits).
- **Correction** : le commit `c691da6` (interface) avait remis par erreur une ancienne version de
  `javascript/nreines.js`, sans `minconflits` ni `bits` (comparer.py : 35 cas sur 57). Le fichier
  a été rétabli depuis `5b47be2` : de nouveau **57 sur 57** et **234 vérifications** réussies.

### Prochaines étapes

1. **Étape 6** : rapport et support d'oral rédigés (`docs/`). Reste : répétition
   chronométrée de l'oral, dépôt de la version finale.

### Points d'attention

- Les deux membres du groupe doivent faire des commits (l'historique est vérifié).
- À l'oral, l'enseignant peut supprimer du code et demander de le réécrire : chacun doit
  comprendre chaque ligne (y compris `scripts/graphiques.py`).
- Lors d'une fusion (merge) du README, vérifier que cette section n'est pas perdue.

## Spécification de l'étape 5

Choix par défaut décidés le 02/12/2026 et vérifiés avec un prototype en C et en JS (mêmes
résultats dans les deux langages, N = 10 000 résolu en 0,4 s en C). L'équipe peut les
changer, mais il faut alors mettre à jour cette section **et** les valeurs de référence (5.4).

### 5.1 Lancement et limites

```
./nreines minconflits <N>
```

- `minconflits` s'ajoute aux algorithmes acceptés par `verifier_arguments` /
  `verifierArguments`, dans les **mêmes** fichiers `c/nreines.c` et `javascript/nreines.js`.
- Limites de N : `naif` et `occupation` restent à `N_MAX = 1000` (récursion) ;
  `minconflits` accepte jusqu'à **`N_MAX_MINCONFLITS = 10000`** (pas de récursion).
- `minconflits <N> tout` est **refusé** : erreur et code de sortie 1 (le sujet le précise :
  min-conflits ne peut pas compter les placements).
- Sortie identique au socle : `SOLUTION c0 ... c(N-1)` ou `AUCUNE_SOLUTION`, puis
  `NOEUDS <nombre>`. Pour min-conflits, **NOEUDS = nombre de déplacements**.
- Le chronomètre et l'affichage `TEMPS_MS` fonctionnent comme pour le socle.

### 5.2 Générateur de hasard (identique en C et en JS)

`xorshift32`, graine fixe **42**, une seule variable d'état globale, jamais réinitialisée
pendant l'exécution (les redémarrages continuent la même suite).

```c
/* C (ajouter #include <stdint.h>) */
static uint32_t etat = 42;

/* Renvoie un entier entre 0 et k-1 */
static int hasard(int k)
{
    etat ^= etat << 13;
    etat ^= etat >> 17;
    etat ^= etat << 5;
    return (int)(etat % (uint32_t)k);
}
```

```js
// JavaScript : ">>> 0" garde un entier non signé sur 32 bits, comme uint32_t en C
let etat = 42;

// Renvoie un entier entre 0 et k-1
function hasard(k) {
    etat ^= etat << 13;
    etat >>>= 0;
    etat ^= etat >>> 17;
    etat ^= etat << 5;
    etat >>>= 0;
    return etat % k;
}
```

Piège : en JS, écrire `>>` au lieu de `>>>`, ou oublier `etat >>>= 0`, donne d'autres
nombres, et `comparer.py` échoue.

### 5.3 Algorithme (fiche E3), dans cet ordre exact

Les appels à `hasard` doivent se faire **exactement** dans cet ordre, sinon C et JS
divergent.

Données : `colonne_de[N]` et trois tableaux de **compteurs** (des entiers, pas des
booléens) : `nb_colonne[N]`, `nb_diag1[2N-1]` (indice `ligne + colonne`) et
`nb_diag2[2N-1]` (indice `ligne - colonne + N - 1`).

```
noeuds <- 0
pour essai de 1 a 100                          (MAX_ESSAIS = 100)
    remettre les 3 tableaux de compteurs a 0
    pour ligne de 0 a N-1                      placement de depart au hasard
        colonne_de[ligne] <- hasard(N)
        ajouter la camera (ligne, colonne_de[ligne]) aux compteurs
    deplacements <- 0
    repeter
        liste <- lignes en conflit, par ordre croissant
                 (ligne l en conflit, avec c = colonne_de[l] :
                  nb_colonne[c] + nb_diag1[l+c] + nb_diag2[l-c+N-1] > 3,
                  car la camera se compte elle-meme 3 fois)
        si liste est vide : afficher SOLUTION, NOEUDS noeuds, et s'arreter
        si deplacements = 10 * N : sortir du repeter (essai suivant)
        ligne <- liste[hasard(taille de liste)]
        retirer la camera de cette ligne des compteurs
        pour colonne de 0 a N-1 :
            conflits = nb_colonne[colonne] + nb_diag1[ligne+colonne]
                       + nb_diag2[ligne-colonne+N-1]
        meilleures <- colonnes qui ont le minimum de conflits, par ordre croissant
        colonne_de[ligne] <- meilleures[hasard(taille de meilleures)]
        ajouter la camera a sa nouvelle place dans les compteurs
        deplacements <- deplacements + 1
        noeuds <- noeuds + 1
apres 100 essais sans solution : afficher AUCUNE_SOLUTION, NOEUDS noeuds
```

- Une étape compte comme un déplacement même si la caméra reste dans sa colonne.
- `noeuds` s'additionne sur tous les essais.
- Les compteurs donnent les conflits d'une case en **3 lectures** (comme `occupation`) :
  une étape coûte O(N), pas O(N²). C'est indispensable pour N = 10 000.
- N = 2 et N = 3 n'ont pas de solution : l'algorithme s'arrête de lui-même après 100 essais.

### 5.4 Valeurs de référence (prototype, C et JS identiques)

| Commande | Sortie attendue |
|---|---|
| `minconflits 1` | `SOLUTION 0` puis `NOEUDS 0` |
| `minconflits 2` | `AUCUNE_SOLUTION` puis `NOEUDS 2000` |
| `minconflits 3` | `AUCUNE_SOLUTION` puis `NOEUDS 3000` |
| `minconflits 4` | `SOLUTION 2 0 3 1` puis `NOEUDS 3` |
| `minconflits 8` | `SOLUTION 5 1 6 0 2 4 7 3` puis `NOEUDS 94` (2 essais) |
| `minconflits 12` | `SOLUTION 4 8 3 11 9 2 0 5 7 1 10 6` puis `NOEUDS 19` |
| `minconflits 16` | `NOEUDS 426` (3 essais) |
| `minconflits 1000` | `NOEUDS 711` |
| `minconflits 10000` | `NOEUDS 6232` |

Si l'implémentation ne retrouve pas ces valeurs, elle ne suit pas 5.2 et 5.3 à la lettre.

### 5.5 Programme vérificateur

Fichiers `c/verificateur.c` (cible ajoutée au `Makefile`, compilé avec `commun.c`) et
`javascript/verificateur.js`. Il lit la sortie de `nreines` sur l'entrée standard :

```
c/nreines minconflits 1000 | c/verificateur 1000
node javascript/nreines.js minconflits 1000 | node javascript/verificateur.js 1000
```

- Argument : N (mêmes contrôles que `nreines`, entre 1 et 10 000).
- Il lit la première ligne. Si elle contient `SOLUTION` suivi d'exactement N entiers, chacun
  entre 0 et N-1, sans deux caméras sur la même colonne ou la même diagonale (vérifié avec
  des tableaux d'occupation, en O(N)), il affiche `VALIDE` et sort avec le code 0.
- `AUCUNE_SOLUTION` est accepté seulement pour N = 2 ou 3 (les seuls N sans solution) :
  `VALIDE`, code 0.
- Dans tous les autres cas, il affiche `INVALIDE <raison courte>` (par exemple
  `INVALIDE colonne 3 utilisee deux fois`) et sort avec le code 1.
- Une ligne fait jusqu'à ~50 000 caractères pour N = 10 000 : en C, prévoir un tampon assez
  grand pour `lire_ligne` (par exemple 128 000 octets, réservé avec `allouer`) ; en JS,
  tout lire avec `fs.readFileSync(0, "utf8")`.
- Le vérificateur doit aussi accepter les sorties de `naif` et `occupation`.

### 5.6 Tests

Ajouter dans `tests/cas_tests.txt`, puis relancer `comparer.py` (tout doit être identique) :

```
minconflits 1
minconflits 2
minconflits 3
minconflits 4
minconflits 8
minconflits 100
minconflits 1000
minconflits 8 tout
minconflits 0
minconflits 10001
```

Les trois derniers doivent donner une erreur (code 1). `naif 1001` doit rester une erreur.

Vérifier aussi à la main, dans les deux langages, que le vérificateur affiche `VALIDE` pour
`minconflits` avec N = 8, 100, 1 000 et 10 000, et pour `occupation 8`, et qu'il affiche
`INVALIDE` pour une sortie fausse, par exemple `echo "SOLUTION 0 1 2 3" | c/verificateur 4`.

### 5.7 Mesures

- `bench/cas_minconflits.txt` : `minconflits` pour N = 8, 12, 16, 20, 24, 28, 32, 100,
  1000 et 10000, mesuré avec `mesurer.py` en C puis en JS (`--echauffement 3`), vers
  `results/mesures_minconflits.csv`.
- Relever NOEUDS (déplacements) pour chaque N : c'est la réponse à la question du rapport
  « en combien de déplacements ? ».
- Compléter `scripts/graphiques.py` : temps de `minconflits` comparé à `occupation`, et
  déplacements en fonction de N.

### 5.8 Bonus : masques de bits (`bits`)

- Nouvel algorithme `bits` dans `nreines` : le même backtracking que `occupation`, mais
  les 3 tableaux sont remplacés par 3 entiers de 32 bits (`uint32_t` en C ; en JS, les
  opérateurs `&`, `|` et `<<` travaillent déjà sur 32 bits).
- Limité à **N ≤ 32** (erreur au-delà, cas à ajouter aux tests).
- Même ordre de colonnes (0 à N-1) : sortie **identique** à `occupation`, NOEUDS compris.
- Mesurer avec les mêmes cas que le socle et reporter le gain par rapport à `occupation`.

### 5.9 Questions du rapport liées à l'étape 5

- Min-conflits trouve-t-il toujours un placement ? Non pour N = 2 et 3 ; parfois après
  plusieurs essais (N = 8, N = 16). En combien de déplacements ? Tableau 5.4 et mesures.
- Pourquoi ne peut-il pas compter tous les placements ? Il ne parcourt pas l'arbre de
  recherche : il s'arrête au premier placement valide, et le hasard ne garantit pas de
  visiter tous les placements, ni de ne pas revoir deux fois le même.
- Quelle approche recommander pour chaque taille ? Compter jusqu'à 14 : `occupation`
  (ou `bits`). Un placement de 8 à 1 000 : `minconflits` (moins d'une seconde).

## Avancement

- [x] Étape 1 : structure du dépôt, outils installés, exemple du kit testé
- [x] Étape 2 : socle (naif, occupation) en C et en JavaScript
- [x] Étape 3 : cas limites et entrées invalides (29 cas identiques sur 29)
- [x] Étape 4 : mesures et graphiques, nœuds, temps par nœud, mémoire de base
- [x] Étape 5 : min-conflits, vérificateurs, mesures et bonus masques de bits
- [x] Interface graphique : animation propre à chaque approche (04/12/2026)
- [x] Étape 6 (rédaction) : rapport d'analyse `docs/rapport_analyse.pdf` (5 pages, plan en 6 parties),
  support d'oral `docs/support_oral.pdf` et `docs/notes_oral.md`
  - [ ] à faire par le groupe : répéter l'oral en se chronométrant (avec une démonstration de
    l'interface, bouton « Pas suivant »),
    déposer la version finale à l'heure demandée

### Régénérer les PDF de l'étape 6

Les PDF sont produits à partir de `docs/rapport_analyse.html` et `docs/support_oral.html`
(les graphiques viennent de `results/`). Depuis `docs/`, avec Edge (Windows) :

```
msedge --headless --disable-gpu --no-pdf-header-footer --print-to-pdf=rapport_analyse.pdf rapport_analyse.html
msedge --headless --disable-gpu --no-pdf-header-footer --print-to-pdf=support_oral.pdf support_oral.html
```

Chrome fonctionne aussi (`chrome --headless ...`). Si l'un des fichiers est modifié, régénérer le PDF
et vérifier que le rapport reste entre 5 et 6 pages.
