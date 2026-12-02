import ServicePreview from "../components/service-preview";
import PortfolioWork from "../components/portfolio-work";
import { SiteFooter, SiteHeader } from "../components/portfolio-shell";
import { getCustomContent, listPublicEntries } from "../lib/portfolio-data";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ format?: string | string[] }> }) {
  const [work, content, query] = await Promise.all([listPublicEntries("projects"), getCustomContent(), searchParams]);
  const { studio, services } = content;
  const categories = new Set(work.map(entry => entry.category));
  const initialFormat = typeof query.format === "string" && categories.has(query.format) ? query.format : "";
  return <>
    <SiteHeader showJournal={studio.showJournal} />
    <main>
      <section className="hero" aria-labelledby="hero-heading">
        <img className="hero-image" src="/media/hero.webp" alt="" fetchPriority="high" />
        <div className="hero-overlay"></div>
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="eyebrow hero-kicker">Independent Film & Creative Production</p>
            <h1 id="hero-heading">Stories that<br /><em>live on.</em></h1>
            <p className="hero-description">{studio.heroDescription}</p>
            <div className="hero-actions">
              <a className="button solid" href="#services">Explore Services</a>
              <a className="button hero-play" href="/author">Meet the Author & Team</a>
            </div>
          </div>
        </div>
      </section>

      <ServicePreview services={services} />

      <section className="section work-section" id="work">
        <div className="wrap">
          <p className="eyebrow">The Portfolio</p>
          <h2>Work <em>Samples</em></h2>
          <PortfolioWork initialFormat={initialFormat} entries={work.map(({ id, kind, title, category, cover, summary }) => ({ id, kind, title, category, cover, summary }))} />
        </div>
      </section>

      <section className="section contact-section" id="contact">
        <div className="wrap contact-inner">
          <div><p className="eyebrow">Get in Touch</p><h2>Let’s make <em>something.</em></h2></div>
          <div className="contact-details">
            <a className="button solid" href={`mailto:${studio.email}`}>Email the Studio</a>
            {studio.instagram && <a className="text-link" href={studio.instagram} target="_blank" rel="noreferrer">Find us on Instagram</a>}
          </div>
        </div>
      </section>
    </main>
    <SiteFooter instagram={studio.instagram} />
  </>;
}
