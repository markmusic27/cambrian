import katex from "katex";

/**
 * Inline math, typeset by KaTeX on the server, so pages arrive with the math already set and no
 * KaTeX JavaScript runs in the browser. Its stylesheet is imported in src/app/layout.tsx. The
 * converter has already checked that KaTeX reads every formula in the essay.
 */
export function InlineMath({ tex }: { tex: string }) {
  const html = katex.renderToString(tex, {
    throwOnError: true,
    output: "htmlAndMathml",
  });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
