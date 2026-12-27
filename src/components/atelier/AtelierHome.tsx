import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import DesignConstellation from "./DesignConstellation";
import ConstellationField from "./ConstellationField";
import {
  ArrowDown,
  ArrowUpRight,
  Moon,
  Sun,
  Pause,
  Play,
  Menu,
  KeyRound,
  Sparkles,
  X,
} from "lucide-react";
import { getBrandCopy, getBrandContactCopy, type BrandVariant } from "@/src/lib/schema";
import type { HeroStatus } from "./IcyStaircase";
import type { HeroPhase } from "./heroScene";
import ApplicationForm from "./ApplicationForm";
import { StepButton, StepLink } from "./Step";
import VisitCodeDialog from "./VisitCodeDialog";
import StatusLinks from "./StatusLinks";

// Keep the interior galleries out of the homepage's initial bundle.
const StudioWork = dynamic(() => import("./StudioWork"));
const ReelGallery = dynamic(() => import("./ReelGallery"));
const RevisionStack = dynamic(() => import("./RevisionStack"));
const ServiceStack = dynamic(() => import("./ServiceStack"));
const AboutSection = dynamic(() => import("./AboutSection"));
const NextSlot = dynamic(() => import("./NextSlot"));

const Staircase = dynamic(() => import("./IcyStaircase"), {
  ssr: false,
  loading: () => <div className="atelier-scene-loading" aria-hidden="true" />,
});

