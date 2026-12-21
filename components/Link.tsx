import NextLink from 'next/link';
import type { ComponentProps } from 'react';

// Links without viewport prefetch. The tables and lists here hold hundreds of links to
// server-rendered record pages; prefetching each one as it scrolls into view cost a function
// call per link and handed crawlers thousands of ?_rsc= URLs.
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
