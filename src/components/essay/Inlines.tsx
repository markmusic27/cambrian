import Link from "next/link";

import type { Inline } from "~/content/types";
import { InlineMath } from "./InlineMath";
import { Sidenote } from "./Sidenote";

export function Inlines({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, k) => <InlineNode key={k} node={node} />);
}

function InlineNode({ node }: { node: Inline }) {
  if (typeof node === "string") return node;
  switch (node.t) {
    case "em":
      return (
        <em>
          <Inlines nodes={node.c} />
        </em>
      );
    case "strong":
      return (
        <strong className="bold-run text-heading">
          <Inlines nodes={node.c} />
        </strong>
      );
    case "a":
      return node.href.startsWith("/") ? (
        <Link href={node.href} className="prose-link">
          <Inlines nodes={node.c} />
        </Link>
      ) : (
        <a href={node.href} className="prose-link">
          <Inlines nodes={node.c} />
        </a>
      );
    case "note":
      return (
        <Sidenote n={node.n}>
          <Inlines nodes={node.c} />
        </Sidenote>
      );
    case "math":
      return <InlineMath tex={node.tex} />;
    case "br":
      return <br />;
  }
}
