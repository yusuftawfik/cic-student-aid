import { CourseSkeleton } from "@/components/CourseSkeleton";

// The owner's pages are built fresh on every visit (they check who is asking), so a tap can wait
// a moment. This shows at once while the page is built.
export default function Loading() {
  return <CourseSkeleton />;
}
