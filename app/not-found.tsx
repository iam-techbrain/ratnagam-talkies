import { SiteFooter, SiteHeader } from "../components/portfolio-shell";

export default function NotFound() {
  return <><SiteHeader /><main className="wrap entry-main"><p className="eyebrow">Page unavailable</p><h1>Page not found</h1><p className="entry-summary">This page may have moved or been unpublished.</p><a className="button solid" href="/">Back to the Studio</a></main><SiteFooter /></>;
}
