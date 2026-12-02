"use client";

import { useState } from "react";
import { ProjectMedia } from "./portfolio-shell";
import { kinds, type Entry } from "../lib/portfolio";

const filters = [
  { key: "all", label: "All Work" },
  { key: "studio", label: "Studio Work" },
  { key: "personal", label: "Personal" },
  { key: "group", label: "Group" },
] as const;

export default function PortfolioWork({ entries, initialFormat = "" }: { initialFormat?: string; entries: Pick<Entry, "id" | "kind" | "category" | "cover" | "title" | "summary">[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["key"]>("all");
  const [format, setFormat] = useState(initialFormat);
  const filteredByKind = entries.filter(entry => filter === "all" || entry.kind === filter);
  const available = [...new Set(filteredByKind.map(entry => entry.category))].filter(Boolean).sort();
  const filtered = filteredByKind.filter(entry => !format || entry.category === format);

  return <>
    <div className="work-controls">
      <div className="work-filters" role="group" aria-label="Project type">
        {filters.map(item => <button type="button" key={item.key} aria-pressed={filter === item.key} onClick={() => { setFilter(item.key); setFormat(""); }}>{item.label}</button>)}
      </div>
      {available.length > 0 && <label className="format-control"><span className="sr-only">Project category</span>
        <select value={format} onChange={event => setFormat(event.target.value)}>
          <option value="">All categories</option>
          {available.map(category => <option key={category}>{category}</option>)}
        </select>
      </label>}
    </div>
    {!filtered.length && <p className="empty-public" role="status">No {filter === "personal" ? "personal projects" : filter === "group" ? "group projects" : "projects"} have been published here yet.</p>}
    <div className="work-grid">
      {filtered.map(entry => <article key={entry.id} className="project-card">
        <a className="project-link" href={`/entry/${entry.id}`}>
          <ProjectMedia cover={entry.cover} />
          <div className="project-caption">
            <p className="project-category">{entry.category || kinds[entry.kind]}</p>
            <h3>{entry.title}</h3>
            {entry.summary && <p className="project-summary">{entry.summary}</p>}
          </div>
        </a>
      </article>)}
    </div>
  </>;
}
