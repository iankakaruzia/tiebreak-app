import type { Metadata } from "next";

import { NotFoundScreen } from "@/components/not-found-screen";

export const metadata: Metadata = {
  title: "Page not found · Tiebreak",
};

export default function NotFound() {
  return (
    <NotFoundScreen
      heading="This page isn’t here."
      body="The link may be wrong or the page may have moved."
    />
  );
}
