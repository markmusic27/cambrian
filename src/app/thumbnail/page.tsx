import { type Metadata } from "next";

import { Thumbnail } from "~/components/Thumbnail";

// The page the link preview (opengraph-image.png) is made from; not for readers or search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ThumbnailPage() {
  return <Thumbnail />;
}
