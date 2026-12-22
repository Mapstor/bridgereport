/** The site's search box: a plain form, so it works before any script has loaded. */
export default function SearchBox({ id = 'site-search', value = '', label = 'Bridge, city, state, river or ZIP code' }: { id?: string; value?: string; label?: string }) {
  return (
    <form action="/search" method="get" role="search" className="flex max-w-[640px] flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor={id} className="mb-1 block text-[15px] text-ink-2">{label}</label>
        <input id={id} name="q" type="search" defaultValue={value} required minLength={2} maxLength={80} autoComplete="off" enterKeyHint="search" className="min-h-[52px] w-full appearance-none rounded-none border-2 border-ink bg-white px-3 text-[18px] text-ink" />
      </div>
      <button type="submit" className="min-h-[52px] border-2 border-ink bg-ink px-6 font-cond text-xl font-bold text-white hover:border-pencil hover:bg-pencil">Search</button>
    </form>
  );
}
