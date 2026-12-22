'use client';

import { useRef, useState } from 'react';

// The code of a card for other sites. Without script the field still opens and can be selected.
export default function CopyCode({ code, label }: { code: string; label: string }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [said, setSaid] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setSaid('Copied');
    } catch {
      field.current?.select();
      setSaid('Selected: copy it with your keyboard or the menu');
    }
  };
  return (
    <div className="mt-3 grid max-w-[640px] gap-3">
      <textarea ref={field} readOnly rows={5} value={code} aria-label={label} onFocus={(e) => e.currentTarget.select()} className="w-full resize-y rounded-none border-2 border-ink bg-white p-3 font-data text-[14px] leading-snug text-ink" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={copy} className="min-h-[48px] bg-ink px-5 text-[17px] font-bold text-white">
          Copy the code
        </button>
        <span role="status" className="text-[16px] text-ink-2">
          {said}
        </span>
      </div>
    </div>
  );
}
