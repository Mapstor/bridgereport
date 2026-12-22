import HundredBridges from '@/components/look/HundredBridges';
import { hundredFacts } from '@/lib/hundred';
import { SITE } from '@/lib/urls';

// "If America had 100 bridges" for other sites; the code is on /us-bridge-statistics
export default function HundredEmbed() {
  const { facts: all, year } = hundredFacts();
  // five of the seven, so that the card is about as high on a phone as on a wide page
  const facts = all.filter((f) => ['poor', 'old', 'water', 'short', 'limit'].includes(f.key));
  return (
    <div data-embed className="max-w-[480px] border-2 border-ink bg-white p-4 text-ink">
      <h1 className="m-0 mb-3 font-cond text-[26px] font-bold leading-tight">If America had 100 bridges</h1>
      <HundredBridges facts={facts} label="Of 100 American bridges" />
      <p className="m-0 mt-3 text-[14px] text-ink-2">
        National Bridge Inventory {year}, from{' '}
        <a href={`${SITE}/us-bridge-statistics`} target="_blank" rel="noopener" className="underline decoration-1 underline-offset-2">
          BridgeReport.org
        </a>
      </p>
    </div>
  );
}
