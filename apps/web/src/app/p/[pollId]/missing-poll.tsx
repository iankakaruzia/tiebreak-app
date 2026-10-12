import { NotFoundScreen } from "@/components/not-found-screen";
import { useDocumentTitle } from "@/lib/use-document-title";

export function MissingPoll() {
  useDocumentTitle("Poll not found · Tiebreak");

  return (
    <NotFoundScreen
      heading="This poll isn’t here."
      body="It may have been deleted or the link is wrong. Worth checking the chat for a newer one — links get pasted twice."
      note="Settled polls stay up for 30 days after they close, then they’re removed."
    />
  );
}
