// Cards for other sites, shown in an iframe. The site's header and footer are hidden around them
// by the [data-embed] rule in globals.css.
export const metadata = {
  robots: { index: false, follow: true },
};

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
