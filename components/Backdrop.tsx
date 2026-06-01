import Image from "next/image";
import { ParticleField } from "./ParticleField";

/**
 * Site-wide fixed atmosphere, shared by every view (landing + result), layered
 * back-to-front:
 *   1. an AI-generated dream-sky photograph — object-cover + object-top keeps the
 *      aurora band pinned to the top while the dark center/lower half (where all
 *      page text sits) stays clear for white-on-dark contrast;
 *   2. a faint vertical scrim deepening only the very bottom, for footer / long
 *      result-page contrast, without dimming the aurora;
 *   3. the drifting particle canvas as a live overlay.
 *
 * Sits at z-0; page <main> and <footer> are `relative z-10`, so all real content
 * paints above this opaque layer. globals.css `body::before` remains underneath as
 * a CSS dream-sky fallback if the photo ever fails to load.
 */
export function Backdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Image
        src="/hero-bg.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-top"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-night-deep/10 to-night-deep/70" />
      <ParticleField className="absolute inset-0" />
    </div>
  );
}
