# Notes pour l'oral

Support : `support_oral.pdf` (11 diapositives, source `support_oral.html`).
Rapport : `rapport_analyse.pdf` (5 pages, source `rapport_analyse.html`).

## Répartition et temps (à chronométrer à la répétition)

Le temps de soutenance est donné par l'enseignant ; le découpage ci-dessous est une
proposition pour trois intervenants, à ajuster. **Chacun doit pouvoir répondre sur tout le projet.**

| Diapo | Contenu | Durée visée |
|---|---|---|
| 1-2 | Problème, contraintes du client | 1 min |
| 3-4 | Backtracking, `naif` et `occupation` | 2 min |
| 5 | Protocole de mesure et limites | 1 min |
| 6-7 | Nœuds, coût par nœud, seuil d'une seconde | 2 min |
| 8 | Min-conflits | 1 min 30 |
| 9 | Masques de bits | 1 min |
| 10-11 | Comparaison, recommandation en une phrase | 1 min 30 |

Phrase finale à dire telle quelle : *« Pour Sécuriplace, placer les caméras avec min-conflits sur les
parkings de 8 à 1 000 places de côté, en contrôlant chaque placement avec le vérificateur, et garder le
backtracking par masques de bits pour compter les placements jusqu'à 14 × 14. »*

## Questions probables et réponses courtes

- **Pourquoi `occupation` est-il plus rapide alors que le nombre de nœuds est le même ?**
  Le test d'une case passe de O(N) (parcourir les caméras posées) à O(1) (3 lectures). Mesuré :
  coût par nœud en C, `naif` 155 → 213 ns (N = 24 → 32), `occupation` 68 → 77 ns.
- **Pourquoi `diag2` utilise-t-il `+ N - 1` ?** `ligne - colonne` va de −(N−1) à N−1 ; on décale
  de N − 1 pour obtenir des indices de 0 à 2N − 2.
- **Pourquoi démarquer au retour arrière ?** Sinon les tableaux gardent la trace d'une caméra retirée
  et on rejette des cases libres.
- **Pourquoi `if (trouve) return;` après l'appel récursif ?** Pour remonter sans modifier
  `colonne_de`, qui contient alors la solution (et sans démarquer en mode « un placement »).
- **Min-conflits trouve-t-il toujours un placement ?** Non garanti : 100 essais au plus. `AUCUNE_SOLUTION`
  pour N ≥ 4 veut dire « essais épuisés ». Le vérificateur le refuse.
- **Pourquoi ne peut-il pas compter ?** Il ne parcourt pas l'arbre et s'arrête au premier placement valide.
- **Pourquoi la graine fixe ?** Pour reproduire les mesures et obtenir le même résultat en C et en
  JavaScript (`xorshift32`, graine 42, mêmes appels dans le même ordre).
- **Pourquoi la médiane ?** Elle est peu sensible aux exécutions aberrantes (autre programme actif).
- **Pourquoi JavaScript est-il lent sur les petits N ?** Démarrage de Node et code pas encore optimisé ;
  chaque lancement est un nouveau processus, l'échauffement ne garde pas le code optimisé.
- **Que valent vos mesures ?** Seuls les rapports d'une même campagne comptent : les machines
  diffèrent d'une campagne à l'autre et celle du socle n'est pas documentée (limite à reconnaître).
- **Pourquoi `bits` s'arrête-t-il à N = 32 ?** Les masques sont des entiers de 32 bits.
- **Pourquoi `N_MAX = 1000` pour le backtracking ?** La récursion descend à N niveaux ; au-delà, risque
  de saturer la pile (le programme ne doit jamais planter). `minconflits` est itératif : jusqu'à 10 000.

## À vérifier avant la soutenance

- Le projet compile et se lance sur un autre ordinateur (`make` dans `c/`, puis `comparer.py`).
- Remplacer « [noms des membres à compléter] » dans `rapport_analyse.html` et `support_oral.html`,
  puis régénérer les PDF (commande dans le README).
- Chaque membre sait réécrire `attaquee` / `placer_naif` / `placer_occupation` de mémoire.
