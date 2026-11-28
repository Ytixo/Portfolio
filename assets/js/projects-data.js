/**
 * ==============================================================================
 * DONNÉES DES FICHES PROJETS & PROFIL — NOAH BERTRAND
 * ==============================================================================
 * Source unique pour :
 * - le détail des fiches projets ouvertes dans le panneau latéral (PROJECTS_DATA)
 * - le chemin du CV et l'adresse email assemblée en JS (PROFILE_DATA)
 *
 * Les résumés affichés directement sur la page (stats, cartes projets,
 * compétences, expériences, formation) vivent uniquement dans index.html.
 * Le lien entre une carte HTML et sa fiche est l'attribut data-project="<id>".
 * ==============================================================================
 */

const PROFILE_DATA = {
  emailParts: ["luzrobertrand", "gmail.com"],
  cvPath: "assets/docs/BERTRAND_Noah_CV.pdf"
};

const PROJECTS_DATA = [
  {
    id: "mocapia",
    title: "Mocapia",
    subtitle: "Idia Tech — Stage développeur logiciel",
    categoryLabel: "Logiciel desktop & IA",
    badge: "Stage en entreprise",
    year: "2026",
    description: "Pendant mon stage chez Idia Tech, j'ai développé des modules complets de Mocapia, un logiciel desktop destiné aux équipes de post-production cinéma — de l'interface Compose jusqu'aux modèles génératifs sur GPU cloud, en passant par le backend Node.js / PostgreSQL.",
    features: [
      "Application desktop Kotlin Multiplatform (Compose Desktop, Material 3)",
      "Pinceau temporel de rotoscopie et détourage vidéo par SAM 2, avec propagation multi-frames",
      "Intégration de modèles génératifs vidéo (Wan 2.2 VACE, Wan 2.7) et LipSync (sync.so, Kling AI)",
      "Agent conversationnel OpenAI (Function Calling) qui interroge PostgreSQL en langage naturel",
      "Dashboard de statistiques métier : graphiques Canvas sur-mesure, agrégations SQL, contrôle d'accès RBAC",
      "Backend Node.js : passerelle ComfyUI et facturation automatique des crédits de génération"
    ],
    technicalChallenges: [
      "Extraction FFmpeg à seek rapide et cache mémoire : 80+ frames manipulées sans gel de l'interface",
      "Graphiques Canvas Compose dessinés à la main (courbes, barres, axes), sans librairie externe",
      "Traduction fiable du langage naturel en requêtes SQL sécurisées via Function Calling",
      "Modèles de 50+ Go en VRAM : migration RunPod Serverless → Pods dédiés (RTX 4090 / A100) pour supprimer les files d'attente"
    ],
    tags: ["Kotlin Multiplatform", "Compose Desktop", "Node.js", "PostgreSQL", "OpenAI API", "ComfyUI", "SAM 2", "FFmpeg", "RunPod"],
    github: null,
    confidentialNote: "Projet propriétaire Idia Tech — code sous accord de confidentialité.",
    demo: null,
    images: [
      "assets/img/Mocapia1.webp",
      "assets/img/Mocapia2.webp",
      "assets/img/Mocapia3.webp",
      "assets/img/Mocapia4.webp",
      "assets/img/Mocapia5.webp",
      "assets/img/idia_tech.webp"
    ]
  },
  {
    id: "homelab",
    title: "Homelab auto-hébergé",
    subtitle: "Raspberry Pi 5 — Caddy — FastAPI — WoWLAN",
    categoryLabel: "Système & réseau",
    badge: "En production",
    year: "2025 — 2026",
    description: "Infrastructure personnelle sur Raspberry Pi 5 (8 Go, Debian Bookworm). Caddy gère le HTTPS automatique et le reverse proxy vers les services applicatifs, une brique FastAPI centralise l'authentification, et un magic packet WoWLAN réveille mon PC portable Arch Linux pour un pilotage à distance via noVNC.",
    features: [
      "Reverse proxy Caddy : HTTP/3 et certificats TLS automatiques",
      "Forward Auth : authentification centralisée devant les routes applicatives protégées",
      "Réveil WoWLAN du PC Linux, puis contrôle à distance dans le navigateur via noVNC",
      "Conteneurs Docker supervisés avec Portainer et terminal web (ttyd)",
      "Architecture réseau domestique : DNS, reverse proxy HTTPS et routage LAN"
    ],
    technicalChallenges: [
      "Brique Forward Auth maison devant les services routés par Caddy",
      "WoWLAN en Wi-Fi sous Arch Linux, avec gestion de l'état de veille",
      "Accès bureau distant noVNC via WebSockets derrière Caddy"
    ],
    tags: ["Raspberry Pi 5", "Caddy", "FastAPI", "Docker", "Portainer", "WoWLAN", "noVNC", "Linux"],
    github: null,
    demo: "systeme.html",
    dedicatedPage: "systeme.html",
    images: [
      "assets/img/homelab.webp",
      "assets/img/infra_schema.svg"
    ]
  },
  {
    id: "go-particles",
    title: "Go-Particles",
    subtitle: "IUT de Nantes — SAÉ algorithmique",
    categoryLabel: "Projet académique",
    badge: "Simulation temps réel",
    year: "2025",
    description: "SAÉ réalisée en Go : un moteur de simulation physique 2D qui génère et anime des milliers de particules en temps réel — gravité, frictions, rebonds et turbulences.",
    features: [
      "Spawn de particules à la souris et paramètres modifiables à la volée",
      "Physique vectorielle : vélocité, gravité, friction, collisions avec les parois",
      "Code modulaire organisé en packages Go"
    ],
    technicalChallenges: [
      "Boucle de mise à jour optimisée pour un framerate stable",
      "Gestion mémoire maîtrisée sur des milliers d'entités"
    ],
    tags: ["Go", "Simulation 2D", "Algorithmique", "Physique"],
    github: "https://github.com/Ytixo/Go-Particles",
    demo: null,
    images: [
      "assets/img/particule_1.png",
      "assets/img/particule_2.png",
      "assets/img/particule_3.png"
    ]
  },
  {
    id: "flip7",
    title: "Flip7",
    subtitle: "IUT de Nantes — Projet en équipe",
    categoryLabel: "Projet académique",
    badge: "Travail en équipe",
    year: "2026",
    description: "Réalisé en équipe en BUT Informatique : un moteur fidèle aux règles, une IA qui décide selon l'état de la partie, une interface graphique et une suite de tests qui verrouille la logique métier.",
    features: [
      "Moteur de jeu respectant toutes les mécaniques de Flip7",
      "IA adverse basée sur l'état de la partie",
      "Interface graphique claire pour les joueurs",
      "Logique métier couverte par des tests unitaires"
    ],
    technicalChallenges: [
      "Architecture POO séparant modèle et interface",
      "Workflow Git en équipe : branches, revues de code, résolution de conflits"
    ],
    tags: ["Kotlin", "POO", "Tests unitaires", "Git"],
    github: "https://github.com/Ytixo/f7",
    demo: null,
    images: [
      "assets/img/f7_1.png",
      "assets/img/f7_2.png",
      "assets/img/f7_3.png",
      "assets/img/f7_4.png"
    ]
  },
  {
    id: "echecs-reseau",
    title: "Échecs en réseau",
    subtitle: "Polytech Nantes — Projet en équipe",
    categoryLabel: "Réseau & client-serveur",
    badge: "Client / serveur",
    year: "2026",
    description: "Deux joueurs s'affrontent à distance, en local ou sur Internet. Le serveur centralise l'état de la partie et valide chaque coup ; les clients Pygame affichent l'échiquier et communiquent via sockets TCP/IP.",
    features: [
      "Serveur central : état de la partie, tours de jeu, déconnexions",
      "Validation des coups selon les règles officielles",
      "Client graphique Pygame",
      "Protocole de messages léger pour limiter la latence"
    ],
    technicalChallenges: [
      "Threads concurrents : écoute réseau et interface en parallèle",
      "Détection de l'échec, du mat et des promotions",
      "Résilience aux coupures réseau"
    ],
    tags: ["Python", "Sockets TCP/IP", "Client / serveur", "Pygame"],
    github: "https://github.com/Ytixo/network-chess",
    demo: null,
    images: [
      "assets/img/chess_1.png",
      "assets/img/chess_2.png"
    ]
  },
  {
    id: "facturation",
    title: "Facturation sur-mesure",
    subtitle: "Projet client — Boulangerie artisanale",
    categoryLabel: "Logiciel métier",
    badge: "Outil métier",
    year: "2025",
    description: "Outil conçu pour les besoins réels d'une boulangerie : saisie des commandes, suivi des encours clients et génération instantanée de factures PDF. Projet archivé depuis la généralisation de la facturation électronique obligatoire via plateformes agréées (PDP).",
    features: [
      "Fichier clients professionnels et historique de facturation",
      "Saisie rapide des commandes, totaux et TVA automatiques",
      "Factures PDF conformes générées instantanément"
    ],
    technicalChallenges: [
      "Interface pensée pour des utilisateurs non techniques",
      "Mise en page PDF dynamique et alignement des montants"
    ],
    tags: ["Python", "Interface graphique", "Génération PDF"],
    github: "https://github.com/Ytixo/facturation-boulangerie",
    demo: null,
    images: [
      "assets/img/facturation_1.png"
    ]
  }
];
