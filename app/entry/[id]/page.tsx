import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectMedia, SiteFooter, SiteHeader } from "../../../components/portfolio-shell";
import { findEntry, getCustomContent } from "../../../lib/portfolio-data";
import { kinds } from "../../../lib/portfolio";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await findEntry((await params).id);
  if (entry?.status !== "published") return { title: "Entry unavailable", robots: { index: false } };
  return { title: entry.title, description: entry.summary };
}

export default async function EntryPage({ params }: Props) {
  const { id } = await params;
  const [entry, content] = await Promise.all([findEntry(id), getCustomContent()]);
  if (!entry || entry.status !== "published") notFound();
  const blog = entry.kind === "blog";

  return <>
    <SiteHeader showJournal={content.studio.showJournal} activePage={blog ? "blog" : "work"} />
    <main className="entry-main wrap">
      <a className="text-link" href={blog ? "/blog" : "/#work"}>{blog ? "Back to Blog" : "Back to Work"}</a>
      <p className="eyebrow">{entry.category || kinds[entry.kind]}</p>
      <h1>{entry.title}</h1>
      <p className="entry-summary">{entry.summary}</p>
      {(entry.year || entry.credits || (blog && entry.publishedAt)) && <dl className="entry-meta">
        {entry.year && <div><dt>Year</dt><dd>{entry.year}</dd></div>}
        {entry.credits && <div><dt>{blog ? "Author" : "Credits"}</dt><dd>{entry.credits}</dd></div>}
        {blog && entry.publishedAt && <div><dt>Published</dt><dd>{new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(entry.publishedAt))}</dd></div>}
      </dl>}
      {entry.cover && <ProjectMedia cover={entry.cover} eager />}
      {entry.body && <div className="entry-body">{entry.body.split(/\n\s*\n/).filter(text => text.trim()).map((text, index) => <p key={index}>{text}</p>)}</div>}
      {entry.link && <a className="button solid" href={entry.link} target="_blank" rel="noreferrer">{blog ? "Open Reference" : "View Project"}</a>}
    </main>
    <SiteFooter instagram={content.studio.instagram} />
  </>;
}
