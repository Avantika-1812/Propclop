import React from 'react';
import { Logo } from '../components/shared/Logo';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { COMPANY, LEGAL_REVIEWED } from '../lib/company';
import { SiteFooter } from '../components/Layout/SiteFooter';

function LegalLayout({ title, children }: { title: string; children: React.ReactNode }) {
  useDocumentTitle(title);
  return (
    <div className="min-h-screen bg-white">
      <header className="max-w-3xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link to="/privacy" className="text-gray-600 hover:text-gray-900">Privacy</Link>
          <Link to="/terms" className="text-gray-600 hover:text-gray-900">Terms</Link>
        </nav>
      </header>
      <main id="main" className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {!LEGAL_REVIEWED && (
          <p className="text-sm bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-md px-4 py-3 mb-8">
            Draft — this page is being finalised and reviewed. Contact details may change before launch.
          </p>
        )}
        <h1 className="font-serif text-4xl font-medium text-gray-900 mb-2">{title}</h1>
        <p className="text-sm text-gray-400 mb-10">Last updated {COMPANY.lastUpdated}</p>
        <div className="legal space-y-8 text-gray-700 leading-relaxed">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-semibold text-gray-900 text-lg mb-2">{heading}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

export function PrivacyPage() {
  const g = COMPANY.grievanceOfficer;
  return (
    <LegalLayout title="Privacy Policy">
      <p>
        This policy explains what personal data {COMPANY.brand} collects, why, who it is shared with, and the rights you have over it
        under India's Digital Personal Data Protection Act, 2023 (DPDP Act). {COMPANY.legalName} is the data fiduciary for the data described here.
      </p>

      <Section heading="What we collect">
        <List items={[
          <><strong>Account details</strong> — your name, email, phone number, business name (for brokers) and the account type you choose.</>,
          <><strong>Inquiries</strong> — when you ask about a home, the name, phone number, optional email and message you enter, and the listing you asked about.</>,
          <><strong>Listings</strong> — property details and photos you upload, and verification notes our team adds.</>,
          <><strong>Broker workspace data</strong> — contacts, deals, payments, team members and documents a broker stores in their own workspace.</>,
          <><strong>Payments</strong> — plan and boost purchases. Card, UPI and bank details are handled by our payment processor (Razorpay); we never see or store them.</>,
          <><strong>Technical data</strong> — basic logs needed to keep the service secure and working.</>,
        ]} />
      </Section>

      <Section heading="Why we use it">
        <List items={[
          'To run your account and show you the right tools for your role.',
          'To pass your inquiry to the right person: for homes listed directly by owners, inquiries come to the propclop team, who contact you; for broker listings, you contact the broker directly.',
          'To verify listings before they appear publicly.',
          'To process subscriptions and listing boosts.',
          'To prevent spam, fraud and abuse, and to meet legal obligations.',
        ]} />
        <p>We do not sell your personal data, and we do not use it for advertising by third parties.</p>
      </Section>

      <Section heading="Who can see what">
        <List items={[
          'Inquiries on owner listings are visible to the propclop team only. Owners see how many inquiries their home received, not who sent them.',
          "Owners' contact details are never shown publicly.",
          "A broker's name, business name and phone number are shown on their public listings and profile so buyers can reach them.",
          "A broker's workspace data (contacts, deals, documents) is visible only to that broker's account.",
        ]} />
      </Section>

      <Section heading="Service providers">
        <p>We use a small number of processors who handle data on our behalf, under contract, only to provide the service:</p>
        <List items={[
          'Supabase — database, authentication and file storage.',
          'Vercel — website hosting.',
          'Razorpay — payments.',
        ]} />
        <p>Some of these providers may process data outside India, in line with the DPDP Act and any restrictions notified by the Government of India.</p>
      </Section>

      <Section heading="How long we keep it">
        <p>
          We keep account data while your account is active. Inquiries are kept for as long as needed to follow up and for our records of
          the listing, and are deleted or anonymised when no longer needed. Payment records are kept for the period required by tax law.
        </p>
      </Section>

      <Section heading="Your rights">
        <p>Under the DPDP Act you can:</p>
        <List items={[
          'Ask for a summary of the personal data we hold about you and how it is used.',
          'Ask us to correct, complete or update it.',
          'Withdraw consent and ask us to erase your data, unless we must keep it by law.',
          'Nominate someone to exercise these rights on your behalf.',
          'Raise a grievance with us, and if unresolved, with the Data Protection Board of India.',
        ]} />
        <p>To exercise any of these rights, email <a className="underline" href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.</p>
      </Section>

      <Section heading="Children">
        <p>Propclop is meant for adults. We do not knowingly collect personal data from anyone under 18.</p>
      </Section>

      <Section heading="Grievance Officer">
        <p>
          {g.name}<br />
          Email: <a className="underline" href={`mailto:${g.email}`}>{g.email}</a><br />
          {COMPANY.registeredAddress}
        </p>
        <p>We will acknowledge and respond to grievances within the timelines set under the DPDP Act and its rules.</p>
      </Section>

      <Section heading="Changes">
        <p>If we make material changes to this policy we will update the date above and, where appropriate, notify you in the app.</p>
      </Section>
    </LegalLayout>
  );
}

export function TermsPage() {
  return (
    <LegalLayout title="Terms of Use">
      <p>
        These terms govern your use of {COMPANY.brand}, operated by {COMPANY.legalName}. By creating an account or using the site you agree to them.
      </p>

      <Section heading="What propclop is">
        <p>
          propclop is an online marketplace where verified brokers and property owners list homes for sale or rent, and where buyers and
          renters can find them. Brokers also get a workspace to manage their contacts, deals and listings.
        </p>
        <p>
          For homes listed directly by their owners, propclop handles buyer inquiries on the owner's behalf and helps the sale or rental move forward.
          For broker listings, the broker is responsible for the listing and for dealing with buyers.
        </p>
      </Section>

      <Section heading="What verification means">
        <p>
          Before a listing goes live, our team reviews it for completeness and obvious problems. Verification is a reasonable check, not a guarantee
          of title, ownership, legal approvals, condition or price. Before paying any money, buyers and renters should inspect the property, check documents
          (including RERA registration where applicable) and take independent legal advice.
        </p>
      </Section>

      <Section heading="Your account">
        <List items={[
          'You must be 18 or older and give accurate information, including the account type that describes you.',
          'Keep your password secure. You are responsible for activity on your account.',
          'Brokers must hold any registration required by law in the states where they operate, including RERA registration where applicable.',
        ]} />
      </Section>

      <Section heading="Listings">
        <List items={[
          'Only list properties you own or are authorised to market.',
          'Listing details, prices and photos must be accurate and must not mislead.',
          'Mark a listing sold or rented, or hide it, once it is no longer available.',
          'Material edits to a verified listing send it back for review.',
          'We may decline, hide or remove listings that break these terms.',
        ]} />
      </Section>

      <Section heading="Acceptable use">
        <p>Don't use propclop to send spam, harvest other users' details, impersonate anyone, upload unlawful content, or interfere with the service's security.</p>
      </Section>

      <Section heading="Plans, boosts and payments">
        <List items={[
          'Broker plans are billed monthly in advance; plan limits are shown on the pricing page.',
          'A listing boost features one live, verified listing for 14 days from payment.',
          'Payments are processed by Razorpay. Prices are in Indian rupees; the amount you pay is shown before you confirm.',
          `If a payment fails to activate what you paid for, contact ${COMPANY.supportEmail} and we will fix it or refund you.`,
        ]} />
      </Section>

      <Section heading="Liability">
        <p>
          propclop is not a party to the sale or rental agreement between buyer and seller and is not responsible for the property itself.
          To the extent permitted by law, our total liability to you for any claim is limited to the amount you paid us in the 12 months before the claim.
        </p>
      </Section>

      <Section heading="Ending your use">
        <p>You can stop using propclop at any time and ask us to delete your account. We may suspend accounts that break these terms.</p>
      </Section>

      <Section heading="Law and disputes">
        <p>These terms are governed by the laws of India. Courts in {COMPANY.jurisdictionCity} have jurisdiction over any dispute.</p>
      </Section>

      <Section heading="Contact">
        <p>Questions about these terms: <a className="underline" href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.</p>
      </Section>
    </LegalLayout>
  );
}
