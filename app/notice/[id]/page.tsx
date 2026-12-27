import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { database } from "@/db";
import { publications } from "@/db/schema";
import { PublicNotice } from "@/components/Notices";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [row] = await database()
    .select()
    .from(publications)
    .where(eq(publications.id, (await params).id));
  if (!row) notFound();
  return <PublicNotice n={row.content} />;
}
