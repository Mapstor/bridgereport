interface DataSourceFooterProps {
  generatedAt?: string;
  /** NBI release the page reads; the national lists built from the full inventory use 2025 */
  release?: 2024 | 2025;
}

export default function DataSourceFooter({ generatedAt, release = 2024 }: DataSourceFooterProps) {
  return (
    <section className="bg-[#f5f7f9] border-t border-rule py-8">
      <div className="max-w-[1180px] mx-auto px-6">
        <div className="text-[15px] text-ink-2 space-y-3">
          <p>
            <strong>Data source:</strong> Federal Highway Administration (FHWA){' '}
            <a
              href={`https://www.fhwa.dot.gov/bridge/nbi/ascii${release}.cfm`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil"
            >
              National Bridge Inventory {release}
            </a>
            {release === 2025 && ', as published by the Bureau of Transportation Statistics'}
          </p>

          <div className="space-y-2 text-ink-2">
            <p>Most bridges are inspected at least every 24 months, so a bridge may have changed since its last inspection.</p>
            <p>
              &ldquo;Poor&rdquo; and &ldquo;structurally deficient&rdquo; mean that the deck, superstructure, substructure or culvert is rated 4 or lower. They
              do not by themselves mean a bridge is unsafe: one that cannot carry legal loads must be load-posted or closed.
            </p>
            <p>This data is for information only. Do not use it for route clearance or vehicle weight decisions.</p>
          </div>

          {generatedAt && (
            <p className="text-xs text-ink-3 pt-2">
              Data processed: {new Date(generatedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
