import Gallery from "../components/Gallery";
import PageHead from "../components/PageHead";
import { gallery } from "@/data/gallery";

export const metadata = { title: "Gallery", description: "Photos taken over the past few years by Geraldo Gosal." };

export default function GalleryPage() {
  return (
    <>
      <PageHead label={`Photography · ${gallery.length} frames`} title={<>Gal<em>l</em>ery</>}>
        A collection of photos taken over the past few years. Tap any frame to see it large; use the arrow keys or swipe to keep going.
      </PageHead>
      <div className="wrap"><Gallery photos={gallery} /></div>
    </>
  );
}
