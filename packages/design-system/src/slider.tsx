// A slider of a number, as the opacity of Excalidraw's style panel: a label and the value over
// a track with a thumb. The value follows the thumb while it is dragged and is taken once, at
// the release or at each press of an arrow key, so a drag is one change and one step of undo
// (WAI-ARIA, the pattern of a slider: the arrows, Page Up and Page Down, Home and End).
import { useEffect, useState } from "react";
import { Label, Slider, SliderOutput, SliderThumb, SliderTrack } from "react-aria-components";

/** What a slider takes. */
export interface ValueSliderProps {
  readonly label: string;
  /** The value shown; null when the things it stands for differ, which places the thumb at `max` and says "Mixed". */
  readonly value: number | null;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  /** What follows the number, such as `%`. */
  readonly unit?: string;
  /** Take the value, at the release of the thumb or at a key. */
  readonly onChange: (value: number) => void;
}

/**
 * A labeled slider whose value is taken at the end of a change.
 *
 * @example
 * <ValueSlider label="Opacity" value={40} min={0} max={100} step={10} unit="%" onChange={setOpacity} />
 */
export function ValueSlider({ label, value, min = 0, max = 100, step = 1, unit = "", onChange }: ValueSliderProps) {
  const [shown, setShown] = useState(value ?? max);
  useEffect(() => setShown(value ?? max), [value, max]);
  return (
    <Slider className="ds-slider" minValue={min} maxValue={max} step={step} value={shown} onChange={(next) => setShown(next as number)} onChangeEnd={(next) => onChange(next as number)} data-choice={label}>
      <div className="ds-slider-head">
        <Label className="ds-choices-label">{label}</Label>
        <SliderOutput className="ds-slider-output">{() => (value === null && shown === max ? "Mixed" : `${shown}${unit}`)}</SliderOutput>
      </div>
      <SliderTrack className="ds-slider-track">
        {({ state }) => (
          <>
            <div className="ds-slider-fill" style={{ width: `${state.getThumbPercent(0) * 100}%` }} />
            <SliderThumb className="ds-slider-thumb" />
          </>
        )}
      </SliderTrack>
    </Slider>
  );
}
