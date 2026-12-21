import Link from '@/components/Link';
import { PageHead } from '@/components/look/Sheet';

export default function BridgeNotFound() {
  return (
    <PageHead
      crumbs={[{ label: 'Home', href: '/' }, { label: 'Bridge not found' }]}
      title={<>This site has no record page for that bridge.</>}
      lede={
        <p className="m-0">
          Full records are published for bridges about 500 feet and longer and for bridges on our lists. Find others by place on their state&apos;s page or with
          Bridges Near Me.
        </p>
      }
    >
      <p className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-lg">
        <Link href="/bridges-near-me" className="underline decoration-1 underline-offset-2 hover:text-pencil">Bridges near me</Link>
        <Link href="/rankings" className="underline decoration-1 underline-offset-2 hover:text-pencil">All states</Link>
        <Link href="/" className="underline decoration-1 underline-offset-2 hover:text-pencil">Home</Link>
      </p>
    </PageHead>
  );
}
