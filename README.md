# Portfolio — Noah Bertrand

Portfolio statique hébergé sur GitHub Pages (sans étape de build, sans dépendance externe) dans un univers éditorial lumineux **« Ciel & Nuage Rose »**, typographies *Instrument Serif*, *Inter* et *JetBrains Mono* auto-hébergées, scènes WebGL Three.js et animations pilotées par le défilement.

---

## Architecture

```
Portfolio/
├── index.html                   # Page principale (SEO, OpenGraph, JSON-LD, import map Three.js)
├── systeme.html                 # Page dédiée au homelab (inspecteur réseau interactif)
├── mentions-legales.html        # Mentions légales et confidentialité
├── 404.html                     # Page d'erreur GitHub Pages
├── robots.txt                   # Directives d'indexation
├── sitemap.xml                  # Plan du site
├── CNAME                        # www.noahbertrand.fr
├── .nojekyll                    # Désactivation du traitement Jekyll sur GitHub Pages
├── .editorconfig                # Conventions d'encodage, fins de ligne LF et indentation
├── .gitattributes               # Normalisation LF et règles binaires Git
├── README.md
└── assets/
    ├── css/
    │   ├── site.css             # Design system « Ciel & Nuage Rose » (accueil + base commune)
    │   └── systeme.css          # Styles spécifiques à systeme.html
    ├── js/
    │   ├── webgl-support.js     # Détection WebGL, resize régulé et nextFrame partagés
    │   ├── projects-data.js     # Données : PROFILE_DATA, PROJECTS_DATA, IMAGE_DIMENSIONS
    │   ├── site-common.js       # Logique partagée (email, CV, hauteur d'en-tête, menu mobile)
    │   ├── app.js               # Accueil : intro, Lenis, filtres, panneau projet, visionneuse
    │   ├── preloader-3d.js      # Intro WebGL : tunnel de cumulus procéduraux (passable)
    │   ├── hero-3d.js           # Scène WebGL du hero : ciel en fragment shader fBm et entrée paradis
    │   ├── lotus-3d.js          # Scène WebGL d'#apropos : lotus nacré + traînée lumineuse
    │   └── systeme.js           # Inspecteur réseau interactif de systeme.html
    ├── fonts/                   # Polices WOFF2 auto-hébergées (Instrument Serif, Inter, JetBrains Mono)
    ├── vendor/                  # Bibliothèques auto-hébergées (Three.js, GSAP + ScrollTrigger, Lenis)
    ├── img/                     # Captures WebP/PNG, schéma réseau SVG, images OpenGraph et sources (src/)
    └── docs/
        └── BERTRAND_Noah_CV.pdf # CV téléchargeable
```

---

## Ajouter ou modifier un projet

Ce site applique la règle **une seule source par information** :

- **`index.html`** contient le contenu visible directement sur la page : statistiques, cartes projets (titre, sous-titre, résumé, tags courts, image principale), compétences, expériences et formation.
- **`assets/js/projects-data.js`** contient le détail des fiches ouvertes dans le panneau latéral (`PROJECTS_DATA` : description longue, fonctionnalités, défis techniques, galerie complète, liens), les informations techniques du profil (`PROFILE_DATA` : `emailParts`, `cvPath`) ainsi que les dimensions intrinsèques des visuels (`IMAGE_DIMENSIONS`).

Le lien entre une carte HTML et sa fiche est l'attribut `data-project="<id>"` (en minuscules, sans accents), associé à `id="projet-<id>"` et aux liens `href="#projet-<id>"`. Au chargement, `app.js` compare les identifiants et émet un `console.warn` si une carte n'a pas de fiche ou si une fiche n'a pas de carte.

Pour ajouter un projet :

1. Déposez les captures dans `assets/img/` (privilégier le format WebP pour les grandes captures) et renseignez leurs dimensions dans `IMAGE_DIMENSIONS` dans `assets/js/projects-data.js`.
2. Ajoutez la carte correspondante (`<article class="project-card" id="projet-mon-projet" data-project="mon-projet" data-category="..." ...>`) dans `index.html`. Valeurs possibles de `data-category` : `logiciel`, `systeme`, `academique`, `reseau`. L'image de couverture de la carte (`<img>`) doit correspondre à `images[0]` de la fiche.
3. Ajoutez sa fiche détaillée (`id: "mon-projet"`) dans `PROJECTS_DATA` dans `assets/js/projects-data.js`.
4. **Sitemap** : mettez à jour `lastmod` dans `sitemap.xml` lorsque le contenu d'une page change.

---

## Choix techniques

- **Sans build et autonome** : HTML/CSS/JS natifs ; polices (`assets/fonts/`) et bibliothèques (`Three.js`, `GSAP + ScrollTrigger`, `Lenis` dans `assets/vendor/`) entièrement auto-hébergées, sans requête vers des services tiers.
- **Scènes 3D Three.js** :
  - `preloader-3d.js` : traversée de cumulus jouée à la première visite de session (mémorisée via `sessionStorage` avec la clé `portfolio_intro_seen`), passable à tout moment via le bouton dédié ou la touche `Échap`.
  - `hero-3d.js` et `lotus-3d.js` : chargés en différé, suspendus automatiquement hors écran, avec repli CSS si WebGL est absent (`webgl-support.js`) et prise en compte de `prefers-reduced-motion`.
- **État global et code partagé** :
  - `window.NB` regroupe les variables de synchronisation inter-scripts (initialisé dans le `<head>` de `index.html`).
  - `site-common.js` mutualise sur les trois pages (`index.html`, `systeme.html`, `mentions-legales.html`) l'hydratation des liens email et CV, la synchronisation de la hauteur d'en-tête (`--header-h`) et le menu mobile accessible (`inert`, piège du focus, fermeture par `Échap` et restauration du focus).
- **Navigation et projets** : défilement fluide Lenis sur desktop (désactivé sur les appareils tactiles purs via `matchMedia('(hover: none) and (pointer: coarse)')`), grille de projets filtrable par catégorie, panneau latéral avec galerie et visionneuse clavier/tactile.

---

## Aperçu local

```bash
python3 -m http.server 8000
```

Ouvrir `http://localhost:8000`.
