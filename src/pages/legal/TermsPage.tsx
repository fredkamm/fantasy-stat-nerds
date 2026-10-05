import { LegalPage } from "./LegalPage";

export function TermsPage() {
  return (
    <LegalPage title="Terms" updated="October 5, 2026">
      <section>
        <h2>Who we are</h2>
        {/* prettier-ignore */}
        <p className="mt-2">
          Fantasy Stat Nerds is a site for looking up Sleeper fantasy football league history and using lineup, injury, waiver, gameday, and playoff tools. Contact:{" "}
          <a href="mailto:support@fantasystatnerds.com" className="text-(--accent) underline">support@fantasystatnerds.com</a>.
        </p>
      </section>
      <section>
        <h2>The service</h2>
        <p className="mt-2">
          League history is free to browse without an account. The tools are free after
          you sign in and link a Sleeper account.
        </p>
      </section>
      <section>
        <h2>Sleeper</h2>
        <p className="mt-2">
          Fantasy Stat Nerds is not affiliated with or endorsed by Sleeper.
        </p>
      </section>
      <section>
        <h2>Data and warranty</h2>
        <p className="mt-2">
          League and player data comes from Sleeper&apos;s public API and may be wrong or
          late. There is no warranty. Use the site at your own risk.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p className="mt-2">
          Do not scrape the site or abuse it. Rate limits apply to sign-in and to API
          requests.
        </p>
      </section>
      <section>
        <h2>Accounts</h2>
        <p className="mt-2">
          One account per email address. We may suspend an account that is used to abuse
          the service.
        </p>
      </section>
      <section>
        <h2>Paid plans</h2>
        <p className="mt-2">Paid plans are not offered yet.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p className="mt-2">
          We may change these terms. The updated date at the top of this page is the
          current version. Continuing to use the site after a change means you accept the
          new terms.
        </p>
      </section>
      <section>
        <h2>Governing law</h2>
        <p className="mt-2">These terms are governed by the laws of Pennsylvania.</p>
      </section>
    </LegalPage>
  );
}
