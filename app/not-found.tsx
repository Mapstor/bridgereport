import type { Metadata } from 'next';
import Link from '@/components/Link';
import PlaceBox from '@/components/near/PlaceBox';
import { PageHead } from '@/components/look/Sheet';

export const metadata: Metadata = { title: { absolute: 'Page not found | BridgeReport.org' }, robots: { index: false } };

export default function NotFound() {
  return (
    <PageHead
      crumbs={[{ label: 'Home', href: '/' }, { label: 'Not found' }]}
      title={<>There is no page at this address.</>}
      lede={<p className="m-0">It may have moved, or the link may be mistyped. These pages cover every state and the inventory&apos;s records.</p>}
    >
      <PlaceBox />
      <p className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-lg">
        <Link href="/" className="underline decoration-1 underline-offset-2 hover:text-pencil">Home</Link>
        <Link href="/rankings" className="underline decoration-1 underline-offset-2 hover:text-pencil">States ranked</Link>
        <Link href="/bridges-near-me" className="underline decoration-1 underline-offset-2 hover:text-pencil">Bridges near me</Link>
        <Link href="/longest-bridges" className="underline decoration-1 underline-offset-2 hover:text-pencil">Longest bridges</Link>
      </p>
    </PageHead>
  );
}
