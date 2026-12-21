import Link from '@/components/Link';
import { PageHead } from '@/components/look/Sheet';

export default function BridgeNotFound() {
  return (
    <PageHead
      crumbs={[{ label: 'Home', href: '/' }, { label: 'Bridge not found' }]}
      title={<>This site has no record page for that bridge.</>}
      lede={
        <p className="m-0">
          Record pages cover every bridge rated poor, every bridge of 500 feet or longer, covered bridges, and the ones on our lists or known by
          name: about 73,700 of the 624,193 in the inventory. All of them are on the state maps and in Bridges Near Me.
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
