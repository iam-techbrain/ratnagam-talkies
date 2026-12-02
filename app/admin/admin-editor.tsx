"use client";

import { useState, type FormEvent } from "react";
import WebsiteEditor from "./website-editor";
import type { CustomContent } from "../../lib/studio-content";
import { brandAssets } from "../../lib/brand-assets";
import { Brand } from "../../components/portfolio-shell";
import { formats, kinds, projectKinds, type Entry } from "../../lib/portfolio";

const panels = [
  { id: "blogs", label: "Blog Posts", description: "Write, publish, and update posts with cover images.", action: "Manage Blog Posts" },
  { id: "services", label: "Services", description: "Add or remove services, attach images, and link to relevant work.", action: "Manage Services" },
  { id: "profiles", label: "Author Profiles", description: "Update Agam Anand’s and Jatin Baranwal’s bios, credentials, and work links.", action: "Edit Author Profiles" },
] as const;

type Panel = "dashboard" | (typeof panels)[number]["id"] | "projects";

function panelUrl(panel: Panel) {
  return panel === "dashboard" ? "/admin" : `/admin?panel=${panel}`;
}

export default function AdminEditor({ panel, entries, content }: { panel: Panel; entries: Entry[]; content: CustomContent }) {
  const [savedContent, setContent] = useState(content);
  const [busy, setBusy] = useState(false);
  const heading = panels.find(item => item.id === panel)?.label ?? (panel === "projects" ? "Portfolio Work" : "Dashboard");
  const founder = savedContent.studio.team.find(person => person.role.toLowerCase() === "founder");

  return <>
    <header className="site-header">
      <div className="wrap header-inner admin-header">
        <Brand />
        <div className="admin-account-actions">
          <a className="button outline" href="/">View Website</a>
          <form action="/api/admin/auth" method="post">
            <button className="button outline" name="action" value="logout" type="submit">Sign Out</button>
          </form>
        </div>
      </div>
    </header>
    <main className="wrap admin-main">
      <p className="eyebrow">Ratnagam Talkies Studio Admin</p>
      <h1>{heading}</h1>
      <nav className="work-filters admin-tabs admin-section-nav" aria-label="Admin sections">
        <a href="/admin" aria-current={panel === "dashboard" ? "page" : undefined}>Dashboard</a>
        {panels.map(item => <a key={item.id} href={panelUrl(item.id)} aria-current={panel === item.id ? "page" : undefined}>{item.label}</a>)}
        {panel === "projects" && <a href={panelUrl(panel)} aria-current="page">Portfolio Work</a>}
      </nav>
      {panel === "dashboard" && <>
        <div className="admin-cards">
          {panels.map(item => <section className="admin-panel dashboard-card" key={item.id}>
            <h2>{item.label}</h2>
            <p>{item.description}</p>
            <a className="button outline" href={panelUrl(item.id)}>{item.action}</a>
          </section>)}
        </div>
        <a className="text-link dashboard-work-link" href={panelUrl("projects")}>Manage existing portfolio work</a>
      </>}
      {(panel === "profiles" || panel === "services") && <WebsiteEditor
        key={panel}
        section={panel === "profiles" ? "studio" : "services"}
        initialContent={savedContent}
        onSaved={setContent}
        busy={busy}
        setBusy={setBusy}
      />}
      {(panel === "blogs" || panel === "projects") && <EntryEditor key={panel} initialEntries={entries} blog={panel === "blogs"} defaultAuthor={founder?.name ?? ""} />}
    </main>
  </>;
}

type ApiResponse = { entry?: Entry; error?: string };

async function saveForm(form: FormData) {
  const response = await fetch("/api/admin", { method: "POST", body: form });
  const result: ApiResponse = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not save your change.");
  return result;
}

