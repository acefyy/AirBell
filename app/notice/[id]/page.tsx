import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { database } from "@/db";
import { publications, schools } from "@/db/schema";
import { applied, outdatedNotice } from "@/lib/engine";
import { noticeLanguage } from "@/lib/notice-language";
import { PublicNotice } from "@/components/FamilyNotice";
import "./notice.css";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [row] = await database()
    .select({ content: publications.content, workspace: schools.data })
    .from(publications)
    .innerJoin(schools, eq(schools.id, publications.school))
    .where(eq(publications.id, (await params).id));
  if (!row) notFound();
  const stored = row.workspace.notices.find((n) => n.id === row.content.id);
  if (!stored?.published) notFound();
  return (
    <PublicNotice
      n={row.content}
      language={noticeLanguage((await searchParams).lang)}
      outdated={outdatedNotice(stored, applied(row.workspace))}
    />
  );
}
