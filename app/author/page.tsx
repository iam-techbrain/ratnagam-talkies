import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "../../components/portfolio-shell";
import { getCustomContent } from "../../lib/portfolio-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Author & Team",
  description: "Meet Agam Anand, founder of Ratnagam Talkies, and Jatin Baranwal, the studio’s Operations Head.",
};

const suppliedCards: Record<string, { id: string; image: string }> = {
  "Agam Anand": { id: "agam-anand", image: "/media/brand/agam-anand-card.webp" },
  "Jatin Baranwal": { id: "jatin-baranwal", image: "/media/brand/jatin-baranwal-card.webp" },
};

export default async function AuthorPage() {
  const { studio } = await getCustomContent();

  return <>
    <SiteHeader showJournal={studio.showJournal} activePage="author" />
    <main className="wrap author-page">
      <p className="eyebrow">Ratnagam Talkies</p>
      <h1>Author <em>& Team</em></h1>
      <p className="author-intro">{studio.about}</p>
      {studio.team.map((person, index) => {
        const card = Object.hasOwn(suppliedCards, person.name) ? suppliedCards[person.name] : null;
        const id = card?.id ?? `team-member-${index + 1}`;
        return <section className="author-profile" id={id} key={index} aria-labelledby={`${id}-heading`}>
          <div className="author-copy">
            <p className="eyebrow">{person.role}</p>
            <h2 id={`${id}-heading`}>{person.name}</h2>
            {person.bio && <p>{person.bio}</p>}
            {person.credentials && <div className="author-credentials"><h3>Professional credentials</h3><p>{person.credentials}</p></div>}
            <h3 className="author-work-heading">Work</h3>
            <div className="author-actions">
              {person.workLink && <a className="button solid" href={person.workLink} target="_blank" rel="noreferrer">View Work</a>}
              {person.url && <a className="button outline" href={person.url} target="_blank" rel="noreferrer">View Profile</a>}
              <a className="text-link" href="/#work">Browse Studio Work</a>
            </div>
          </div>
          {card && <img className="author-card" src={card.image} alt={`${person.name}’s Ratnagam Talkies visiting card`} width="1000" height="575" loading="lazy" />}
        </section>;
      })}
    </main>
    <SiteFooter instagram={studio.instagram} />
  </>;
}
