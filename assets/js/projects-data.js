/**
 * ==============================================================================
 * DONNÉES DU PORTFOLIO — NOAH BERTRAND
 * ==============================================================================
 * Toutes les données affichées dynamiquement sur le site.
 *
 * 👉 AJOUTER UN PROJET :
 * 1. Déposez les images dans assets/img/
 * 2. Copiez un objet de PROJECTS_DATA et adaptez les champs.
 *    Le projet apparaît automatiquement (panneau, détail, galerie).
 * ==============================================================================
 */

const PROFILE_DATA = {
  name: "Noah Bertrand",
  title: "Développeur logiciel & systèmes",
  status: "Ouvert aux stages & alternances",
  location: "Nantes, France",
  emailParts: ["luzrobertrand", "gmail.com"],
  github: "https://github.com/Ytixo",
  linkedin: "https://www.linkedin.com/in/noah-bertrand-42a3a7375/",
  cvPath: "assets/docs/BERTRAND_Noah_CV.pdf",
  bioShort: "Étudiant en 2ᵉ année de BUT Informatique à l'IUT de Nantes (PeiP — Geipi Polytech). Je construis des logiciels desktop, des outils d'IA générative et l'infrastructure qui les héberge."
};

const PROJECTS_DATA = [
  {
    id: "mocapia-idia-tech",
    title: "Mocapia",
    subtitle: "Idia Tech — Stage développeur logiciel",
    category: "logiciel",
    categoryLabel: "Logiciel desktop & IA",
    badge: "Stage en entreprise",
    year: "2026",
    featured: true,
    summary: "Suite desktop de post-production vidéo assistée par IA : rotoscopie, détourage SAM 2, LipSync, agent conversationnel et dashboard métier.",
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
      "assets/img/Mocapia1.png",
      "assets/img/Mocapia2.png",
      "assets/img/Mocapia3.png",
      "assets/img/Mocapia4.png",
      "assets/img/Mocapia5.png",
      "assets/img/idia_tech.webp"
    ]
  },
  {
    id: "homelab-system",
    title: "Homelab auto-hébergé",
    subtitle: "Raspberry Pi 5 — Caddy — FastAPI — WoWLAN",
    category: "systeme",
    categoryLabel: "Système & réseau",
    badge: "En production",
    year: "2025 — 2026",
    featured: true,
    summary: "Un Raspberry Pi 5 auto-hébergé : reverse proxy Caddy (HTTPS), authentification centralisée, conteneurs Docker et réveil à distance de mon PC.",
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
    id: "particles",
    title: "Go-Particles",
    subtitle: "IUT de Nantes — SAÉ algorithmique",
    category: "academique",
    categoryLabel: "Projet académique",
    badge: "Simulation temps réel",
    year: "2025",
    featured: true,
    summary: "Moteur de particules 2D en Go : des milliers de particules animées en temps réel, gravité, rebonds et interaction à la souris.",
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
    id: "f7",
    title: "Flip7",
    subtitle: "IUT de Nantes — Projet en équipe",
    category: "academique",
    categoryLabel: "Projet académique",
    badge: "Travail en équipe",
    year: "2026",
    featured: true,
    summary: "Le jeu de cartes Flip7 en Kotlin : règles complètes, interface graphique, IA adverse et tests unitaires.",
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
    id: "chess",
    title: "Échecs en réseau",
    subtitle: "Polytech Nantes — Projet en équipe",
    category: "reseau",
    categoryLabel: "Réseau & client-serveur",
    badge: "Client / serveur",
    year: "2026",
    featured: false,
    summary: "Échecs multijoueur en Python : un serveur arbitre, deux clients distants, une communication par sockets TCP.",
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
    category: "logiciel",
    categoryLabel: "Logiciel métier",
    badge: "Outil métier",
    year: "2025",
    featured: false,
    summary: "Logiciel Python pour une boulangerie : commandes, clients professionnels et factures PDF en un clic.",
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

const SKILLS_DATA = {
  languages: [
    { name: "Kotlin / Java", level: "Avancé", desc: "Compose Desktop (KMP), coroutines" },
    { name: "Python", level: "Avancé", desc: "FastAPI, sockets, automatisation" },
    { name: "SQL", level: "Avancé", desc: "PostgreSQL, MySQL, agrégations" },
    { name: "HTML / CSS", level: "Avancé", desc: "Grid, animations, responsive" },
    { name: "JavaScript / Node.js", level: "Intermédiaire", desc: "Express, API REST, WebSockets" },
    { name: "Go", level: "Intermédiaire", desc: "Concurrence, simulation" }
  ],
  tools: [
    { name: "IA générative", desc: "ComfyUI, Wan 2.2, SAM 2" },
    { name: "LLM & agents", desc: "OpenAI API, Function Calling" },
    { name: "GPU cloud", desc: "RunPod, RTX 4090 / A100" },
    { name: "Linux & Bash", desc: "Arch, Debian, administration" },
    { name: "Docker", desc: "Conteneurs, Portainer" },
    { name: "Git & GitHub", desc: "Branches, PR, revues de code" },
    { name: "JetBrains & VS Code", desc: "IntelliJ IDEA, PyCharm" },
    { name: "Figma", desc: "Maquettes et prototypes UI" }
  ],
  methodologies: [
    { title: "Architecture desktop", desc: "KMP, Compose, séparation des couches" },
    { title: "Data viz & dashboards", desc: "Graphiques Canvas sur-mesure, RBAC" },
    { title: "Agents IA", desc: "Function Calling, SQL en langage naturel" },
    { title: "Pipelines vidéo IA", desc: "Rotoscopie, SAM 2, FFmpeg" },
    { title: "Réseau & client-serveur", desc: "Sockets TCP/IP, API REST" },
    { title: "Agile & équipe", desc: "Sprints, revues de code, Git" }
  ]
};

const TIMELINE_DATA = [
  {
    period: "2025 — 2027",
    title: "BUT Informatique — 2ᵉ année",
    institution: "IUT de Nantes",
    subtitle: "Parcours PeiP D — concours Geipi Polytech",
    badge: "En cours",
    desc: "Génie logiciel, algorithmique, bases de données, systèmes Linux et projets en équipe (SAÉ).",
    skillsLearned: ["Algorithmique", "POO", "SQL", "Réseaux & Linux"]
  },
  {
    period: "2024 — 2025",
    title: "Bac STI2D — spécialité SIN",
    institution: "Lycée Val de Garonne, Marmande",
    subtitle: "Mention Très Bien",
    badge: "Mention TB",
    desc: "Électronique, objets connectés, réseaux et programmation de systèmes.",
    skillsLearned: ["Programmation embarquée", "Logique combinatoire", "Gestion de projet"]
  }
];

const EXPERIENCES_DATA = [
  {
    period: "2026",
    role: "Développeur logiciel & IA générative",
    company: "Idia Tech, Nantes",
    desc: "Modules de la suite Mocapia : interface Compose Desktop, agent OpenAI connecté à PostgreSQL, outils IA vidéo (SAM 2, Wan VACE, LipSync) et backend GPU cloud.",
    type: "Stage"
  },
  {
    period: "Depuis 2025",
    role: "Moniteur CDI",
    company: "IUT de Nantes",
    desc: "Accueil et orientation des étudiants, gestion des ressources sur le logiciel documentaire Folio.",
    type: "Emploi étudiant"
  },
  {
    period: "Depuis 2022",
    role: "Aide polyvalente & support informatique",
    company: "Le Fournil du Bousquet, Targon",
    desc: "Site vitrine et logiciel de facturation sur-mesure, en plus de la logistique et de la relation client.",
    type: "Mission"
  },
  {
    period: "2022",
    role: "Stage d'immersion",
    company: "SkillTech, Marmande",
    desc: "Une semaine en maintenance : diagnostic matériel, réinstallation de systèmes, assistance utilisateurs.",
    type: "Découverte"
  }
];
