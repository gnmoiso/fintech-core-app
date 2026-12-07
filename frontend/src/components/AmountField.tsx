import { money, normalizeAmountInput, parseAmount } from "../format";

export default function AmountField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  disabled,
  autoFocus,
  allowZero,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  allowZero?: boolean;
}) {
  const parsed = parseAmount(value);
  const showPreview = parsed !== null && (allowZero ? parsed >= 0 : parsed > 0);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        placeholder="0,00"
        value={value}
        onChange={(e) => onChange(normalizeAmountInput(e.target.value))}
        disabled={disabled}
        autoFocus={autoFocus}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={[hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined}
      />
      {showPreview && <span className="amount-preview">{money(parsed)}</span>}
      {hint && !error && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
    </div>
  );
}