function EntryEditor({ initialEntries, blog, defaultAuthor }: { initialEntries: Entry[]; blog: boolean; defaultAuthor: string }) {
  const [entries, setEntries] = useState(initialEntries);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const singular = blog ? "Post" : "Project";

  function open(entry: Entry | null) {
    setSelected(entry);
    setVersion(current => current + 1);
    setFeedback(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const coverFile = form.get("coverFile");
    if (coverFile instanceof File && coverFile.size >= 2 * 1024 * 1024) {
      setFeedback({ text: "Choose a JPG, PNG, or WebP image under 2 MB.", error: true });
      return;
    }
    form.set("action", "save");
    setBusy(true);
    setFeedback(null);
    try {
      const { entry } = await saveForm(form);
      if (!entry) throw new Error("The editor could not read the saved entry.");
      setEntries(current => [entry, ...current.filter(item => item.id !== entry.id)]);
      open(entry);
      setFeedback({ text: entry.status === "draft" ? "Draft saved." : `${singular} published.` });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Could not save your change.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function remove(entry: Entry) {
    if (!window.confirm(`Remove “${entry.title}”?`)) return;
    const form = new FormData();
    form.set("action", "remove");
    form.set("id", entry.id);
    form.set("version", entry.updatedAt);
    setBusy(true);
    setFeedback(null);
    try {
      await saveForm(form);
      setEntries(current => current.filter(item => item.id !== entry.id));
      open(null);
      setFeedback({ text: `${singular} removed.` });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Could not remove your entry.", error: true });
    } finally {
      setBusy(false);
    }
  }

  function actionLink(entry: Entry) {
    return entry.kind === "blog" ? "View published post" : "View published project";
  }

  return <>
    {feedback && <p className={`admin-feedback ${feedback.error ? "form-error" : ""}`} role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    <div className="admin-grid">
      <section className="admin-panel admin-list">
        <div className="admin-section-header">
          <h2>{blog ? "All Posts" : "All Projects"}</h2>
          <button className="button outline" type="button" disabled={busy} onClick={() => open(null)}>{blog ? "New Blog Post" : "New Project"}</button>
        </div>
        {entries.length ? <ul>
          {entries.map(entry => <li key={entry.id}>
            <button type="button" disabled={busy} className={selected?.id === entry.id ? "selected-entry" : ""} onClick={() => open(entry)}>
              <strong>{entry.title}</strong><span>{blog ? "" : `${kinds[entry.kind]} · `}{entry.status === "published" ? "Published" : "Draft"}</span>
            </button>
          </li>)}
        </ul> : <p>{blog ? "Add your first blog post using the editor." : "No projects have been added."}</p>}
      </section>
      <section className="admin-panel editor-panel">
        <div className="admin-section-header">
          <h2>{selected ? `Edit ${singular}` : `New ${singular}`}</h2>
          {selected?.status === "published" && <a className="text-link" href={`/entry/${selected.id}`} target="_blank" rel="noreferrer">{actionLink(selected)}</a>}
        </div>
        <form key={version} className="admin-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <input type="hidden" name="id" value={selected?.id ?? ""} />
            <input type="hidden" name="version" value={selected?.updatedAt ?? ""} />
            {blog && <input type="hidden" name="kind" value="blog" />}
            <label>Title <input name="title" required maxLength={120} defaultValue={selected?.title} /></label>
            <label>Short summary <textarea name="summary" required rows={2} maxLength={320} defaultValue={selected?.summary} /></label>
            <label>{blog ? "Post body" : "Project details"} <textarea name="body" rows={7} maxLength={24000} defaultValue={selected?.body} /></label>
            <label>{blog ? "Author" : "Credits"} <input name="credits" maxLength={180} defaultValue={selected?.credits ?? (blog ? defaultAuthor : undefined)} /></label>
            {!blog && <label>Project type <select name="kind" defaultValue={selected?.kind ?? "studio"}>
              {projectKinds.map(value => <option key={value} value={value}>{kinds[value]}</option>)}
            </select></label>}
            <label>Category <input name="category" list={blog ? undefined : "production-formats"} maxLength={80} defaultValue={selected?.category} placeholder={blog ? "e.g. Filmmaking" : "Choose or type a format"} />
              {!blog && <datalist id="production-formats">{formats.map(value => <option key={value} value={value} />)}</datalist>}
            </label>
            {blog ? <input name="year" type="hidden" value={selected?.year ?? ""} /> : <label>Year <input name="year" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} defaultValue={selected?.year} /></label>}
            <label>{blog ? "Reference link" : "Film or project link"} <input name="link" type="url" maxLength={1000} placeholder="https://" defaultValue={selected?.link} /></label>
            <div className="form-pair">
              <label>Upload cover image <span className="field-help">JPG, PNG, or WebP under 2 MB (converted to WebP)</span><input name="coverFile" type="file" accept="image/jpeg,image/png,image/webp" /></label>
              <label>Or use brand artwork <select name="brandAsset" defaultValue="">
                <option value="">Keep current image</option>
                {brandAssets.map(asset => <option key={asset.src} value={asset.src}>{asset.name}</option>)}
              </select></label>
            </div>
            {selected?.cover && <div className="current-cover"><img src={selected.cover} alt="Current cover" width="114" /><label><input type="checkbox" name="clearCover" value="yes" /> Remove current cover</label></div>}
            <label>Visibility <select name="status" defaultValue={selected?.status === "published" ? "published" : "draft"}>
              <option value="draft">Draft</option><option value="published">Published</option>
            </select></label>
            <div className="editor-buttons">
              <button type="submit" className="button solid">{busy ? "Saving…" : `Save ${singular}`}</button>
              {selected && <button type="button" className="button danger" onClick={() => remove(selected)}>{`Remove ${singular}`}</button>}
            </div>
          </fieldset>
        </form>
      </section>
    </div>
  </>;
}
