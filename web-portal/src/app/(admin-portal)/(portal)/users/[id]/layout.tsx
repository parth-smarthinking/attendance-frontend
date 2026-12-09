import { Suspense } from "react";

/** The page reads ?created=1 (useSearchParams), which needs a Suspense boundary. */
export default function UserLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
