import { SITE } from '@/lib/urls';

// a search field for other sites: a town or ZIP code opens the finder here in a new tab
export default function FindEmbed() {
  return (
    <div data-embed className="max-w-[480px] border-2 border-ink bg-white p-4 text-ink">
      <form action={`${SITE}/search`} method="get" target="_blank" role="search" className="grid gap-3">
        <h1 className="m-0 font-cond text-[26px] font-bold leading-tight">
          <label htmlFor="q">Which bridges are near you, and what shape are they in?</label>
        </h1>
        <div className="flex gap-2">
          <input id="q" name="q" type="search" required minLength={2} maxLength={80} autoComplete="off" placeholder="Town or ZIP code" className="min-h-[48px] w-full min-w-0 appearance-none rounded-none border-2 border-ink bg-white px-3 text-[17px] text-ink" />
          <button type="submit" className="min-h-[48px] shrink-0 bg-ink px-5 text-[17px] font-bold text-white">
            Search
          </button>
        </div>
      </form>
      <p className="m-0 mt-3 text-[14px] text-ink-2">
        National Bridge Inventory 2025, from{' '}
        <a href={`${SITE}/bridges-near-me`} target="_blank" rel="noopener" className="underline decoration-1 underline-offset-2">
          BridgeReport.org
        </a>
      </p>
    </div>
  );
}
