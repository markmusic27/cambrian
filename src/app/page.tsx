import { ChapterView } from "~/components/essay/ChapterView";
import { SiteShell } from "~/components/SiteShell";
import { essay } from "~/lib/site";

export default function IntroductionPage() {
  const intro = essay.chapters[0]!;
  return (
    <SiteShell current={intro.slug}>
      <ChapterView chapter={intro} />
    </SiteShell>
  );
}
