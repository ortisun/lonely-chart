// A field of text with its label above it, its help under it, and its error in place of the
// help, marked by an icon as well as by color (WCAG 1.4.1).
import { CircleAlert } from "lucide-react";
import { FieldError, Input, Label, Text, TextField, type TextFieldProps } from "react-aria-components";

/** What a field takes: a label, help, an error, and React Aria's props. */
export interface FieldProps extends Omit<TextFieldProps, "className" | "style" | "children"> {
  readonly label: string;
  readonly description?: string;
  /** The error, shown when the field is invalid. */
  readonly errorMessage?: string;
}

/**
 * A field of one line of text.
 *
 * @example
 * <Field label="Title" description="What a viewer reads as the scene's name." value={title} onChange={setTitle} />
 */
export function Field({ label, description, errorMessage, ...props }: FieldProps) {
  return (
    <TextField {...props} className="ds-field">
      <Label className="ds-label">{label}</Label>
      <Input className="ds-input" />
      {description && !props.isInvalid ? (
        <Text slot="description" className="ds-help">
          {description}
        </Text>
      ) : null}
      <FieldError className="ds-error">
        <CircleAlert aria-hidden="true" className="ds-icon" />
        {errorMessage}
      </FieldError>
    </TextField>
  );
}
