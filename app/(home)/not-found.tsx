/**
 * Never shown: the homepage calls no notFound(), and an unknown address gets app/not-found.tsx. A
 * route group at the root without this file gets a copy of that whole page from Next.js, which adds
 * it to the homepage's HTML once more and to every link to the homepage, with that page's scripts.
 */
export default function NotFound() {
  return null;
}