function useMotionPreference(preview: boolean) {
  const [preference, setPreference] = useState({ reduced: true, known: preview });
  useEffect(() => {
    if (preview) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPreference({ reduced: query.matches, known: true });
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [preview]);
  return preference;
}

function useHeroInteraction(preview: boolean) {
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    if (preview) return;
    const query = window.matchMedia("(min-width: 701px) and (hover: hover) and (pointer: fine)");
    const update = () => setInteractive(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [preview]);
  return interactive;
}

export type AtelierView = "home" | "work" | "services" | "process" | "reels" | "about";

export const ATELIER_PAGE_DETAILS: Record<Exclude<AtelierView, "home">, { title: string; summary: string }> = {
  work: {
    title: "Selected work",
    summary: "Preview Street to Seat, SLO CAL Fulfillment and Swim lessons on desktop and phone, and try Waylight on a sample page.",
  },
  services: {
    title: "Services",
    summary: "Explore website design, film editing, apps, visual identity, search, hosting and production services.",
  },
  process: {
    title: "Our design process",
    summary: "Compare four versions of the studio website and follow a project from the first conversation through launch.",
  },
  reels: {
    title: "Reels",
    summary: "Watch short films and explore the editing process, from the initial brief to the final crop.",
  },
  about: {
    title: "About Ben",
    summary: "Meet Ben, the designer and developer behind the studio.",
  },
};

// React 18 emits this native boolean attribute as an empty string. Use the
// same compatibility map as the read-only archive, without a typed JSX prop.
const viewOnly = { inert: "" } as Record<string, string>;

export default function AtelierHome({ variant, view = "home", preview = false, previewTheme = "dark" }: {
  variant: BrandVariant;
  view?: AtelierView;
  preview?: boolean;
  previewTheme?: "light" | "dark";
}) {
  const copy = getBrandCopy(variant);
  const contactCopy = getBrandContactCopy(variant);
  const showCorePages = true; // The SLO and San Diego domains share these pages.
  const isHome = view === "home";
  const [light, setLight] = useState(preview && previewTheme === "light");
  const [paused, setPaused] = useState(preview);
  const [runner, setRunner] = useState<HeroStatus>("arriving");
  const [menuOpen, setMenuOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [heroPhase, setHeroPhase] = useState<HeroPhase>(preview || !isHome ? "ready" : "waiting");
  const [skipIntro, setSkipIntro] = useState(preview || !isHome);
  const [heroUnavailable, setHeroUnavailable] = useState(false);
  const { reduced, known: motionKnown } = useMotionPreference(preview);
  const heroInteractive = useHeroInteraction(preview || !isHome);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preview) return;
    if (!isHome) {
      setSkipIntro(true);
      setHeroPhase("ready");
      return;
    }
    const directSection =
      !!window.location.hash && window.location.hash !== "#top";
    const finish = () => {
      setSkipIntro(true);
      setHeroPhase("ready");
    };
    if (
      directSection ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      finish();
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    const leaveHero = () => {
      if (window.scrollY > 80) finish();
    };
    window.addEventListener("keydown", skip);
    window.addEventListener("scroll", leaveHero, { passive: true });
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("scroll", leaveHero);
    };
  }, [preview, isHome]);

  useEffect(() => {
    // The miniature is read-only. It must never change the real page's theme,
    // scroll listeners, document classes, or saved preferences.
    if (preview) {
      setLight(previewTheme === "light");
      return;
    }
    try {
      const value = localStorage.getItem("slo-theme");
      setLight(value === "light");
      document.documentElement.dataset.theme =
        value === "light" ? "light" : "dark";
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
    document.documentElement.classList.add("atelier-document");
    return () => {
      document.documentElement.classList.remove("atelier-document");
    };
  }, [preview, previewTheme]);
  // Handle section links before the browser can jump to a hash. This covers
  // the header, footer, buttons, and links inside the page with one handler.
  useEffect(() => {
    if (preview) return;
    const element = page.current;
    if (!element) return;
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
      if (!link || link.target === '_blank') return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      setSkipIntro(true);
      setHeroPhase('ready');
      setMenuOpen(false);
      history.pushState(null, '', url.hash);
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    };
    element.addEventListener('click', navigate);
    return () => element.removeEventListener('click', navigate);
  }, [preview]);

  useEffect(() => {
    if (preview) return;
    const switchTheme = (event: Event) => { event.preventDefault(); toggleTheme(); };
    window.addEventListener('studio:toggle-theme', switchTheme);
    return () => window.removeEventListener('studio:toggle-theme', switchTheme);
  });

  // Native wheel/touch scrolling is unaffected by section navigation.
  useEffect(() => {
    const element = page.current;
    if (!element) return;
    if (reduced) {
      element
        .querySelectorAll(".atelier-reveal")
        .forEach((el) => el.classList.add("is-revealed"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.18 }
    );
    element
      .querySelectorAll(".atelier-reveal")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [reduced]);
  const toggleTheme = () => {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? "light" : "dark";
    try {
      localStorage.setItem("slo-theme", next ? "light" : "dark");
    } catch {
      /* Theme still works without storage. */
    }
  };
  // Bookmarks and links shared before the site was split into pages.
  useEffect(() => {
    if (preview || !isHome) return;
    const routes = new Map([
      ["#work", showCorePages ? "/work" : "/services"],
      ["#capabilities", "/services"], ["#approach", "/process"],
      ["#reels", "/reels"], ["#content-options", "/reels#content-options"],
      ["#about", showCorePages ? "/about" : "/services"], ["#fun-projects", "/projects"],
    ]);
    const forward = () => {
      const destination = routes.get(window.location.hash);
      if (destination) window.location.replace(destination);
    };
    forward();
    window.addEventListener("hashchange", forward);
    return () => window.removeEventListener("hashchange", forward);
  }, [preview, isHome, showCorePages]);

  useEffect(() => {
    if (!menuOpen) return;
    const header = page.current?.querySelector(".atelier-nav");
    header?.querySelector<HTMLAnchorElement>("nav a")?.focus({preventScroll:true});
    const dismiss = (event: Event) => {
      if (!header?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        header?.querySelector<HTMLButtonElement>(".atelier-menu-toggle")?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const navigation = [
    ...(showCorePages ? [{ key: "work", label: "Work", href: "/work" }] : []),
    { key: "services", label: "Services", href: "/services" },
    { key: "process", label: "Process", href: "/process" },
    { key: "reels", label: "Reels", href: "/reels" },
    ...(showCorePages ? [{ key: "about", label: "About", href: "/about" }] : []),
    { key: "projects", label: "Fun projects", href: "/projects" },
  ];

  return (
    <div
      ref={page}
      className={`atelier ${paused || reduced ? "atelier-motion-paused" : ""}`}
      data-theme={light ? "light" : "dark"}
      data-view={view}
      data-hero-phase={heroPhase}
      {...(preview ? viewOnly : {})}
      aria-hidden={preview || undefined}
    >
      <noscript>
        <style>{`.atelier-nav,.atelier-hero-title,.atelier-scene-coordinate,.atelier-sculpture-control,.atelier-hero-bottom,.atelier-content,.atelier-fineprint{visibility:visible!important;opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <a
        href="#page-content"
        className="atelier-skip"
        onClick={() => setSkipIntro(true)}
      >
        Skip to content
      </a>
      <header className="atelier-nav">
        <a
          href="/"
          className="atelier-brand"
          aria-label={`${copy.siteName} home`}
        >
          <span className="atelier-brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>
            {copy.shortName}
            <small>WEB DESIGN</small>
          </span>
        </a>
        <nav
          id="mobile-navigation"
          aria-label="Main navigation"
          className={menuOpen ? "is-open" : ""}
        >
          {navigation.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className={item.key === "projects" ? "atelier-fun-link" : undefined}
              aria-current={view === item.key ? "page" : undefined}
              onClick={closeMenu}
            >
              {item.key === "projects" && <Sparkles size={15} aria-hidden="true" />}
              {item.label}
            </a>
          ))}
          <a href={isHome ? "#queue" : "/#queue"} className="atelier-nav-queue" onClick={closeMenu}>
            Let&rsquo;s talk <ArrowUpRight size={14} />
          </a>
        </nav>
        <div className="atelier-nav-tools">
          <button type="button" className="atelier-visit-button" aria-label="Have a visit code?" onClick={() => { closeMenu(); setVisitOpen(true); }}>
            <KeyRound size={15} aria-hidden="true" />Visit code
          </button>
          <button
            type="button"
            aria-label={`Switch to ${light ? "dark" : "light"} mode`}
            onClick={toggleTheme}
          >
            {light ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            className="atelier-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>
      <main id="page-content">
        {isHome ? (
          <>
            <section className="atelier-hero" id="top" aria-labelledby="hero-title">
              <div className="atelier-cosmic-backdrop" aria-hidden="true">
                <img src="/media/hero/white-space-v1.png" alt="" />
                <ConstellationField interactive={heroInteractive} />
                <DesignConstellation interactive={heroInteractive} />
              </div>
              {motionKnown && (
                <Staircase
                  paused={paused}
                  reduced={reduced}
                  light={light}
                  skipIntro={skipIntro}
                  interactive={heroInteractive}
                  ambientFalls={!preview && !heroInteractive}
                  onState={setRunner}
                  onPhase={setHeroPhase}
                  onUnavailable={() => setHeroUnavailable(true)}
                />
              )}
              <div className="atelier-hero-shade" aria-hidden="true" />
              <div className="atelier-hero-title">
                <p className="atelier-kicker">Independent design in {copy.city}</p>
                <h1 id="hero-title">We make the<br />impossible<br />possible.</h1>
                <div className="atelier-hero-actions">
                  <StepLink large href="#queue" className="atelier-hero-cta">Let&rsquo;s talk</StepLink>
                  {showCorePages && <StepLink large quiet href="/work" className="atelier-hero-cta">See our work</StepLink>}
                </div>
              </div>
              <div className="atelier-scene-coordinate" aria-hidden="true">
                PENROSE STAIRCASE<br />PERSPECTIVE IS EVERYTHING
              </div>
              <div className="atelier-sculpture-control">
                <p className="atelier-sculpture-name">The impossible staircase</p>
                <p className="atelier-sculpture-hint">
                  <span aria-hidden="true">+</span>
                  {heroUnavailable || reduced || paused ? "Still perspective" : <>
                    <span className="atelier-hint-hover">Hover a step. Break the illusion.</span>
                    <span className="atelier-hint-touch">Touch a step. Break the illusion.</span>
                  </>}
                  <small>{heroUnavailable || reduced ? "A DIFFERENT PERSPECTIVE" : paused ? "RESUME MOTION BELOW TO TRY IT" : "GO ON. IT PUTS ITSELF BACK TOGETHER."}</small>
                </p>
                <span aria-live="polite" className="atelier-runner-status">
                  {runner === "falling" ? "Some paths only exist from one perspective." : runner === "loose" ? "A moment between possibilities." : "An impossible path. A little light."}
                </span>
              </div>
              <div className="atelier-hero-bottom">
                <p>Websites, reels, and useful tools.<br /><span>Built around the idea.</span></p>
                <a href="#queue" className="atelier-explore">
                  <span><strong>Start a project</strong><small>A few lines are enough</small></span>
                  <ArrowDown size={22} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="atelier-motion-toggle"
                  onClick={() => setPaused(!paused)}
                  aria-pressed={paused}
                  aria-label={paused ? "Resume site motion" : "Pause site motion"}
                >
                  {paused || reduced ? <Play size={13} /> : <Pause size={13} />}
                  <span>{reduced ? "Reduced motion" : paused ? "Motion paused" : "Motion on"}</span>
                </button>
              </div>
            </section>
            <div className="atelier-architecture" aria-hidden="true" />
            <div className="atelier-content atelier-home-content">
              <section id="queue" className="atelier-queue atelier-section">
                <div className="atelier-queue-intro">
                  <span className="atelier-overview-label">Start with the idea</span>
                  <h2>What are you ready to make?</h2>
                  <p>Tell us what you want to change, build, or bring to life. A few sentences are enough to start.</p>
                  <div className="atelier-inquiry-next">
                    <h3>What happens next?</h3>
                    <p>{contactCopy.next} We talk through direction, scope, and timing before anything is booked.</p>
                    <span>No finished brief needed.</span>
                  </div>
                  <p className="atelier-queue-alt">Prefer email? Write to <a href={`mailto:${copy.contactEmail}`}>{copy.contactEmail}</a>.</p>
                  {!preview && <StepButton quiet onClick={() => setVisitOpen(true)}>Have a visit code?</StepButton>}
                  <span className="atelier-location">{copy.city}, California<br />Working wherever the right project takes us.</span>
                </div>
                <ApplicationForm variant={variant} />
              </section>
            </div>
          </>
        ) : (
          <div id="top" className="atelier-content studio-pages">
            {view === "work" && <StudioWork reduced={reduced} />}
            {view === "services" && <ServiceStack slo={showCorePages} reduced={reduced} />}
            {view === "process" && <RevisionStack variant={variant} theme={light ? "light" : "dark"} reduced={reduced} />}
            {view === "reels" && <ReelGallery key={variant} variant={variant} reduced={reduced} />}
            {view === "about" && <AboutSection city={copy.city} />}
            <NextSlot view={view} />
          </div>
        )}
      </main>
      <footer className="atelier-fineprint">
        <p className="atelier-footer-tagline">
          Independent web design for {copy.city} and everywhere a good idea
          needs a home.
        </p>
        <div className="atelier-footer-layout">
          <div className="atelier-footer-identity">
            <a href="/" className="atelier-footer-name">{copy.siteName}</a>
            <span>Websites, content, useful tools.</span>
            <span>{copy.city}, California</span>
          </div>
          <div className="atelier-footer-link-groups">
            <div className="atelier-footer-group">
              <span className="atelier-footer-label">Explore</span>
              <nav aria-label="Studio pages" className="atelier-footer-link-list">
                <a href="/projects">Fun projects</a>
                {showCorePages && <a href="/work">Work</a>}
                <a href="/services">Services</a>
                <a href="/process">Process</a>
                <a href="/reels">Reels</a>
                {showCorePages && <a href="/about">About</a>}
              </nav>
            </div>
            <div className="atelier-footer-group">
              <span className="atelier-footer-label">Studio details</span>
              <nav aria-label="Studio details" className="atelier-footer-link-list">
                <a href="https://benyamin-portfolio.vercel.app/50e8f359d3067920acc65639/index.html#slo-web-design">Site status</a>
                <a href="/1LhYKNpDUb9vRK95brXe/index.html">All statuses</a>
                <a href="/legacy">Original site</a>
                <a href="/machine">For machines ↗</a>
              </nav>
            </div>
          </div>
          <div className="atelier-footer-meta">
            <span>&copy; {new Date().getFullYear()} {copy.siteName}</span>
            <a href="#top">Back to top ↑</a>
          </div>
        </div>
        {showCorePages && <StatusLinks />}
      </footer>
      {!preview && visitOpen && <VisitCodeDialog variant={variant} onClose={() => setVisitOpen(false)} />}
    </div>
  );
}
