import type { Shot } from "@/lib/photos";
import { Photo } from "./photo";
import { Scene } from "./scene";
/** A photo when there is one, drawn scenery when there isn't. */
export const PlaceView = ({ slug, photo, sizes }: { slug: string; photo: Shot | null; sizes: string }) =>
  photo ? <Photo photo={photo} sizes={sizes} decorative /> : <Scene slug={slug} />;
