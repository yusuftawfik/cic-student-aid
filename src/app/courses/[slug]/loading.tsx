import { CourseSkeleton } from "@/components/CourseSkeleton";

// Next shows this straight away when a course is tapped, until the real page is ready.
export default function Loading() {
  return <CourseSkeleton />;
}
