import { notFound } from "next/navigation";

// Unmatched addresses only reach the localised not-found page through a route that calls it.
export default function UnknownPage() {
  notFound();
}
