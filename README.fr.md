# Desktop FourFiveOne

[![Licence : MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-yes-brightgreen.svg)](https://github.com/MoebiuS451/claude-desktop-fourfiveone)
[![Mod Claude Code](https://img.shields.io/badge/Claude%20Code-mod-d97757.svg)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-0.1.12-blue.svg)](.claude-plugin/plugin.json)
[![Claude desktop](https://img.shields.io/badge/app-Claude%20desktop-555.svg)](#installation)
[![Clair + sombre](https://img.shields.io/badge/theme-light%20%2B%20dark-8a6d3b.svg)](#clair-et-sombre)

*Un feu le long du bas de l'app Claude desktop, d'après Fahrenheit 451.* Un mod Claude Code.

[English](README.md) (fait foi) | Français

![Quatre vues : le fil sombre midnight au-dessus du feu ; le fil clair vellum sur une page roussie en bas ; moteur tongues+particles ; moteur volume](docs/preview.png?v=2026-12-01b)

![Le feu en mouvement : des pages montent dans l'air chaud pendant que Claude travaille, puis retombent et brûlent](docs/preview-animated.gif?v=2026-12-02)

**L'essayer dans un navigateur** : [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-fourfiveone/main/web-version/index.html) fait tourner le même shader en direct dans une page, avec le pointeur, en mode sombre par défaut (`?mode=light` pour le mode clair, `?mode=auto` pour suivre le système) ; un tour simulé toutes les 50 s montre Claude au travail (`?think=0` l'arrête).

## Ce qu'il fait

- **Un feu simulé, pas une boucle.** À chaque image, le GPU fait avancer un petit fluide (vitesse, pression, chaleur) : poussée d'Archimède, turbulence, confinement de vorticité, seize itérations de Jacobi et une projection sans divergence. Des langues de flamme nettes montent dans cet écoulement, au-dessus d'un corps plus doux fait de milliers de volutes qu'il transporte.
- **Une lumière de feu.** Corps noir en haute dynamique, tone mapping filmique, bloom calculé sur les flammes, braises qui montent, fumée portée par le même écoulement, air qui tremble.
- **Le mode clair ou sombre de l'app, suivi** (voir [Clair et sombre](#clair-et-sombre)).
- **Trois chartes par mode** pour le fil au-dessus du feu, avec un verre à transparence réglable.
- **La jauge de contexte, en degrés Fahrenheit.** La lecture en bas à droite est le contexte du fil en milliers de tokens : 231K de contexte s'affichent **231 °F**. Un halo de chaleur passe du rouge sombre au blanc et un front de brûlure avance le long du bord inférieur à mesure que le contexte approche du seuil de relance du fil (Opus ~250K, Sonnet ~200K, Haiku 70 % de la fenêtre) ; au-delà, le halo respire et tout le bord brûle.
- **Cache froid.** Après une heure sans requête (durée de vie du cache), le feu couve sous la braise et la fumée ; la requête suivante le ranime.
- **Claude au travail.** Pendant que Claude réfléchit ou appelle des outils, des pages de livre imprimées montent du feu dans l'air chaud, une toutes les cinq secondes jusqu'à quatre, leurs lignes s'allumant une à une depuis le haut, comme lues ; chaque appel d'outil les soulève. Quand Claude se met à écrire ou que le tour s'achève, elles retombent dans le feu et brûlent. Aucun indicateur d'attente : la scène elle-même change.
- **Le pointeur.** Déplacer le pointeur sur le bas de la fenêtre souffle sur le feu : les flammes se couchent et s'attisent le long du geste. Un clic lâche une page de livre imprimée à l'endroit cliqué : elle tombe dans le feu, brûle depuis son bord inférieur, et le feu s'embrase là où elle tombe. Les pages sont composées comme un livre (lignes justifiées, mots et lettres) et, en mode clair, portent une ombre douce sur le papier.

## Le fil au-dessus du feu

Maquettes du fil dans chaque charte, sur un vrai rendu du feu (la mise en page de l'app diffère dans le détail) :

![Les trois chartes sombres (midnight, kerosene, salamander) et les trois claires (vellum, newsprint, foolscap)](docs/mockup-palettes.png?v=2026-12-01c)

Les quatre réglages du verre, de `transparent` à `frosted`, en sombre (midnight) et en clair (vellum) :

![Le verre derrière le fil : transparent, clear, normal, frosted, en sombre et en clair](docs/mockup-glass.png?v=2026-12-01c)

## Installation

Prérequis : Claude Code, par l'app Claude desktop ou en ligne de commande. Le dépôt est public : aucun compte GitHub n'est nécessaire. Le plugin s'appelle `desktop-fourfiveone` ; il figure, avec les autres thèmes Desktop, dans la marketplace `moebius451`, `MoebiuS451/claude-plugins`.

Déjà installé depuis la marketplace propre à ce dépôt (`desktop-fourfiveone@desktop-fourfiveone`) ? Il continue de marcher et de se mettre à jour ; pour passer à `moebius451`, le désinstaller, puis l'installer comme ci-dessous (les réglages suivent le nom du plugin).

### Dans l'app Claude pour ordinateur (onglet Code)

`/plugin` ne fonctionne pas dans la zone de saisie de l'app : installer par les menus.

1. Cliquer sur **+** à côté de la zone de saisie, puis **Plugins**.
2. Choisir **Add marketplace** et saisir `MoebiuS451/claude-plugins`.
3. Choisir **Add plugin**, puis **desktop-fourfiveone**, et accepter la portée utilisateur.
4. Quitter complètement l'app (icône de la zone de notification comprise) et la rouvrir : chaque fil garde la version du plugin de son démarrage.

### Dans un terminal (PowerShell, ou un shell sous macOS ou Linux)

1. Ajouter la marketplace :

```
claude plugin marketplace add MoebiuS451/claude-plugins
```

2. Installer le plugin (portée utilisateur) :

```
claude plugin install desktop-fourfiveone@moebius451
```

3. Vérifier :

```
claude plugin list
```

Attendu : `desktop-fourfiveone@moebius451`, `Scope: user`, `Status: enabled`.

4. Quitter complètement l'app Claude et la rouvrir, ou ouvrir une nouvelle session de terminal.

Installé en portée utilisateur depuis un terminal, le mod se charge aussi dans les fils de l'app.

**Dans une session Claude Code en terminal**, la même chose en une ligne : `/plugin install desktop-fourfiveone --marketplace MoebiuS451/claude-plugins`. Avec les deux commandes `/plugin` (`/plugin marketplace add …`, puis `/plugin install …`), les envoyer **une par une** : attendre la fin de la première (répondre `y` à *Add marketplace?*) ; collées ensemble, la seconde ligne n'est pas exécutée.

Un seul mod de fond à la fois : désactiver tout autre thème de fond (matrix-rain par exemple).

### Mise à jour

```
claude plugin marketplace update moebius451
```

```
claude plugin update desktop-fourfiveone@moebius451
```

Puis redémarrer l'app. Le bouton **Update** de la page du plugin dans l'app compare avec la copie locale de la marketplace, pas avec GitHub : il reste grisé tant que la première commande n'a pas tourné.

### Mises à jour automatiques

Pour une marketplace tierce, elles sont désactivées par défaut. Pour les activer, fusionner dans `~/.claude/settings.json` (`%USERPROFILE%\.claude\settings.json` sous Windows) :

```json
{
  "env": { "FORCE_AUTOUPDATE_PLUGINS": "1" },
  "extraKnownMarketplaces": {
    "moebius451": {
      "source": { "source": "github", "repo": "MoebiuS451/claude-plugins" },
      "autoUpdate": true
    }
  }
}
```

`FORCE_AUTOUPDATE_PLUGINS` est nécessaire avec l'app, qui lance Claude Code mises à jour automatiques désactivées.

### Désinstallation

```
claude plugin uninstall desktop-fourfiveone@moebius451
```

## Réglages

Deux façons de les changer :

1. **La boîte de dialogue des réglages.** App desktop : **+** à côté de la zone de saisie, **Plugins**, puis **desktop-fourfiveone** et ses réglages ; enregistrer, puis ouvrir un nouveau fil. Session en terminal : `/plugin`, **Installed**, **desktop-fourfiveone**, **Configure**. Depuis un shell : `claude plugin configure desktop-fourfiveone@desktop-fourfiveone`. Ces réglages sont gardés par Claude Code et valent pour chaque nouveau fil.
2. **La commande, en direct.** Dans n'importe quel fil, `/desktop-fourfiveone` liste les réglages et leurs valeurs ; `/desktop-fourfiveone <réglage> <valeur>` en change un aussitôt, par exemple `/desktop-fourfiveone engine volume`, `/desktop-fourfiveone night kerosene`, `/desktop-fourfiveone veil frosted`. Le changement est gardé par le mod d'un fil à l'autre et prime sur la boîte de dialogue jusqu'à `/desktop-fourfiveone reset`. Des aperçus valent pour le fil seulement : `/desktop-fourfiveone cold on` (cache froid), `/desktop-fourfiveone fill 1.05` (jauge au-delà du seuil), `/desktop-fourfiveone think demo` (un tour complet en 36 s : réflexion, trois appels d'outils, réponse ; aussi `think on`, `tool`, `answer`, `off`, `auto`) et `/desktop-fourfiveone drop` (une page lâchée du milieu de la fenêtre, sans le pointeur). Réglage `thinking` (**on**, off) : les pages de Claude au travail. La commande marche aussi là où l'app n'affiche pas de page de réglages, comme un mod chargé pour une seule session.

Le tableau complet des réglages (nom de commande, valeurs, défauts) est dans le [README anglais](README.md#settings).

### Clair et sombre

Avec `mode` sur **auto** (défaut), le mod suit le mode clair ou sombre choisi dans l'app sans jamais en imposer un : en sombre, une nuit noir bleuté ; en clair, une page dont le bord inférieur est carbonisé et roussi, les mêmes flammes le long. Chaque mode a ses trois chartes, choisies séparément (`night`, `paper`). `dark` ou `light` force un mode quel que soit celui de l'app.

## Fonctionnement

`hooks/fire-shader.ts` est écrit dans le langage de shader de l'app et contrôlé par `claude plugin validate`. Le mod lit la date de modification du transcript de session (jamais son contenu) et ne fait ni appel réseau, ni lancement de processus, ni écriture de fichier. Les GPU faibles et le mode Réduire les animations affichent une image vectorielle fixe. Détail technique et outils dans le [README anglais](README.md#how-it-works).

## Les quatre moteurs de flammes

![Les quatre moteurs de flammes au même instant : tongues, particles, tongues+particles, volume](docs/engines.png?v=2026-12-01b)

## Crédits et licence

- Auteur : **Olivier BERTHIER Msc** ([MoebiuS451](https://github.com/MoebiuS451)).
- Code : MIT, © Olivier BERTHIER Msc 2026. Voir [LICENSE](LICENSE).
- Aucune image, aucun texte ni aucune police du roman ou de ses adaptations ; le titre est un nombre.

## Liens

- Dépôt : [MoebiuS451/claude-desktop-fourfiveone](https://github.com/MoebiuS451/claude-desktop-fourfiveone)
- Version web en direct : [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-fourfiveone/main/web-version/index.html)
- Autres thèmes Claude desktop du même auteur : [claude-desktop-event-horizon](https://github.com/MoebiuS451/claude-desktop-event-horizon), [claude-desktop-blue-marble](https://github.com/MoebiuS451/claude-desktop-blue-marble), [claude-desktop-matrix-rain](https://github.com/MoebiuS451/claude-desktop-matrix-rain)
- Claude Code : [plugins](https://code.claude.com/docs/en/plugins), [marketplaces de plugins](https://code.claude.com/docs/en/plugin-marketplaces), [découvrir des plugins](https://code.claude.com/docs/en/discover-plugins)
