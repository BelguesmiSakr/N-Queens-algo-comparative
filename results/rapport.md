# Rapport de mesures – Placement de caméras (N reines)

Ce document explique simplement ce qu'on a mesuré, comment, et ce qu'on en conclut.

## 1. Ce qu'on compare

Le socle compare deux algorithmes, chacun écrit en **C** et en **JavaScript (Node)**.
L'approfondissement (`minconflits` et le bonus `bits`) est présenté en section 6.

| Algorithme | Idée | Coût pour tester une case |
|---|---|---|
| `naif` | Avant de poser une caméra, on regarde toutes les caméras déjà posées. | proportionnel à N |
| `occupation` | On note dans 3 tableaux les colonnes et diagonales déjà prises. | 3 lectures, toujours pareil |

Les deux essaient **les mêmes cases dans le même ordre** : ils font exactement le même nombre
de « nœuds » (caméras posées pendant la recherche). La seule différence est la **vitesse du
test** « cette case est-elle attaquée ? ».

## 2. Ce qu'on a mesuré

Deux types de tests, choisis par le sujet :

- **Un placement** : trouver une seule solution, pour N = 8, 12, 16, 20, 24, 28, 32.
- **Tous les placements** (option `tout`) : compter toutes les solutions, pour N de 4 à 14.

Pour chaque cas :

