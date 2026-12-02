# Rapport de mesures – Placement de caméras (N reines)

Ce document explique simplement ce qu'on a mesuré, comment, et ce qu'on en conclut.

## 1. Ce qu'on compare

Deux algorithmes, chacun écrit en **C** et en **JavaScript (Node)**, soit 4 programmes :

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
  précèdent, car Node optimise le code au fur et à mesure.

Outils : `scripts/mesurer.py` (mesure), `scripts/graphiques.py` (courbes).
Données brutes : `results/mesures.csv`.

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

### Mémoire

Environ **4 Mo en C** et **34 Mo en JavaScript**, quel que soit l'algorithme ou N.
Les 34 Mo viennent surtout de Node lui-même, pas de notre code. Les tableaux de `occupation`
sont minuscules (quelques milliers de cases au plus). Graphique : `memoire.png`.

## 4. Ce qu'on en conclut

1. **Le temps explose avec N.** Sur les graphiques (échelle logarithmique), les courbes montent
   presque en ligne droite : c'est une croissance **exponentielle**. Passer de N = 28 à
   N = 32 multiplie le temps par 30 environ. Pour le comptage, chaque N de plus multiplie le
   temps par 5 à 6.
2. **`occupation` bat `naif`, de 2 à 3 fois** (en C comme en JavaScript), et l'écart reste à peu
   près stable quand N grandit. Ce n'est pas parce qu'il explore moins de cas (le nombre de
   nœuds est identique), mais parce que chaque test de case est plus rapide : 3 lectures au
   lieu de parcourir toutes les caméras.
3. **C est plus rapide que JavaScript**, environ 2 fois sur les grands N. JavaScript est
   beaucoup plus lent sur les petits cas (0,2 ms contre 0,01 ms pour N = 8), à cause du
   démarrage et de l'optimisation du code, mais ces durées sont sans importance pratique.
4. **Choisir l'algorithme compte plus que le langage** : en JavaScript, `occupation` (13,7 s)
   est plus rapide que `naif` en C (18,6 s) pour N = 32.
5. **La mémoire n'est pas un problème** : quelques Mo, pas de différence notable entre les
   algorithmes.

## 5. Limites et suite

- Les algorithmes `naif` et `occupation` restent exponentiels : au-delà de N ≈ 35 pour un seul
  placement, ils deviennent trop lents. Le client a des parkings jusqu'à 1000 × 1000.
- C'est le but de l'étape 5 : la méthode **min-conflits** (recherche locale), qui ne parcourt
  pas tout l'arbre de recherche et devrait gérer N = 1000 et plus.
- Les temps dépendent de la machine et des autres programmes ouverts. Seuls les **rapports**
  entre les valeurs (2 à 3 fois plus rapide, etc.) sont à retenir, pas les valeurs absolues.
