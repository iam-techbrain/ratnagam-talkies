"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { brandAssets, isUploadedCover } from "../../lib/brand-assets";
import { sectionSchemas, type CustomContent, type StudioContent } from "../../lib/studio-content";

type Section = "studio" | "services";
type EditorProps = {
  section: Section;
  initialContent: CustomContent;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onSaved: (content: CustomContent) => void;
};

function replaceItem<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, position) => position === index ? { ...item, ...patch } : item);
}

function ListRow({ title, onRemove, children }: { title: string; onRemove?: () => void; children: ReactNode }) {
  return <div className="settings-row">
    <div className="settings-row-head"><h3>{title}</h3>{onRemove && <button className="button danger" type="button" aria-label={`Remove ${title}`} onClick={onRemove}>Remove</button>}</div>
    {children}
  </div>;
}

export default function WebsiteEditor({ section, initialContent, busy, setBusy, onSaved }: EditorProps) {
  const [studio, setStudio] = useState(initialContent.studio);
  const [services, setServices] = useState(initialContent.services);
  const [serviceKeys, setServiceKeys] = useState(initialContent.services.map((_, index) => String(index)));
  const [fileRevision, setFileRevision] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);

  function removeService(index: number) {
    setServices(current => current.filter((_, position) => position !== index));
    setServiceKeys(current => current.filter((_, position) => position !== index));
  }

  function addService() {
    setServices(current => [{ title: "", description: "", items: [], cover: "", workLink: "" }, ...current]);
    setServiceKeys(current => [crypto.randomUUID(), ...current]);
  }

  function updateStudio(patch: Partial<StudioContent>) {
    setStudio(current => ({ ...current, ...patch }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = {
      studio,
      services: services.map(service => ({ ...service, items: service.items.map(item => item.trim()).filter(Boolean) })),
    };
    const form = new FormData(event.currentTarget);
    let totalBytes = 0;
    for (const [key, value] of form.entries()) {
      if (!key.startsWith("serviceCover_") || !(value instanceof File) || !value.size) continue;
      if (value.size >= 2 * 1024 * 1024) {
        setFeedback({ text: "Choose a JPG, PNG, or WebP image under 2 MB.", error: true });
        return;
      }
      totalBytes += value.size;
      if (totalBytes > 4 * 1024 * 1024) {
        setFeedback({ text: "Upload up to 4 MB of service images at a time.", error: true });
        return;
      }
    }
    form.set("action", "content");
    form.set("section", section);
    form.set("value", JSON.stringify(data[section]));
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin", { method: "POST", body: form });
      const result = await response.json() as { error?: string; content?: unknown };
      if (!response.ok) throw new Error(result.error || "Could not save this section.");
      const saved = sectionSchemas[section].parse(result.content);
      const next = { ...initialContent, [section]: saved };
      onSaved(next);
      setStudio(next.studio);
      setServices(next.services);
      setFileRevision(revision => revision + 1);
      setFeedback({ text: section === "services" ? "Services updated." : "Author profiles updated." });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Could not save this section.", error: true });
    } finally {
      setBusy(false);
    }
  }

  const title = section === "studio" ? "Agam Anand & Jatin Baranwal" : "Edit Services";

  return <section className="admin-panel website-editor">
    <div className="admin-section-header"><h2>{title}</h2>{section === "studio" && <a className="text-link" href="/author" target="_blank" rel="noreferrer">View Author Page</a>}</div>
    {section === "services" && <p className="settings-help">Add a service name, description, work link, and image. Use the optional highlights for related offerings.</p>}
    {feedback && <p className={`admin-feedback ${feedback.error ? "form-error" : ""}`} role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    <form className="admin-form" onSubmit={save}>
      <fieldset disabled={busy}>
        {section === "studio" && <>
          {studio.team.map((person, index) => <ListRow key={index} title={person.name || "Team member"} onRemove={() => updateStudio({ team: studio.team.filter((_, position) => index !== position) })}>
            <div className="form-pair">
              <label>Name <input value={person.name} required maxLength={80} onChange={event => updateStudio({ team: replaceItem(studio.team, index, { name: event.target.value }) })} /></label>
              <label>Role <input value={person.role} required maxLength={80} onChange={event => updateStudio({ team: replaceItem(studio.team, index, { role: event.target.value }) })} /></label>
            </div>
            <div className="form-pair">
              <label>Profile link <input type="url" value={person.url} maxLength={1000} onChange={event => updateStudio({ team: replaceItem(studio.team, index, { url: event.target.value }) })} /></label>
              <label>Personal work link <input type="url" value={person.workLink} maxLength={1000} onChange={event => updateStudio({ team: replaceItem(studio.team, index, { workLink: event.target.value }) })} /></label>
            </div>
            <label>Biography <textarea rows={3} value={person.bio} maxLength={1000} onChange={event => updateStudio({ team: replaceItem(studio.team, index, { bio: event.target.value }) })} /></label>
            <label>Professional credentials <textarea rows={2} value={person.credentials} maxLength={800} onChange={event => updateStudio({ team: replaceItem(studio.team, index, { credentials: event.target.value }) })} /></label>
          </ListRow>)}
          <button className="button outline" type="button" disabled={studio.team.length >= 8} onClick={() => updateStudio({ team: [...studio.team, { name: "", role: "", url: "", bio: "", credentials: "", workLink: "" }] })}>Add Team Member</button>
          <details className="studio-extra">
            <summary>Homepage and contact settings</summary>
            <div>
              <label>Homepage introduction <textarea rows={2} value={studio.heroDescription} required maxLength={250} onChange={event => updateStudio({ heroDescription: event.target.value })} /></label>
              <label>About the studio <textarea rows={5} value={studio.about} required maxLength={2000} onChange={event => updateStudio({ about: event.target.value })} /></label>
              <div className="form-pair">
                <label>Studio email <input type="email" value={studio.email} required maxLength={150} onChange={event => updateStudio({ email: event.target.value })} /></label>
                <label>Instagram link <input type="url" value={studio.instagram} maxLength={1000} onChange={event => updateStudio({ instagram: event.target.value })} /></label>
              </div>
              <label className="settings-checkbox"><input type="checkbox" checked={studio.showJournal} onChange={event => updateStudio({ showJournal: event.target.checked })} /> Show Blog in the website menu</label>
            </div>
          </details>
        </>}
        {section === "services" && <>
          <div className="settings-actions">
            <button className="button outline" type="button" disabled={services.length >= 12} onClick={addService}>Add Service</button>
            <button className="button solid" type="submit">{busy ? "Saving…" : "Save Services"}</button>
          </div>
          {services.map((service, index) => <ListRow key={serviceKeys[index]} title={service.title || "New service"} onRemove={() => removeService(index)}>
            <label>Service name <input value={service.title} required maxLength={80} onChange={event => setServices(current => replaceItem(current, index, { title: event.target.value }))} /></label>
            <label>Description <textarea rows={2} value={service.description} required maxLength={320} onChange={event => setServices(current => replaceItem(current, index, { description: event.target.value }))} /></label>
            <label>Work link <input type="url" value={service.workLink} maxLength={1000} placeholder="https://" onChange={event => setServices(current => replaceItem(current, index, { workLink: event.target.value }))} /></label>
            <label>Highlights <span className="field-help">Optional, one per line</span><textarea rows={3} value={service.items.join("\n")} maxLength={1515} onChange={event => setServices(current => replaceItem(current, index, { items: event.target.value.split("\n") }))} /></label>
            <div className="form-pair">
              <label>Use brand artwork <select value={service.cover} onChange={event => setServices(current => replaceItem(current, index, { cover: event.target.value }))}>
                <option value="">No image</option>
                {isUploadedCover(service.cover) && <option value={service.cover}>Keep current upload</option>}
                {brandAssets.map(asset => <option key={asset.src} value={asset.src}>{asset.name}</option>)}
              </select></label>
              <label>Or upload an image <span className="field-help">JPG, PNG, or WebP under 2 MB (converted to WebP)</span><input key={fileRevision} type="file" name={`serviceCover_${index}`} accept="image/jpeg,image/png,image/webp" /></label>
            </div>
            {service.cover && <img className="admin-cover-thumb" src={service.cover} alt="Current service image" width="120" />}
          </ListRow>)}
        </>}
        <button type="submit" className="button solid">{busy ? "Saving…" : section === "services" ? "Save Services" : "Save Profiles"}</button>
      </fieldset>
    </form>
  </section>;
}
