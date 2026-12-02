import type { Metadata } from "next";
import { ProjectMedia, SiteFooter, SiteHeader } from "../../components/portfolio-shell";
import { getCustomContent, listPublicEntries } from "../../lib/portfolio-data";
import type { Entry } from "../../lib/portfolio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Blog",
  description: "Read articles from the Ratnagam Talkies studio on filmmaking, writing, and creative production.",
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function BlogCard({ post, featured = false }: { post: Pick<Entry, "id" | "title" | "category" | "cover" | "summary" | "credits" | "publishedAt">; featured?: boolean }) {
  return <article className={`project-card blog-card${featured ? " blog-featured" : ""}`}>
    <a className="project-link" href={`/entry/${post.id}`}>
      <ProjectMedia cover={post.cover} eager={featured} />
      <div className="project-caption">
        {post.category && <p className="project-category">{post.category}</p>}
        <h2>{post.title}</h2>
        <p className="project-summary">{post.summary}</p>
        {(post.credits || post.publishedAt) && <div className="blog-card-meta">
          {post.credits && <span>{post.credits}</span>}
          {post.publishedAt && <time dateTime={post.publishedAt}>{dateFormat.format(new Date(post.publishedAt))}</time>}
        </div>}
      </div>
    </a>
  </article>;
}

export default async function BlogPage() {
  const [content, entries] = await Promise.all([getCustomContent(), listPublicEntries("blog")]);
  const [latest, ...previous] = entries;

  return <>
    <SiteHeader showJournal={content.studio.showJournal} activePage="blog" />
    <main>
      <section className="page-intro blog-intro">
        <div className="wrap page-intro-inner">
          <p className="eyebrow">Ratnagam Talkies</p>
          <h1>Studio <em>Blog</em></h1>
          <p>Notes on filmmaking, writing, and creative production.</p>
        </div>
      </section>
      <section className="wrap page-content blog-list" aria-label="Blog posts">
        {latest ? <>
          <BlogCard post={latest} featured />
          {previous.length > 0 && <div className="work-grid">{previous.map(post => <BlogCard key={post.id} post={post} />)}</div>}
        </> : <p className="empty-public">No blog posts have been published yet.</p>}
      </section>
    </main>
    <SiteFooter instagram={content.studio.instagram} />
  </>;
}
