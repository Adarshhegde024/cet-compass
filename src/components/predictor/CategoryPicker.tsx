import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { CATEGORY_GROUPS, CATEGORY_SUFFIXES, categoryCode } from "@/lib/kcet";

/** Splits a KEA code like "2AK" or "GMR" into its group and suffix. */
export function splitCategory(code: string | null | undefined): { group: string; suffix: string } {
  const upper = (code ?? "GM").toUpperCase();
  if (upper.startsWith("GM")) return { group: "GM", suffix: upper.slice(2) || "G" };
  return { group: upper.slice(0, -1) || "GM", suffix: upper.slice(-1) || "G" };
}

interface Props {
  value: string;
  onChange: (code: string) => void;
  idPrefix?: string;
}

export function CategoryPicker({ value, onChange, idPrefix = "cat" }: Props) {
  const { group, suffix } = splitCategory(value);
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-group`}>Category</Label>
        <NativeSelect id={`${idPrefix}-group`} value={group} onChange={(e) => onChange(categoryCode(e.target.value, suffix))}>
          {CATEGORY_GROUPS.map((g) => (
            <option key={g.code} value={g.code}>
              {g.label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-suffix`}>Quota</Label>
        <NativeSelect id={`${idPrefix}-suffix`} value={suffix} onChange={(e) => onChange(categoryCode(group, e.target.value))}>
          {CATEGORY_SUFFIXES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
