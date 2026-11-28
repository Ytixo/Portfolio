/**
 * ==============================================================================
 * PAGE HOMELAB / SYSTÈME — NOAH BERTRAND
 * Inspecteur réseau interactif, navigation mobile, horloge, Lenis & curseur.
 * ==============================================================================
 */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const NETWORK_NODES_DATA = {
    wan: {
      title: "Poste nomade (WAN)",
      badge: "Extérieur / Internet",
      role: "Accès à distance depuis l'IUT de Nantes ou en 4G",
      ip: "IP publique dynamique (FAI / 4G / Wi-Fi IUT)",
      ports: "Sortant vers 443 (HTTPS), 80 (HTTP), 22 (SSH)",
      protocols: "TCP/IP, HTTP/3 (QUIC), TLS 1.3, OpenSSH, WebSockets",
      desc: "Depuis l'extérieur, j'accède au dashboard astroytixo.info pour déclencher le WoWLAN, ou à pc.noahbertrand.fr pour prendre la main sur le PC via noVNC.",
      codeTitle: "Flux distants",
      code: `<span class="c-comment"># Dashboard principal (FastAPI + Caddy HTTP/3)</span>
<span class="c-keyword">curl</span> -I https://astroytixo.info

<span class="c-comment"># Connexion SSH directe vers le Raspberry Pi</span>
<span class="c-keyword">ssh</span> noah@astroytixo.info

<span class="c-comment"># Flux noVNC WebSockets vers le PC</span>
<span class="c-param">GET</span> https://pc.noahbertrand.fr/vnc.html <span class="c-val">(BasicAuth)</span>`
    },
    router: {
      title: "Box SFR (passerelle)",
      badge: "WAN / LAN",
      role: "Routage WAN/LAN, baux DHCP et redirections NAT/PAT",
      ip: "LAN : 192.168.0.1 (sous-réseau 192.168.0.0/24)",
      ports: "NAT : 80 → :80 | 443 → :443 | 22 → :22 vers 192.168.0.50",
      protocols: "NAT/PAT, DHCP, pare-feu SPI, Wi-Fi 6",
      desc: "Frontière entre Internet et le réseau local. Les ports web (80, 443) et SSH (22) sont redirigés vers l'adresse fixe du Raspberry Pi 5.",
      codeTitle: "Redirections NAT / PAT",
      code: `<span class="c-comment"># Redirections vers le Raspberry Pi 5</span>
Port 80   (TCP)     -> 192.168.0.50:80   <span class="c-param">(Caddy ACME)</span>
Port 443  (TCP/UDP) -> 192.168.0.50:443  <span class="c-param">(HTTPS / HTTP3)</span>
Port 22   (TCP)     -> 192.168.0.50:22   <span class="c-param">(SSH)</span>

<span class="c-comment"># Plan d'adressage LAN</span>
Box SFR         : <span class="c-val">192.168.0.1</span>
Raspberry Pi 5  : <span class="c-val">192.168.0.50</span> (IP fixe)
PC Arch Linux   : <span class="c-val">192.168.0.11</span> (DHCP Wi-Fi)`
    },
    pi: {
      title: "Raspberry Pi 5 — 8 Go",
      badge: "Serveur & reverse proxy",
      role: "Caddy Server, dashboard FastAPI (Forward Auth), Docker/Portainer et relais WoWLAN",
      ip: "192.168.0.50 (IP fixe)",
      ports: "Public : 80, 443, 22 | Local : 8000 (FastAPI), 9000 (Portainer), 7681 (ttyd)",
      protocols: "Caddy HTTP/3, Docker, Portainer CE, FastAPI",
      desc: "En ligne 24/7 sous Debian Bookworm. Caddy assure le reverse proxy et le TLS automatique ; son snippet auth_gate interroge FastAPI pour protéger ssh, portainer et codejelly.",
      codeTitle: "Extrait du Caddyfile (snippet auth_gate)",
      code: `<span class="c-comment"># Authentification centralisée via FastAPI</span>
<span class="c-keyword">(auth_gate)</span> {
    <span class="c-param">forward_auth</span> 127.0.0.1:8000 {
        <span class="c-param">uri</span> /api/auth/verify
        <span class="c-param">copy_headers</span> Set-Cookie
    }
    <span class="c-keyword">handle_errors</span> {
        <span class="c-param">@unauthorized</span> expression \`{err.status_code} == 401\`
        <span class="c-param">redir</span> @unauthorized https://astroytixo.info 302
    }
}

<span class="c-keyword">astroytixo.info</span> {
    <span class="c-param">reverse_proxy</span> 127.0.0.1:8000 { <span class="c-param">flush_interval</span> -1 }
}`
    },
    pc: {
      title: "PC de travail (Arch Linux)",
      badge: "Station cible",
      role: "Poste en veille suspend, réveillé par WoWLAN et piloté par noVNC",
      ip: "192.168.0.11 (Wi-Fi local)",
      ports: "Magic packet WoWLAN (Wi-Fi) | 6080 (noVNC / websockify)",
      protocols: "WoWLAN, noVNC, ACPI Suspend",
      desc: "Station sous Arch Linux maintenue en veille RAM pour limiter la consommation. Le magic packet envoyé par le Pi le réveille en quelques secondes ; le bureau devient accessible sur pc.noahbertrand.fr.",
      codeTitle: "Route noVNC dans le Caddyfile",
      code: `<span class="c-comment"># Bureau distant web vers le PC Linux</span>
<span class="c-keyword">pc.noahbertrand.fr</span> {
    <span class="c-param">basicauth</span> {
        noah $2a$14$c9hmFi94z... <span class="c-comment"># Hash Bcrypt</span>
    }
    <span class="c-param">redir</span> / /vnc.html?autoconnect=true&amp;resize=scale&amp;quality=6 302
    <span class="c-param">reverse_proxy</span> 192.168.0.11:6080
}`
    }
  };

  function renderNode(id) {
    const data = NETWORK_NODES_DATA[id];
    if (!data) return;
    $('#insp-title').textContent = data.title;
    $('#insp-badge').textContent = data.badge;
    $('#insp-role').textContent = data.role;
    $('#insp-ip').textContent = data.ip;
    $('#insp-ports').textContent = data.ports;
    $('#insp-proto').textContent = data.protocols;
    $('#insp-desc').textContent = data.desc;
    $('#insp-code-title').textContent = data.codeTitle;
    $('#insp-code').innerHTML = data.code;
  }

  function initInspector() {
    const nodes = $$('.net-node');
    if (!nodes.length) return;
    nodes.forEach((btn) => {
      btn.addEventListener('click', () => {
        nodes.forEach((n) => {
          const active = n === btn;
          n.classList.toggle('is-active', active);
          n.setAttribute('aria-selected', String(active));
        });
        renderNode(btn.dataset.node);
      });
    });
    renderNode('pi');
  }

  function initChrome() {
    let lenis = null;
    if (!reduceMotion && typeof window.Lenis !== 'undefined') {
      lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }

    const menu = $('#mobile-menu');
    const toggle = $('#menu-toggle');
    const setMenu = (open) => {
      if (!menu || !toggle) return;
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Fermer' : 'Menu';
      document.documentElement.classList.toggle('is-locked', open);
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    };

    toggle?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menu?.querySelectorAll('a:not([href^="#"])').forEach((a) => {
      a.addEventListener('click', () => setMenu(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu?.classList.contains('is-open')) setMenu(false);
    });

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const target = document.getElementById(a.getAttribute('href').slice(1));
        if (!target) return;
        e.preventDefault();
        setMenu(false);
        if (lenis) lenis.scrollTo(target, { duration: 1.2 });
        else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initInspector();
    initChrome();
  });
})();
