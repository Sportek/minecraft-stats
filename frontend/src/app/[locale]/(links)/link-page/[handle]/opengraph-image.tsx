import { getLinkPage } from "@/http/link-page";
import { creatorImage } from "@/lib/og/creator";
import { OG_SIZE } from "@/lib/og/image";
import { notFound } from "next/navigation";

export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export default async function OpenGraphImage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const page = await getLinkPage(handle);
  if (!page) notFound();

  return creatorImage(page);
}
