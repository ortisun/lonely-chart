// A line across a region that says what holds it back, such as text that does not parse
// while the canvas keeps the last plan that compiled (design 10, decision 6). Its tone has an
// icon as well as a color.
import { CircleX, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

/** How serious the banner is. */
export type BannerTone = "info" | "warning" | "danger";

const ICONS = { info: Info, warning: TriangleAlert, danger: CircleX } as const;

/** What a banner takes: its tone, its message and an action. */
export interface BannerProps {
  readonly tone: BannerTone;
  readonly children: ReactNode;
  readonly action?: ReactNode;
}

/**
 * A banner. A danger is an alert, read at once; the others are a status, read when the reader
 * is free.
 *
 * @example
 * <Banner tone="warning" action={<Button variant="quiet">Go to line 12</Button>}>The text does not parse at line 12.</Banner>
 */
export function Banner({ tone, children, action }: BannerProps) {
  const Icon = ICONS[tone];
  return (
    <div className="ds-banner" data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
      <Icon aria-hidden="true" className="ds-icon" />
      <span className="ds-banner-message">{children}</span>
      {action ?? null}
    </div>
  );
}
