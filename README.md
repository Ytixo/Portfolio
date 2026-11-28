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

## Ajouter un projet

Aucune modification HTML/CSS nécessaire :

1. Déposez les captures dans `assets/img/`.
2. Ajoutez un objet dans `PROJECTS_DATA` dans `assets/js/projects-data.js` :

```javascript
{
  id: "mon-projet",
  title: "Titre du projet",
  subtitle: "Contexte (ex. IUT de Nantes — SAÉ)",
  category: "academique", // "logiciel" | "systeme" | "academique" | "reseau"
  categoryLabel: "Projet académique",
  badge: "Nouveau",
  year: "2026",
  featured: true,
  summary: "Résumé court affiché dans la galerie horizontale.",
  description: "Présentation détaillée affichée dans le panneau latéral.",
  features: ["Fonctionnalité 1", "Fonctionnalité 2"],
  technicalChallenges: ["Défi technique 1", "Défi technique 2"],
  tags: ["Langage", "Outil"],
  github: "https://github.com/Ytixo/mon-depot", // ou null
  demo: null,                                   // ou URL / page dédiée
  images: ["assets/img/capture_1.png"]
}
```

Le projet, son index, le compteur de statistiques, le panneau de détail et la visionneuse plein écran sont générés automatiquement.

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
