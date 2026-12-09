import { Suspense } from "react";

/** The edit page reads ?created=1 (useSearchParams), which needs a Suspense boundary. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
