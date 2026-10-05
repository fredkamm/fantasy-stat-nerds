import { SESSION_TTL_DAYS } from "../../../shared/api/account";
import { LegalPage } from "./LegalPage";

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="October 5, 2026">
      <section>
        <h2>What we collect</h2>
        <ul className="mt-2">
          <li>
            Your email address, used only to send sign-in codes. Those emails are sent by
            Cloudflare.
          </li>
          <li>
            Your linked Sleeper username, Sleeper user ID, and avatar, used to find your
            leagues.
          </li>
          <li>
            One sign-in cookie (<code>fsn_session</code>, HttpOnly, about{" "}
            {SESSION_TTL_DAYS} days) that keeps you signed in. It is strictly necessary.
            There are no ad or analytics cookies.
          </li>
          <li>
            Your IP address and a hash of your email for about 1 hour, for sign-in rate
            limiting.
          </li>
          <li>Standard Cloudflare request logs.</li>
        </ul>
      </section>
      <section>
        <h2>What we don&apos;t collect</h2>
        <p className="mt-2">
          We do not collect passwords (there are none) or Sleeper credentials. We do not
          collect payment data while paid plans are off.
        </p>
      </section>
      <section>
        <h2>Sleeper data</h2>
        <p className="mt-2">
          League data is read live from Sleeper&apos;s public API and is not stored as a
          history database.
        </p>
      </section>
      <section>
        <h2>Retention and deletion</h2>
        <p className="mt-2">
          Email{" "}
          <a
            href="mailto:support@fantasystatnerds.com"
            className="text-(--accent) underline"
          >
            support@fantasystatnerds.com
          </a>{" "}
          to delete your account. Deletion removes your email, sessions, and Sleeper link.
        </p>
      </section>
      <section>
        <h2>Processors</h2>
        <p className="mt-2">
          Cloudflare hosts the site, stores the database, and sends sign-in email.
        </p>
      </section>
      <section>
        <h2>Children</h2>
        <p className="mt-2">This site is not for children under 13.</p>
      </section>
      <section>
        <h2>Changes and contact</h2>
        {/* prettier-ignore */}
        <p className="mt-2">
          We may update this policy. The date at the top is the current version. Contact:{" "}
          <a href="mailto:support@fantasystatnerds.com" className="text-(--accent) underline">support@fantasystatnerds.com</a>.
        </p>
      </section>
    </LegalPage>
  );
}
