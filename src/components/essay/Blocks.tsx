import Image from "next/image";

import type { Block, Inline } from "~/content/types";
import { Inlines } from "./Inlines";

export function Blocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, k) => <BlockNode key={k} block={block} />);
}

function BlockNode({ block }: { block: Block }) {
  switch (block.t) {
    case "p":
      return (
        <p className={`mb-[0.875em] ${block.dropCap ? "drop-cap" : ""}`}>
          <Inlines nodes={block.c} />
        </p>
      );

    case "h2":
      return (
        <h2
          id={block.id}
          data-section={plainText(block.c)}
          className="pdf-bold-title text-heading mt-[0.7em] mb-[0.35em] pt-[0.4em] text-[1.5em] leading-[1.2] text-balance italic"
        >
          <Inlines nodes={block.c} />
        </h2>
      );

    case "ol":
      return (
        <ol className="marker:text-heading mb-[0.875em] list-decimal pl-[1.4em]">
          {block.items.map((item, k) => (
            <li key={k} className="mb-[0.45em] pl-[0.25em]">
              <Blocks blocks={item} />
            </li>
          ))}
        </ol>
      );

    // Set as situational-awareness.ai sets its asides ("From chatbot to agent-coworker"): a light
    // gray box the width of the text, padded 1em by 1.5em, under a bold italic title, in full-size type.
    // On phones it reaches both edges of the screen (.aside-box in globals.css).
    case "aside":
      return (
        <aside className="aside-box my-[1.45em] bg-[#f6f6f6] px-[1.5em] py-[1em]">
          <p className="pdf-bold text-heading mt-[0.5em] mb-[0.75em] text-[1.05em] leading-[1.1] italic">
            <Inlines nodes={block.title} />
          </p>
          <div className="[&>p:last-child]:mb-0">
            <Blocks blocks={block.c} />
          </div>
        </aside>
      );

    case "figure":
      return (
        <figure id={`figure-${block.n}`} className="my-[1.75em]">
          <Image
            src={block.src}
            width={block.width}
            height={block.height}
            alt={`Figure ${block.n}`}
            sizes="(max-width: 850px) 100vw, 824px"
            className="h-auto w-full"
          />
          {/* The essay never refers to a figure or table by number, so captions go without one. */}
          <Caption text={block.caption} />
        </figure>
      );

    case "table":
      return (
        <figure id={`table-${block.n}`} className="my-[1.75em]">
          <div className="overflow-x-auto">
            <table className="text-table-ink w-full border-collapse text-[0.8em] leading-[1.4]">
              <thead>
                <tr className="border-t-table-ink border-b-rule border-t-[1.5px] border-b">
                  {block.head.map((cell, k) => (
                    <th
                      key={k}
                      className={`py-1.5 pr-3 align-top font-bold ${cellAlign(k, block.head.length)}`}
                    >
                      <Inlines nodes={cell} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <Row key={r} cells={row} />
                ))}
              </tbody>
              <tfoot>
                <Row
                  cells={block.total}
                  className="border-t-rule border-b-table-ink border-t border-b-[1.5px]"
                />
              </tfoot>
            </table>
          </div>
          <Caption text={block.caption} />
        </figure>
      );
  }
}

function cellAlign(k: number, n: number) {
  return k === n - 1
    ? "pr-0 text-right whitespace-nowrap tabular-nums"
    : "text-left";
}

function Row({
  cells,
  className = "",
}: {
  cells: Inline[][];
  className?: string;
}) {
  return (
    <tr className={className}>
      {cells.map((cell, k) => (
        <td
          key={k}
          className={`py-1.5 pr-3 align-top ${k === 1 ? "text-table-desc" : ""} ${cellAlign(k, cells.length)}`}
        >
          <Inlines nodes={cell} />
        </td>
      ))}
    </tr>
  );
}

/** A caption set flush left in upright type, after whatisintelligence.antikythera.org. */
function Caption({ text }: { text: Inline[] }) {
  return (
    <figcaption className="mt-[0.6em] text-left text-[0.8em] leading-[1.5]">
      <Inlines nodes={text} />
    </figcaption>
  );
}

/** A heading's words without their markup, for the header at the top of the window. */
export function plainText(nodes: Inline[]): string {
  return nodes
    .map((node) => {
      if (typeof node === "string") return node;
      if (node.t === "math") return node.tex;
      if (node.t === "br") return " ";
      if (node.t === "note") return "";
      return plainText(node.c);
    })
    .join("");
}
