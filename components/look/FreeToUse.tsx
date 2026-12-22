/** The owner's word of 2026-12-22: teachers and other sites may use the drawings and link back. The
 *  terms leave it to them how to mark the link: Google counts a link that terms demand without that
 *  choice as link spam. */
export default function FreeToUse({ what = 'this drawing' }: { what?: string }) {
  return (
    <>
      You may use {what} in class and in print, and on your site with a link to this page (
      <a href="/terms#drawings" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">the terms</a>).
    </>
  );
}
