import PageSkeleton from "./skeletons/page-skeleton";

/**
 * Shown while a page streams in, for every route (the root layout's Suspense boundary is the only
 * one): placeholders in the layout of the page being opened, so nothing moves when it arrives.
 */
export default function Loading() {
  return <PageSkeleton />;
}
