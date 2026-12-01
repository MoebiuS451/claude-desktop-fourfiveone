# desktop-fourfiveone

*Un feu le long du bas de l'app Claude desktop, d'après Fahrenheit 451.* Un mod Claude Code.

[English](README.md) (fait foi)

![Quatre vues : le fil sombre midnight au-dessus du feu ; le fil clair vellum sur une page roussie en bas ; moteur tongues+particles ; moteur volume](docs/preview.png?v=2026-12-01b)

![Le feu par défaut en mouvement](docs/preview-animated.gif?v=2026-12-01b)

![Les quatre moteurs de flammes au même instant](docs/engines.png?v=2026-12-01b)

## Ce qu'il fait

- **Un feu simulé, pas une boucle.** À chaque image, le GPU fait avancer un petit fluide (vitesse, pression, chaleur) : poussée d'Archimède, turbulence en bruit rotationnel, confinement de vorticité, seize itérations de Jacobi sur la pression et une projection qui garde l'écoulement sans divergence. Les langues de flamme sont un bruit déformé qui monte dans cet écoulement : la simulation apporte les rafales, les embrasements et le souffle du pointeur, le bruit les fines langues.
- **Une lumière de feu.** Couleur de corps noir en haute dynamique, tone mapping filmique : racines blanches, corps orange, pointes rouges. Deux couches (une plus lente et plus floue derrière), un bloom calculé sur les flammes elles-mêmes, des braises qui montent en courtes traînées, une fumée portée par le même écoulement, l'air qui tremble au-dessus.
- **Le mode de l'app, suivi.** En sombre, une nuit noir bleuté. En clair, une page dont le bord inférieur est carbonisé et roussi, les mêmes flammes le long. Pas de négatif : les couleurs des flammes restent identiques dans les deux modes.
- **Trois chartes par mode** pour le fil au-dessus du feu, avec un verre à transparence réglable.
- **La jauge de contexte, en degrés Fahrenheit.** 451 °F correspond au seuil de relance du fil. Un halo de chaleur derrière le feu passe du rouge sombre au blanc incandescent, un front de brûlure avance le long du bord inférieur, et une petite lecture en bas à droite donne la température. Au-delà de 451, le halo respire et tout le bord brûle.
- **Cache froid.** Après une heure sans requête (la durée de vie du cache), le feu couve sous la braise et la fumée ; la requête suivante le ranime.
- **Le pointeur.** Le déplacer remue l'air et couche les flammes ; un clic jette une page au feu, qui s'embrase.

## Installation

```
/plugin marketplace add MoebiuS451/claude-desktop-fourfiveone
/plugin install desktop-fourfiveone@desktop-fourfiveone
```

Redémarrer l'app (un fil garde la version de son démarrage). Un seul mod de fond actif à la fois.

## Tout essayer tout de suite

`/desktop-fourfiveone` liste les réglages et leurs valeurs ; `/desktop-fourfiveone engine particles`, `/desktop-fourfiveone night kerosene`, `/desktop-fourfiveone mode light`… les changent aussitôt (gardés jusqu'à `/desktop-fourfiveone reset`). `/desktop-fourfiveone cold on` et `/desktop-fourfiveone fill 1.05` montrent le cache froid et la jauge au-delà de 451 °F pour la session. Utile quand le mod est chargé pour une session seulement : l'app n'affiche alors pas de page de réglages.

## Réglages

Voir le tableau du [README anglais](README.md#settings) : palettes `midnight`/`kerosene`/`salamander` (sombre) et `vellum`/`newsprint`/`foolscap` (clair), mode `auto`, moteur de flammes `tongues`/`particles`/`volume`/`tongues+particles`, couleurs de flammes `pyre`/`salamander`/`phoenix`/`gas`/`chemical`, intensité `muted`, hauteur `low` à `towering`, allure, bloom, luminosité, verre, jauge, braises, air chaud, effets du pointeur.

## Fonctionnement

`hooks/fire-shader.ts` est écrit dans le langage de shader de l'app et contrôlé par `claude plugin validate`. Le mod lit la date de modification du transcript de session (jamais son contenu) et ne fait ni appel réseau, ni lancement de processus, ni écriture de fichier. Les GPU faibles et le mode Réduire les animations affichent une image vectorielle fixe.

## Crédits et licence

MIT, voir [LICENSE](LICENSE). Aucune image, aucun texte ni aucune police du roman ou de ses adaptations ; le titre est un nombre.
