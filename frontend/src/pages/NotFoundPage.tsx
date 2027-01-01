import { Link } from "react-router-dom";
import { EmptyState, PageHeader } from "../components/ui";

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState
        title="There is nothing at this address"
        text="The link may be old, or the record was deleted."
      >
        <Link to="/" className="text-link">
          Go to your workspace
        </Link>
      </EmptyState>
    </>
  );
}
