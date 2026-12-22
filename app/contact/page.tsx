import type { Metadata } from 'next';
import { PageHead, Band, TextLink } from '@/components/look/Sheet';
import { pageMeta } from '@/lib/page-meta';
import { PIC } from '@/lib/pictures';
import { breadcrumbs, webPage } from '@/lib/schema';

const URL = 'https://www.bridgereport.org/contact';

const title = 'Contact BridgeReport.org';
const description = 'Email BridgeReport.org about a data error, a broken page, press or a research question.';

export const metadata: Metadata = pageMeta({ title, description, url: URL });

export default function ContactPage() {
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Contact' }];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': [webPage({ url: URL, name: title, description, picture: PIC.us, type: 'ContactPage' }), breadcrumbs(crumbs, URL)] }) }} />
      <PageHead
        crumbs={crumbs}
        title={
          <>
            Write to <a href="mailto:info@bridgereport.org" className="underline decoration-2 underline-offset-4 hover:text-pencil">info@bridgereport.org</a>.
          </>
        }
        lede={<p className="m-0">For data errors, broken pages, press and research questions.</p>}
      />
      <Band title="What helps">
        <ul className="m-0 flex max-w-[860px] list-disc flex-col gap-2 pl-6 text-lg leading-relaxed text-ink-2">
          <li>For a data error: the page address, the figure and what you expected. If you have a source, include it.</li>
          <li>For a broken page: the address, your browser and device.</li>
          <li>For press or research: your deadline and the question.</li>
        </ul>
      </Band>
      <Band title="What we can't help with">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            BridgeReport.org is independent and not a government agency. To report a bridge in danger, call 911. For inspections, closures or repairs, contact
            the state department of transportation or the bridge owner named on the bridge&apos;s page.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/about">About</TextLink>
            <TextLink href="/methodology">Methodology</TextLink>
            <TextLink href="/privacy">Privacy</TextLink>
          </p>
        </div>
      </Band>
    </>
  );
}
