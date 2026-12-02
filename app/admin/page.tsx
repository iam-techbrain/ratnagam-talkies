import type { Metadata } from "next";
import { Brand } from "../../components/portfolio-shell";
import { readAdminSession } from "../../lib/portfolio-admin";
import { getFreshCustomContent, listEntries } from "../../lib/portfolio-data";
import AdminEditor from "./admin-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Studio Admin", robots: { index: false, follow: false } };

const notices: Record<string, string> = {
  invalid: "The username or password is incorrect.",
  locked: "Too many attempts. Try again in five minutes.",
  setup: "Set an 8–128 character ADMIN_PASSWORD (or PORTFOLIO_STARTER_PASSWORD) in your deployment settings.",
  signin: "Sign in again to continue.",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ panel?: string; notice?: string }> }) {
  const [session, query] = await Promise.all([readAdminSession(), searchParams]);
  const notice = typeof query.notice === "string" && Object.hasOwn(notices, query.notice) ? notices[query.notice] : "";
  if (!session) {
    return <main className="wrap restricted admin-signin">
      <Brand />
      <h1>Studio Admin</h1>
      <p>Sign in to manage the website.</p>
      {notice && <p className="admin-feedback form-error" role="alert">{notice}</p>}
      <form className="admin-form" action="/api/admin/auth" method="post">
        <fieldset>
          <input type="hidden" name="action" value="login" />
          <label>Username <input name="username" autoComplete="username" required maxLength={32} /></label>
          <label>Password <input type="password" name="password" autoComplete="current-password" required maxLength={128} /></label>
          <button className="button solid" type="submit">Sign In</button>
        </fieldset>
      </form>
      <a className="text-link" href="/">Back to the website</a>
    </main>;
  }

  const requested = query.panel;
  const panel = requested === "blogs" || requested === "services" || requested === "profiles" || requested === "projects" ? requested : "dashboard";
  const [allEntries, content] = await Promise.all([
    panel === "blogs" || panel === "projects" ? listEntries(true) : [],
    getFreshCustomContent(),
  ]);
  const entries = allEntries.filter(entry => (entry.kind === "blog") === (panel === "blogs"));
  return <AdminEditor panel={panel} entries={entries} content={content} />;
}
