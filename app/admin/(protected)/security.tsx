import Link from "next/link";
import { ShieldCheck, KeyRound, Clock, LockKeyhole } from "lucide-react";
import { requireAdmin } from "@/lib/security";
import { collection } from "@/lib/db";
import { ActionForm } from "@/lib/form-ui";
import { changePassword } from "../actions";

export async function Security() {
  const actor = await requireAdmin();
  const now = new Date();
  const active = await (
    await collection("sessions")
  ).countDocuments({
    email: actor,
    expiresAt: { $gt: now },
    lastSeenAt: { $gt: new Date(now.getTime() - 30 * 60_000) },
  });
  return (
    <>
      <div className="admin-welcome">
        <div>
          <p className="admin-eyebrow">TECH 07 / ACCOUNT PROTECTION</p>
          <h1>Security</h1>
          <p>Manage your administrator password and review security activity.</p>
        </div>
        <ShieldCheck size={44} />
      </div>
      <section className="stats" aria-label="Session limits">
        <div>
          <Clock size={20} />
          <strong>30 min</strong>
          <span>Idle session limit</span>
        </div>
        <div>
          <LockKeyhole size={20} />
          <strong>8 hours</strong>
          <span>Maximum session lifetime</span>
        </div>
        <div>
          <ShieldCheck size={20} />
          <strong>{active}</strong>
          <span>Recent unexpired session records</span>
        </div>
      </section>
      <section className="admin-panel">
        <div className="panel-heading">
          <h2>
            <KeyRound size={20} /> Change password
          </h2>
        </div>
        <p className="muted">
          Use a unique password of at least 15 characters. Changing your password invalidates all
          existing sessions, including this one.
        </p>
        <ActionForm
          action={changePassword}
          label="Change password and sign out"
          className="stack"
          confirm="Change your password and sign out all sessions?"
        >
          <label>
            Current password
            <input
              type="password"
              name="current"
              autoComplete="current-password"
              required
              maxLength={256}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              name="next"
              autoComplete="new-password"
              required
              minLength={15}
              maxLength={256}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              name="confirm"
              autoComplete="new-password"
              required
              minLength={15}
              maxLength={256}
            />
          </label>
        </ActionForm>
      </section>
      <section className="admin-panel">
        <h2>Security activity</h2>
        <p>
          Sign-ins, failed sign-ins, password changes, exports and private repair image access are
          recorded in the activity log. Automated alerts must be configured in production.
        </p>
        <Link href="/admin/activity" className="button outline small">
          View activity log
        </Link>
      </section>
    </>
  );
}
