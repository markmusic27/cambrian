import { notFound } from "next/navigation";

import { ChapterView } from "~/components/essay/ChapterView";
import { SiteShell } from "~/components/SiteShell";
import { essay } from "~/lib/site";

type Props = { params: Promise<{ slug: string }> };

// Every chapter is built ahead of time; any other address is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return essay.chapters
    .filter((ch) => ch.slug)
    .map((ch) => ({ slug: ch.slug }));
}

function find(slug: string) {
  return essay.chapters.find((ch) => ch.slug === slug);
}

export default async function ChapterPage({ params }: Props) {
  const chapter = find((await params).slug);
  if (!chapter) notFound();
  return (
    <SiteShell current={chapter.slug}>
      <ChapterView chapter={chapter} />
    </SiteShell>
  );
}
