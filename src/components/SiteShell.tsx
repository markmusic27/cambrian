import { Masthead } from "./Masthead";

/**
 * The masthead and navigation around every page, after situational-awareness.ai. There is no
 * header that stays at the top of the window, and no footer; the page ends with room below its
 * last line.
 */
export function SiteShell({
  current,
  children,
}: {
  current: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Masthead current={current} />

      <main className="mx-auto w-full max-w-(--width-text) pt-[63px] pb-[80px] min-[62em]:mt-[47px] [&>article]:min-[62em]:pt-[31.5px]">
        {children}
      </main>
    </>
  );
}
