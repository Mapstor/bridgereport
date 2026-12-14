interface DataSourceFooterProps {
  generatedAt?: string;
}

export default function DataSourceFooter({ generatedAt }: DataSourceFooterProps) {
  return (
    <section className="bg-[#f5f7f9] border-t border-rule py-8">
      <div className="max-w-[1180px] mx-auto px-6">
        <div className="text-[15px] text-ink-2 space-y-3">
          <p>
            <strong>Data source:</strong> Federal Highway Administration (FHWA){' '}
            <a
              href="https://www.fhwa.dot.gov/bridge/nbi/ascii2024.cfm"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil"
            >
              National Bridge Inventory 2024
            </a>
          </p>

          <div className="space-y-2 text-ink-2">
            <p>
              Bridge inspection data is typically updated every 24 months. Conditions may have changed since the last inspection.
            </p>
            <p>
              &ldquo;Structurally deficient&rdquo; does not mean a bridge is unsafe or likely to collapse.
              It indicates that one or more key structural elements are in poor or worse condition.
              Bridges are inspected regularly and may have load restrictions in place.
            </p>
            <p>
              This data is for informational purposes only and should not be used for route clearance or vehicle weight decisions.
            </p>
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
