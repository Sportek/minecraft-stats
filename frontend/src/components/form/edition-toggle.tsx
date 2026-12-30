import { EDITION_LABELS } from "@/components/rankings/filters";
import { BlockButton } from "@/components/ui/block-button";
import { labelClass } from "@/lib/form-classes";
import type { ServerType } from "@/types/server";

interface EditionToggleProps {
  legend: string;
  value: ServerType;
  disabled?: boolean;
  onChange: (type: ServerType) => void;
}

export function EditionToggle({ legend, value, disabled, onChange }: Readonly<EditionToggleProps>) {
  return (
    <fieldset disabled={disabled}>
      <legend className={labelClass}>{legend}</legend>
      <div className="flex gap-1">
        {(["java", "bedrock"] as const).map((type) => (
          <BlockButton
            key={type}
            type="button"
            size="sm"
            variant={value === type ? "blue" : "stone"}
            aria-pressed={value === type}
            onClick={() => onChange(type)}
          >
            {EDITION_LABELS[type]}
          </BlockButton>
        ))}
      </div>
    </fieldset>
  );
}
