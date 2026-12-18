import { NotFoundContent } from "@/components/layout/NotFoundContent";

/**
 * 404 for public pages that call notFound() (switched-off page, unknown course
 * or event). The (public) layout already adds the header and footer; the root
 * not-found.tsx would add a second header on top of the first.
 */
export default function PublicNotFound() {
  return <NotFoundContent />;
}
