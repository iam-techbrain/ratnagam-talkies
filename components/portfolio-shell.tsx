import { defaultContent } from "../lib/studio-content";

const navLinks = [
  { href: "/services", label: "Services", id: "services" },
  { href: "/#work", label: "Work", id: "work" },
  { href: "/author", label: "Author", id: "author" },
  { href: "/blog", label: "Blog", id: "blog" },
] as const;

type Page = (typeof navLinks)[number]["id"];

export function Brand() {
  return <a className="brand" href="/" aria-label="Ratnagam Talkies home">
    <img className="brand-emblem" src="/media/emblem.webp" alt="" width="42" height="39" />
    <img className="brand-wordmark" src="/media/wordmark.webp" alt="Ratnagam Talkies" width="119" height="40" />
  </a>;
}

export function SiteHeader({ showJournal = true, activePage }: { showJournal?: boolean; activePage?: Page } = {}) {
  const navigation = navLinks.filter(link => showJournal || link.id !== "blog");

  return <header className="site-header">
    <div className="wrap header-inner">
      <Brand />
      <nav className="desktop-nav" aria-label="Main navigation">
        {navigation.map(link => <a key={link.href} href={link.href} aria-current={link.id === activePage ? "page" : undefined}>{link.label}</a>)}
      </nav>
      <a className="button outline header-contact" href="/#contact">Let’s Talk</a>
      <details className="mobile-nav">
        <summary aria-label="Open navigation"><span></span><span></span></summary>
        <nav aria-label="Mobile navigation">
          {navigation.map(link => <a key={link.href} href={link.href} aria-current={link.id === activePage ? "page" : undefined}>{link.label}</a>)}
          <a href="/#contact">Contact</a>
        </nav>
      </details>
    </div>
  </header>;
}

export function SiteFooter({ instagram = defaultContent.studio.instagram }: { instagram?: string } = {}) {
  return <footer className="site-footer">
    <div className="wrap footer-inner">
      <Brand />
      <p>© {new Date().getFullYear()} Ratnagam Talkies</p>
      <nav aria-label="Footer links">
        {instagram && <a href={instagram} target="_blank" rel="noreferrer">Instagram</a>}
        <a href="/admin">Studio Admin</a>
      </nav>
    </div>
  </footer>;
}

export function ProjectMedia({ cover, eager = false }: { cover: string; eager?: boolean }) {
  if (!cover) return <div className="project-media fallback-media"><img src="/media/emblem.webp" alt="" width="87" height="80" /></div>;
  return <div className="project-media"><img src={cover} alt="" loading={eager ? "eager" : "lazy"} decoding="async" /></div>;
}