- **Temps** : durée de l'algorithme seul (la création des tableaux n'est pas comptée).
- **Mémoire** : pic de mémoire du programme.
- **Répétitions** : 5 exécutions, on garde la **médiane** (la valeur du milieu, moins sensible
  aux accidents qu'une moyenne). Pour JavaScript, 3 exécutions d'échauffement non mesurées
  précèdent. Le script démarre un nouveau processus Node à chaque exécution : le code
  optimisé par Node ne se conserve donc pas d'un lancement à l'autre. Ces lancements
  supplémentaires servent surtout à stabiliser les caches du système.

Outils : `scripts/mesurer.py` (mesure), `scripts/noeuds.py` (nombre de nœuds),
`scripts/graphiques.py` (courbes).
Données brutes : `results/mesures.csv`, `results/noeuds_socle.csv`, `results/memoire_base.csv`.

## 3. Résultats

### Trouver un placement (temps médian en millisecondes)

| N | C naif | C occupation | JS naif | JS occupation |
|---|---|---|---|---|
| 8 | 0,01 | 0,00 | 0,20 | 0,12 |
| 12 | 0,02 | 0,01 | 0,84 | 0,18 |
| 16 | 1,08 | 0,61 | 4,90 | 4,90 |
| 20 | 26,0 | 13,3 | 54,5 | 30,6 |
| 24 | 63,8 | 28,1 | 139 | 61,3 |
| 28 | 553 | 214 | 1 311 | 458 |
| 32 | 18 616 | 6 723 | 45 692 | 13 665 |

Graphique : `temps_un_placement.png`.

### Compter tous les placements (temps médian en millisecondes)

| N | C naif | C occupation | JS naif | JS occupation |
|---|---|---|---|---|
| 8 | 0,14 | 0,08 | 2,04 | 0,95 |
| 10 | 3,13 | 1,49 | 7,34 | 6,94 |
| 12 | 86,0 | 39,6 | 144 | 76,1 |
| 13 | 473 | 224 | 797 | 418 |
| 14 | 2 889 | 1 338 | 5 047 | 2 564 |

Graphique : `temps_tout.png` (tous les N de 4 à 14 sont dans `mesures.csv`).

### Nombre de nœuds

Relevé par `scripts/noeuds.py` pour les 36 cas, en C et en JavaScript (données :
`noeuds_socle.csv`, graphique : `noeuds_socle.png`). Le nombre de nœuds ne dépend pas de la
machine : une seule exécution par cas suffit.

**`naif` et `occupation` donnent exactement le même nombre de nœuds, en C comme en
JavaScript, pour les 36 cas** (le script s'arrête avec une erreur sinon). `bits` donne lui
aussi les mêmes nœuds (vérifié par `tests/verifier_etape5.py`).

| N | Un placement | N | Tous les placements | Solutions |
|---|---|---|---|---|
| 8 | 113 | 8 | 2 056 | 92 |
| 12 | 261 | 10 | 35 538 | 724 |
| 16 | 10 052 | 11 | 166 925 | 2 680 |
| 20 | 199 635 | 12 | 856 188 | 14 200 |
| 24 | 411 608 | 13 | 4 674 889 | 73 712 |
| 28 | 3 006 298 | 14 | 27 358 552 | 365 596 |
| 32 | 87 491 425 | | | |

- **Tous les placements** : la croissance est régulière et **exponentielle** : chaque N de
  plus multiplie les nœuds par un facteur qui grandit lentement (× 4,1 de N = 8 à 9,
  × 5,9 de N = 13 à 14). C'est presque une droite sur l'échelle logarithmique.
- **Un placement** : la croissance est aussi exponentielle, mais **irrégulière**. On
  s'arrête à la première solution : le nombre de nœuds dépend de sa position dans l'arbre.
  N = 12 ne demande que 2,3 fois plus de nœuds que N = 8 (261 contre 113), alors que N = 32
  en demande 29 fois plus que N = 28.
- Les temps suivent exactement la même forme que les nœuds : la difficulté vient de la
  taille de l'arbre, pas du langage ni de l'approche.

### Temps par nœud : d'où vient le gain de `occupation` ?

Même arbre, donc même nombre de nœuds : le gain vient forcément du **coût de chaque
nœud**. Temps médian divisé par le nombre de nœuds, en nanosecondes (graphique :
`temps_par_noeud.png`) :

| Cas | C naif | C occupation | JS naif | JS occupation |
|---|---|---|---|---|
| 10 tout | 88 | 42 | 207 | 195 |
| 12 tout | 100 | 46 | 168 | 89 |
| 14 tout | 106 | 49 | 184 | 94 |
| 24 (un placement) | 155 | 68 | 338 | 149 |
| 28 (un placement) | 184 | 71 | 436 | 152 |
| 32 (un placement) | 213 | 77 | 522 | 156 |

- Pour `naif`, le coût d'un nœud **augmente avec N** (C : de 155 à 213 ns entre N = 24 et
  32) : tester une case parcourt toutes les caméras déjà posées, donc O(N).
- Pour `occupation`, il reste **presque stable** (C : de 68 à 77 ns) : 3 lectures par case,
  donc O(1). Il augmente un peu car chaque nœud essaie quand même jusqu'à N colonnes.
- L'écart entre les deux grandit donc avec N : × 2,3 pour N = 24, × 2,8 pour N = 32 en C.
- En JavaScript, les petits N (8 à 10) coûtent plus cher par nœud : le programme s'arrête
  avant que Node ait fini d'optimiser le code. Au-delà, les valeurs se stabilisent.

### Mémoire

Environ **4 Mo en C** et **34 Mo en JavaScript**, quel que soit l'algorithme ou N.
Les tableaux de `occupation` sont minuscules (quelques milliers de cases au plus).
Graphique : `memoire.png` (un panneau par langage ; les courbes `naif` et `occupation`
sont superposées).

**Mémoire de base.** Pour savoir quelle part vient du langage, on a mesuré des programmes
vides (`c/vide.c`, `javascript/vide.js`, qui ne font rien) et `nreines` **sur une même
machine**, avec `mesurer.py` (données : `memoire_base.csv`, graphique : `memoire_base.png`).
Cette machine est différente des deux autres campagnes (voir la fin de cette section) : on
compare donc les valeurs entre elles, pas avec les tableaux précédents.

| Programme | C (Mo) | JavaScript (Mo) |
|---|---|---|
| programme vide | 4,7 | 40,9 |
| `naif 8` | 4,3 | 41,4 |
| `occupation 8` | 4,3 | 41,2 |
| `bits 8` | 4,3 | 41,2 |
| `occupation 14 tout` | 4,3 | 42,0 |
| `minconflits 1000` | 4,3 | 44,0 |
| `minconflits 10000` | 4,3 | 46,3 |

- En C, `nreines` utilise **autant de mémoire qu'un programme vide** : nos tableaux
  (au plus quelques centaines de Ko pour N = 10 000) disparaissent dans les variations de
  mesure (± 0,5 Mo ; le programme vide est même un peu au-dessus).
- En JavaScript, **~41 Mo sont le coût de Node lui-même**. Notre code ajoute moins de
  1 Mo pour le socle, et environ 5 Mo pour `minconflits 10000` (5 tableaux de N nombres,
  plus le texte de la solution, environ 50 000 caractères).
- Conclusion : la mémoire n'est pas un critère de choix entre les algorithmes ; elle dépend
  du langage.

Machine de la mesure de base (02/12/2026) : AMD Ryzen 5 3550H, 15,4 Gio de RAM,
Windows 11 Home Insider Preview 10.0.26340, GCC 16.1.0 (MinGW-W64 UCRT), Node v22.19.0,
Python 3.13.7. Seule la colonne mémoire est utilisée : les temps de cette campagne ont été
pris pendant un autre calcul et ne sont pas exploités.

## 4. Ce qu'on en conclut

1. **Le temps explose avec N.** Sur les graphiques (échelle logarithmique), les courbes montent
   presque en ligne droite : c'est une croissance **exponentielle**. Passer de N = 28 à
   N = 32 multiplie le temps par 30 environ. Pour le comptage, chaque N de plus multiplie le
   temps par 5 à 6.
2. **`occupation` bat `naif`, de 2 à 3 fois** (en C comme en JavaScript), et l'écart
   **grandit un peu avec N** (C : × 2,3 pour N = 24, × 2,8 pour N = 32). Ce n'est pas parce
   qu'il explore moins de cas (le nombre de nœuds est identique, section 3), mais parce que
   **chaque nœud est traité plus vite** : 3 lectures au lieu de parcourir toutes les
   caméras posées. C'est la réponse à la question du sujet « le gain vient-il d'un nombre
   de nœuds plus faible, ou de nœuds traités plus vite ? ».
3. **C est plus rapide que JavaScript**, environ 2 fois sur les grands N. JavaScript est
   beaucoup plus lent sur les petits cas (0,2 ms contre 0,01 ms pour N = 8), à cause du
   démarrage et de l'optimisation du code, mais ces durées sont sans importance pratique.
4. **Choisir l'algorithme compte plus que le langage** : en JavaScript, `occupation` (13,7 s)
   est plus rapide que `naif` en C (18,6 s) pour N = 32.
5. **La mémoire n'est pas un problème** : quelques Mo, pas de différence notable entre les
   algorithmes ; c'est le langage qui fixe la mémoire (programmes vides, section 3).
6. **Jusqu'à quelle taille trouve-t-on un placement en moins d'une seconde ?** Le client
   exige moins d'une seconde. Les N mesurés vont de 4 en 4 : le tableau donne le plus
   grand N mesuré sous 1 s, et le premier N mesuré au-dessus.

   | Approche | C | JavaScript |
   |---|---|---|
   | `naif` | N = 28 (553 ms) ; N = 32 : 18,6 s | N = 24 (139 ms) ; N = 28 : 1,3 s |
   | `occupation` | N = 28 (214 ms) ; N = 32 : 6,7 s | N = 28 (458 ms) ; N = 32 : 13,7 s |
   | `bits` (étape 5) | N = 28 (61 ms) ; N = 32 : 1,8 s | N = 28 (155 ms) ; N = 32 : 4,9 s |
   | `minconflits` (étape 5) | N = 10 000 (226 ms) | N = 10 000 (561 ms) |

   Avec le backtracking, aucun langage ne dépasse N = 28 : très loin des parkings de
   1 000 × 1 000 du client. Seul `minconflits` respecte la contrainte sur toute la plage.
   Attention : le temps du backtracking ne croît pas régulièrement avec N (il dépend de
   la position de la première solution dans l'arbre) ; un N non mesuré entre 28 et 32
   peut être plus rapide ou plus lent.

## 5. Limites et suite

- Les algorithmes `naif` et `occupation` restent exponentiels : au-delà de N ≈ 35 pour un seul
  placement, ils deviennent trop lents. Le client a des parkings jusqu'à 1000 × 1000.
- La méthode **min-conflits** (recherche locale) ne parcourt pas tout l'arbre et résout les
  cas N = 1000 et N = 10 000 testés en section 6.
- Les temps dépendent de la machine et des autres programmes ouverts. Seuls les **rapports**
  entre les valeurs (2 à 3 fois plus rapide, etc.) sont à retenir, pas les valeurs absolues.

## 6. Approfondissement

### Machine et protocole (02/12/2026)

Les nouvelles mesures utilisent un AMD Ryzen 5 4600H, 7,37 Gio de RAM visibles
(7 916 032 000 octets), Windows 11 Home 10.0.21996, GCC 16.2.0 (MSYS2 UCRT64),
Node v24.22.3 et Python 3.13.15. Ces informations concernent cette campagne ; la
machine des mesures historiques des sections précédentes reste à retrouver.

Les commandes reproductibles figurent dans le [README](../README.md#mesurer).
Les mesures ont été exécutées successivement, avec le script du kit inchangé :
5 répétitions par cas et 3 lancements préalables supplémentaires pour Node.
Chaque lancement Node crée un nouveau processus : il ne conserve pas le code
optimisé du lancement précédent. Les tableaux sont créés avant le chronomètre ;
les temps ci-dessous viennent de `TEMPS_MS`, sans démarrage ni affichage.

Les données comprennent 92 couples langage/cas, tous de statut `OK` :

- [mesures_minconflits.csv](mesures_minconflits.csv) : 10 tailles dans chaque langage ;
- [mesures_bits.csv](mesures_bits.csv) : 18 cas dans chaque langage ;
- [mesures_occupation_etape5.csv](mesures_occupation_etape5.csv) : les mêmes 18 cas,
  remesurés pour comparer les approches sur cette machine.

Les mesures historiques de `mesures.csv` ont été conservées. Les comparaisons de
cette section utilisent uniquement les nouvelles mesures. Les temps minuscules,
arrondis à zéro dans le CSV, sont omis sur les graphiques logarithmiques ; on ne
calcule pas de gain à partir d'un temps nul.

### Min-conflits : principe et déplacements

On place une caméra par ligne, au hasard. Trois tableaux d'entiers comptent les
caméras de chaque colonne et diagonale. À chaque déplacement, on choisit une ligne
en conflit, on retire sa caméra des compteurs, puis on la place dans une colonne
qui minimise les conflits. En cas d'égalité, on choisit au hasard parmi les colonnes
minimales. Les listes sont construites par ordre croissant.

Le générateur `xorshift32`, initialisé une seule fois à 42, produit la même suite
en C et en JavaScript. Après 10 × N déplacements sans résultat, on recommence avec
un nouveau placement, au maximum 100 fois, en poursuivant la suite aléatoire.
Chaque étape compte, même si la caméra reste sur place ; `NOEUDS` cumule les
**déplacements**, y compris ceux des essais précédents.

Les compteurs donnent les conflits d'une case en trois lectures. Construire la
liste des lignes en conflit et examiner les N colonnes coûte O(N) par déplacement,
avec une mémoire O(N). Le plafond fixé à 100 essais de 10 × N déplacements donne
une borne O(N²) pour l'exécution complète, sans garantir de trouver une solution.

| N | Déplacements (C = JS) | C (ms) | JavaScript (ms) |
|---|---|---|---|
| 8 | 94 | 0,010 | 0,383 |
| 12 | 19 | 0,005 | 0,212 |
| 16 | 426 | 0,044 | 1,337 |
| 20 | 25 | 0,007 | 0,284 |
| 24 | 76 | 0,014 | 0,489 |
| 28 | 41 | 0,011 | 0,387 |
| 32 | 59 | 0,013 | 0,506 |
| 100 | 97 | 0,042 | 1,862 |
| 1000 | 711 | 1,840 | 11,236 |
| 10000 | 6232 | 226,446 | 561,266 |

Les déplacements sont aussi disponibles dans
[noeuds_minconflits.csv](noeuds_minconflits.csv). N = 8 demande deux essais et
N = 16 trois essais ; la difficulté n'augmente donc pas régulièrement à chaque N.
Pour N = 1, on obtient `SOLUTION 0`, sans déplacement. Pour N = 2 et N = 3,
les 100 essais échouent, avec respectivement 2 000 et 3 000 déplacements.
Toutes les valeurs de référence du tableau 5.4 sont retrouvées.

Graphiques : [temps comparés à occupation](temps_minconflits.png) et
[déplacements selon N](deplacements_minconflits.png).

Pour N = 10 000, les deux langages trouvent un placement en moins d'une seconde
sur cette machine. Pour N = 32, min-conflits demande environ 0,013 ms en C et
0,506 ms en JavaScript, contre environ 6,8 s et 12,6 s pour `occupation`.
Sur de très petits cas, les coûts de préparation et les essais peuvent rendre
min-conflits plus lent : en JavaScript pour N = 8, environ 0,38 ms contre 0,17 ms
pour `occupation`. Les durées et les nœuds ne sont pas proportionnels entre ces
approches : une pose en backtracking et un déplacement de recherche locale sont
des opérations différentes.

### Trouve-t-il toujours un placement ? Peut-il tous les compter ?

N = 2 et N = 3 n'ont aucune solution. Tous les autres N essayés ici sont résolus,
parfois après plusieurs essais. Cependant, une recherche locale avec un nombre
limité d'essais peut échouer pour un N qui possède des solutions. Pour N >= 4,
`AUCUNE_SOLUTION` indique donc l'épuisement des essais, et ne constitue pas une
preuve d'impossibilité ; le vérificateur refuse cette réponse.

Min-conflits ne peut pas compter tous les placements : il ne parcourt pas l'arbre
de recherche et s'arrête au premier placement valide. Il peut revisiter un même
placement et rien n'assure qu'il visitera tous les autres. L'option `tout` est
refusée avec le code de sortie 1.

### Vérifier les placements

Les programmes `c/verificateur.c` et `javascript/verificateur.js` lisent la première
ligne de la sortie de `nreines`. Ils exigent exactement N colonnes entières entre
0 et N-1 et utilisent trois tableaux d'occupation pour détecter les colonnes et
diagonales partagées en O(N). Les lignes suivantes, dont `NOEUDS`, sont ignorées.
`AUCUNE_SOLUTION` est accepté seulement pour N = 2 ou N = 3. Un résultat correct
donne `VALIDE` et le code 0, sinon `INVALIDE <raison>` et le code 1.

Le tampon C de 128 000 octets accepte la ligne d'environ 50 000 caractères de
N = 10 000. La lecture est bornée pour signaler aussi une ligne trop longue comme
invalide. Le JavaScript lit l'entrée avec `fs.readFileSync(0, "utf8")`.
Les deux vérificateurs acceptent également les placements du socle.

### Bonus : masques de bits

`bits` garde le backtracking et l'ordre des colonnes de `occupation`, mais remplace
les trois tableaux d'occupation par trois entiers de 32 bits. Les masques de
diagonales se décalent d'une colonne à chaque descente. En JavaScript, le décalage
à droite est non signé (`>>>`), comme avec `uint32_t` en C, y compris pour N = 32.
La limite est 32 ; N = 33 est refusé avec le code 1.

Les solutions, leur nombre en mode `tout` et les nœuds sont identiques à
`occupation`. Le gain vient du coût des tests, pas d'un arbre plus petit.
Voici quelques temps médians de la nouvelle campagne :

| Cas | C occupation (ms) | C bits (ms) | Gain C | JS occupation (ms) | JS bits (ms) | Gain JS |
|---|---|---|---|---|---|---|
| 24 | 31,738 | 8,855 | 3,58 fois | 54,218 | 22,505 | 2,41 fois |
| 32 | 6784,266 | 1790,984 | 3,79 fois | 12627,023 | 4898,577 | 2,58 fois |
| 12 tout | 42,817 | 13,329 | 3,21 fois | 72,079 | 27,743 | 2,60 fois |
| 14 tout | 1467,203 | 458,675 | 3,20 fois | 2404,920 | 901,536 | 2,67 fois |

Tous les cas du socle sont mesurés pour `bits` : un placement de N = 8 à 32 par
pas de 4, puis le comptage de N = 4 à 14. Graphiques :
[un placement](temps_bits_un_placement.png) et [comptage](temps_bits_tout.png).
Les masques accélèrent la recherche, mais le nombre de nœuds et la croissance
exponentielle du backtracking restent les mêmes.

### Recommandation et validation

Pour **compter jusqu'à N = 14**, utiliser `occupation`, ou `bits` pour profiter du
gain mesuré. Pour **chercher un placement de N = 8 à 1 000**, recommander
`minconflits` : les cas mesurés prennent moins d'une seconde et cette approche
résout également N = 10 000. Le backtracking garde l'intérêt d'explorer
systématiquement tous les placements et de prouver l'absence de solution.

Les commandes de validation sont `make` dans `c/` (`mingw32-make` sous Windows),
`python scripts/comparer.py --cmd1 "c\nreines.exe" --cmd2 "node javascript/nreines.js" --cas tests/cas_tests.txt`
puis `python tests/verifier_etape5.py`. La suite dédiée contrôle les références
exactes, les codes d'erreur, les sorties correctes et fausses des vérificateurs,
et l'égalité de `bits` et `occupation` pour N = 1 à 14 dans les deux modes, puis
pour N = 32 avec un placement. Le 02/12/2026, la compilation forcée passe sans
avertissement, le comparateur donne **57 cas identiques sur 57** et la suite dédiée
réussit ses **234 exécutions**. Les empreintes des fonctions du socle, des cinq
fichiers du kit et des mesures historiques sont identiques avant et après le travail.
