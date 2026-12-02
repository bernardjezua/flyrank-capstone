import Image from "next/image";

import { stack } from "@/lib/landing";

function Logos() {
  return (
    <>
      {stack.map((item) => (
        <li
          key={item.name}
          className="flex shrink-0 items-center gap-3 rounded-full border border-hairline bg-card px-5 py-3 shadow-sm"
        >
          {item.image !== undefined ? (
            <Image
              src={item.image}
              alt=""
              width={24}
              height={24}
              unoptimized
              className="size-6 rounded-md"
            />
          ) : (
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-6"
              style={{ fill: `#${item.icon.hex}` }}
            >
              <path d={item.icon.path} />
            </svg>
          )}
          <span className="font-heading text-lg font-semibold whitespace-nowrap">{item.name}</span>
        </li>
      ))}
    </>
  );
}

/**
 * One endless row of the tools behind Sprintwise, sliding right to left.
 * The track is the list twice, side by side, so it loops without a jump; the
 * second copy is hidden from assistive tech. It pauses while hovered.
 */
export function LogoMarquee() {
  return (
    <div className="marquee relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div className="marquee-track py-2">
        <ul className="flex shrink-0 flex-nowrap items-center gap-4 pr-4" aria-label="Tools used to build Sprintwise">
          <Logos />
        </ul>
        <ul className="flex shrink-0 flex-nowrap items-center gap-4 pr-4" aria-hidden>
          <Logos />
        </ul>
      </div>
    </div>
  );
}
