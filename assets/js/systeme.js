/**
 * ==============================================================================
 * PAGE HOMELAB / SYSTÈME — NOAH BERTRAND
 * Inspecteur réseau interactif, navigation mobile & défilement fluide (Lenis).
 * ==============================================================================
 */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  const NETWORK_NODES_DATA = {
    wan: {
      title: "Poste nomade (WAN)",
      badge: "Extérieur / Internet",
      role: "Accès à distance depuis l'IUT de Nantes ou en mobilité",
      ip: "IP publique dynamique (FAI / 4G / Wi-Fi)",
      ports: "Internet → reverse proxy Caddy (HTTPS) → services applicatifs",
      protocols: "HTTPS (HTTP/3, TLS 1.3), WebSockets",
      desc: "Depuis l'extérieur, les requêtes web passent en HTTPS par le reverse proxy Caddy, qui relaie vers le portail d'authentification, le déclencheur WoWLAN et le bureau distant.",
      codeTitle: "Exemple simplifié — requête HTTPS",
      code: `<span class="c-comment"># Exemple simplifié : accès web en HTTPS (HTTP/3 / TLS 1.3)</span>
<span class="c-keyword">curl</span> -I https://example.com`
    },
    router: {
      title: "Box FAI (passerelle)",
      badge: "WAN / LAN",
      role: "Routage WAN/LAN et distribution d'adresses sur le réseau local",
      ip: "Box FAI (passerelle LAN privée)",
      ports: "Internet → reverse proxy Caddy (HTTPS) → services applicatifs",
      protocols: "NAT/PAT, DHCP, Wi-Fi 6",
      desc: "Passerelle entre Internet et le réseau local. Elle achemine les flux entrants vers le serveur hébergeant Caddy et assure la connectivité locale avec les autres équipements.",
      codeTitle: "Exemple simplifié — topologie logique",
      code: `<span class="c-comment"># Exemple simplifié : cheminement réseau</span>
Internet (HTTPS) -> Box FAI -> Serveur — IP fixe LAN (Caddy)
                                  └── Services applicatifs
                                  └── Réveil LAN (WoWLAN) -> PC Arch Linux

<span class="c-comment"># Équipements du réseau local</span>
Passerelle      : <span class="c-val">Box FAI</span>
Serveur         : <span class="c-val">Serveur — IP fixe LAN</span>
Station cible   : <span class="c-val">PC Arch Linux (LAN)</span>`
    },
    pi: {
      title: "Raspberry Pi 5 — 8 Go",
      badge: "Serveur & reverse proxy",
      role: "Reverse proxy Caddy (HTTPS automatique), authentification centralisée, conteneurs Docker et relais WoWLAN",
      ip: "Serveur — IP fixe LAN",
      ports: "Internet → reverse proxy Caddy (HTTPS) → services applicatifs",
      protocols: "Caddy HTTP/3, TLS automatique, Docker, FastAPI",
      desc: "Serveur auto-hébergé sous Debian Bookworm. Caddy assure le reverse proxy et le renouvellement automatique des certificats TLS ; une brique FastAPI vérifie la session avant d'ouvrir les routes protégées.",
      codeTitle: "Exemple simplifié — Caddyfile (Forward Auth)",
      code: `<span class="c-comment"># Exemple simplifié — authentification centralisée</span>
<span class="c-keyword">(auth_gate)</span> {
    <span class="c-param">forward_auth</span> service-auth:PORT {
        <span class="c-param">uri</span> /api/auth/verify
        <span class="c-param">copy_headers</span> Remote-User
    }
    <span class="c-keyword">handle_errors</span> {
        <span class="c-param">@unauthorized</span> expression \`{err.status_code} == 401\`
        <span class="c-param">redir</span> @unauthorized https://example.com/login 302
    }
}

<span class="c-keyword">app.example.com</span> {
    <span class="c-param">import</span> auth_gate
    <span class="c-param">reverse_proxy</span> service-interne:PORT
}`
    },
    pc: {
      title: "PC portable (Arch Linux)",
      badge: "Station cible",
      role: "Poste en veille suspend, réveillé par WoWLAN et piloté à distance via le navigateur",
      ip: "PC Arch Linux (LAN)",
      ports: "Magic packet WoWLAN (LAN) | flux web via reverse proxy",
      protocols: "WoWLAN, bureau distant web (noVNC), ACPI Suspend",
      desc: "PC portable sous Arch Linux maintenu en veille RAM pour limiter la consommation. Le magic packet envoyé par le serveur le réveille en quelques secondes ; le bureau devient accessible dans le navigateur derrière Caddy.",
      codeTitle: "Exemple simplifié — Caddyfile (bureau distant)",
      code: `<span class="c-comment"># Exemple simplifié — routage vers le bureau distant</span>
<span class="c-keyword">desktop.example.com</span> {
    <span class="c-param">import</span> auth_gate
    <span class="c-param">reverse_proxy</span> service-interne:PORT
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
    const statusEl = $('#net-status');
    if (!nodes.length) return;
    nodes.forEach((btn) => {
      btn.addEventListener('click', () => {
        nodes.forEach((n) => {
          const active = n === btn;
          n.classList.toggle('is-active', active);
          n.setAttribute('aria-pressed', String(active));
        });
        const id = btn.dataset.node;
        renderNode(id);
        const data = NETWORK_NODES_DATA[id];
        if (statusEl && data) {
          statusEl.textContent = `Équipement sélectionné : ${data.title}`;
        }
      });
    });
    renderNode('pi');
  }

  function initChrome() {
    const getHeaderHeight = () => Math.round($('#site-header')?.getBoundingClientRect().height || 76);
    const syncHeaderHeightVar = () => {
      document.documentElement.style.setProperty('--header-h', `${getHeaderHeight()}px`);
    };
    syncHeaderHeightVar();
    if (typeof window.onViewportResize === 'function') {
      window.onViewportResize(syncHeaderHeightVar);
    } else {
      window.addEventListener('resize', syncHeaderHeightVar, { passive: true });
    }

    let lenis = null;
    if (!reduceMotion && !isTouchOnly && typeof window.Lenis !== 'undefined') {
      lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }

    const menu = $('#mobile-menu');
    const toggle = $('#menu-toggle');
    const mainEl = $('#main');
    const footerEl = $('#site-footer');
    if (menu) menu.inert = true;

    const setMenu = (open, { restoreFocus = false } = {}) => {
      if (!menu || !toggle) return;
      if (menu.classList.contains('is-open') === open) return;
      menu.classList.toggle('is-open', open);
      menu.inert = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Fermer' : 'Menu';
      document.documentElement.classList.toggle('is-locked', open);
      if (mainEl) mainEl.inert = open;
      if (footerEl) footerEl.inert = open;
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
      if (open) {
        menu.querySelector('a')?.focus({ preventScroll: true });
      } else if (restoreFocus) {
        toggle.focus({ preventScroll: true });
      }
    };

    toggle?.addEventListener('click', () => {
      const willOpen = !menu.classList.contains('is-open');
      setMenu(willOpen, { restoreFocus: !willOpen });
    });
    menu?.querySelectorAll('a:not([href^="#"])').forEach((a) => {
      a.addEventListener('click', () => setMenu(false));
    });
    document.addEventListener('keydown', (e) => {
      if (!menu?.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenu(false, { restoreFocus: true });
      } else if (e.key === 'Tab') {
        const focusables = [toggle, ...$$('a[href]', menu)].filter((el) => el && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const target = document.getElementById(a.getAttribute('href').slice(1));
        if (!target) return;
        e.preventDefault();
        setMenu(false);
        const anchor = target.id === 'accueil-infra'
          ? target
          : (target.querySelector('.section-head, .container') || target);
        const offsetPx = target.id === 'accueil-infra' ? 0 : getHeaderHeight() + 16;
        if (lenis) {
          lenis.scrollTo(anchor, { offset: -offsetPx, duration: 1.2 });
        } else {
          const top = Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - offsetPx);
          window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initInspector();
    initChrome();
    document.documentElement.classList.add('app-ready');
  });
})();
