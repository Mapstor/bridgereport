/** A city or ZIP code typed here opens the finder on /bridges-near-me with the place filled in.
 *  A plain form: it works before any script has loaded. */
export default function PlaceBox({ id = 'place-box' }: { id?: string }) {
  return (
    <form action="/bridges-near-me" method="get" role="search" className="flex max-w-[640px] flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor={id} className="mb-1 block text-[15px] text-ink-2">
          Bridges near a city or ZIP code
        </label>
        <input id={id} name="place" type="text" required minLength={2} autoComplete="off" enterKeyHint="search" className="min-h-[52px] w-full border-2 border-ink bg-white px-3 text-[18px] text-ink" />
      </div>
      <button type="submit" className="min-h-[52px] border-2 border-ink bg-ink px-6 font-cond text-xl font-bold text-white hover:border-pencil hover:bg-pencil">
        Find bridges
      </button>
    </form>
  );
}
