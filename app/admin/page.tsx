import type { Metadata } from "next";
import { Brand } from "../../components/portfolio-shell";
import { readAdminSession } from "../../lib/portfolio-admin";
import { getCustomContent, listEntries } from "../../lib/portfolio-data";
import AdminEditor from "./admin-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Studio Admin", robots: { index: false, follow: false } };

const notices: Record<string, string> = {
  invalid: "The username or password is incorrect.",
  locked: "Too many attempts. Try again in five minutes.",
  setup: "Set a 12–128 character starter password in your deployment settings.",
  signin: "Sign in again to continue.",
  current: "The current password is incorrect.",
  length: "Choose a different password with 12–128 characters.",
  mismatch: "The new passwords must match.",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ panel?: string; notice?: string }> }) {
  const [session, query] = await Promise.all([readAdminSession(), searchParams]);
  const notice = typeof query.notice === "string" && Object.hasOwn(notices, query.notice) ? notices[query.notice] : "";
  const changing = session && (session.account.mustChange || query.panel === "password");
  if (!session || changing) {
    return <main className="wrap restricted admin-signin">
      <Brand />
      <h1>{changing ? "Change Password" : "Studio Admin"}</h1>
      <p>{changing ? (session.account.mustChange ? "Choose a new password to finish setting up Studio Admin." : "Enter your current password and choose a new one.") : "Sign in to manage the website."}</p>
      {notice && <p className="admin-feedback form-error" role="alert">{notice}</p>}
      <form className="admin-form" action="/api/admin/auth" method="post">
        <fieldset>
          <input type="hidden" name="action" value={changing ? "password" : "login"} />
          {changing ? <>
            <label>Current password <input type="password" name="current" autoComplete="current-password" required maxLength={128} /></label>
            <label>New password <input type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
            <label>Confirm new password <input type="password" name="confirm" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
          </> : <>
            <label>Username <input name="username" autoComplete="username" required maxLength={32} /></label>
            <label>Password <input type="password" name="password" autoComplete="current-password" required maxLength={128} /></label>
          </>}
          <button className="button solid" type="submit">{changing ? "Save Password" : "Sign In"}</button>
        </fieldset>
      </form>
      {changing && !session.account.mustChange && <a className="text-link" href="/admin">Back to Studio Admin</a>}
      {changing && session.account.mustChange && <form action="/api/admin/auth" method="post"><button type="submit" name="action" value="logout" className="button outline signout-link">Sign Out</button></form>}
      {!changing && <a className="text-link" href="/">Back to the website</a>}
    </main>;
  }

  const requested = query.panel;
  const panel = requested === "blogs" || requested === "services" || requested === "profiles" || requested === "projects" ? requested : "dashboard";
  const [allEntries, content] = await Promise.all([
    panel === "blogs" || panel === "projects" ? listEntries(true) : [],
    getCustomContent(),
  ]);
  const entries = allEntries.filter(entry => (entry.kind === "blog") === (panel === "blogs"));
  return <AdminEditor panel={panel} entries={entries} content={content} passwordChanged={query.notice === "changed"} />;
}
