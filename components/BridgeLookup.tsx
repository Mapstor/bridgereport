'use client';

import { useState } from 'react';

// Pick a state, type anything that identifies the bridge: the state page's search does the rest.
export default function BridgeLookup({ states }: { states: [string, string][] }) {
  const [st, setSt] = useState('');
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  return (
    <form
      role="search"
      action="/find"
      method="get"
      onSubmit={(e) => {
        e.preventDefault();
        if (!st) return setNote('Choose the state the bridge is in.');
        window.location.href = `/state/${st.toLowerCase()}${q.trim() ? `?find=${encodeURIComponent(q.trim())}` : ''}#find`;
      }}
      className="flex max-w-[960px] flex-col gap-3 md:flex-row md:items-end"
    >
      <label className="flex flex-col gap-1 text-[15px] text-ink-2 md:w-[230px]">
        State
        <select name="state" value={st} onChange={(e) => (setSt(e.target.value), setNote(''))} className="min-h-[52px] border-2 border-ink bg-white px-3 text-[18px] text-ink">
          <option value="">Choose a state</option>
          {states.map(([ab, name]) => (
            <option key={ab} value={ab}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-1 flex-col gap-1 text-[15px] text-ink-2">
        Road, water, bridge name or structure number
        <input type="text" name="find" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" className="min-h-[52px] border-2 border-ink bg-white px-3 text-[18px] text-ink" />
      </label>
      <button type="submit" className="min-h-[52px] border-2 border-ink bg-ink px-6 font-cond text-xl font-bold text-white hover:border-pencil hover:bg-pencil">
        Look up
      </button>
      {note && (
        <p className="m-0 self-center text-[17px] font-semibold text-pencil" role="alert">
          {note}
        </p>
      )}
    </form>
  );
}
