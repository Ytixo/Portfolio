# Portfolio — Noah Bertrand

Portfolio statique (GitHub Pages, sans étape de build) pensé dans un style éditorial clair : fond crème, typographie *Instrument Serif* & *JetBrains Mono*, scène WebGL en hero et animations pilotées par le scroll.

---

## Architecture

```
Portfolio/
├── index.html                   # Page principale (SEO, OpenGraph, JSON-LD)
├── systeme.html                 # Page dédiée au homelab (inspecteur réseau interactif)
├── CNAME                        # www.noahbertrand.fr
├── README.md
└── assets/
    ├── css/
    │   ├── site.css             # Design system éditorial (index + base commune)
    │   └── systeme.css          # Styles spécifiques à systeme.html
    ├── js/
    │   ├── projects-data.js     # Données : profil, projets, compétences, parcours
    │   ├── app.js               # Rendu, scroll horizontal, panneau projet, visionneuse, animations
    │   ├── hero-3d.js           # Scène Three.js (sculpture simplex + poussière d'encre)
    │   └── systeme.js           # Inspecteur réseau et navigation de systeme.html
    ├── img/                     # Captures des projets et schéma réseau
    └── docs/
        └── BERTRAND_Noah_CV.pdf # CV téléchargeable
```

---

## Ajouter ou modifier un projet

Ce site applique la règle **une seule source par information** :

- **`index.html`** contient uniquement le contenu visible directement sur la page : statistiques, cartes projets (titre, sous-titre, résumé, tags courts, image principale), compétences, expériences et formation.
- **`assets/js/projects-data.js`** contient uniquement le détail des fiches ouvertes dans le panneau latéral (`PROJECTS_DATA` : description longue, fonctionnalités, défis techniques, galerie complète, liens) et les informations techniques du profil (`PROFILE_DATA` : `emailParts`, `cvPath`).

Le lien entre une carte HTML et sa fiche est l'attribut `data-project="<id>"` (en minuscules, sans accents), associé à `id="projet-<id>"` et aux liens `href="#projet-<id>"`. Au chargement, `app.js` compare les identifiants et émet un `console.warn` si une carte n'a pas de fiche ou si une fiche n'a pas de carte.

Pour ajouter un projet :

1. Déposez les captures dans `assets/img/`.
2. Ajoutez la carte correspondante (`<article class="project-card" id="projet-mon-projet" data-project="mon-projet" data-category="..." ...>`) dans `index.html`. Valeurs possibles de `data-category` : `logiciel`, `systeme`, `academique`, `reseau`. L'image de couverture de la carte (`<img>`) doit correspondre à `images[0]` de la fiche.
3. Ajoutez sa fiche détaillée (`id: "mon-projet"`) dans `PROJECTS_DATA` dans `assets/js/projects-data.js`.
4. **Sitemap** : mettre à jour `lastmod` dans `sitemap.xml` quand le contenu d'une page change.

---

## Choix techniques

- **Sans build** : HTML/CSS/JS natifs, dépendances chargées via CDN (`Three.js`, `GSAP + ScrollTrigger`, `Lenis`) avec dégradation gracieuse si hors ligne ou si `prefers-reduced-motion` est actif.
- **Scène 3D** : shader simplex sur sphère + particules, suspendue automatiquement hors écran, repli CSS si WebGL est indisponible.
- **Navigation projets** : défilement horizontal épinglé sur desktop, empilement vertical sur mobile, panneau latéral avec galerie et visionneuse clavier/tactile.

---

## Aperçu local

```bash
python3 -m http.server 8000
```

Ouvrir `http://localhost:8000`.
