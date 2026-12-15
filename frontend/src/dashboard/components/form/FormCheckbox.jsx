import * as React from 'react'
import { useController } from 'react-hook-form'
import { Checkbox } from '@dashboard/components/ui/checkbox'
import { cn } from '@dashboard/lib/cn'

/**
 * Shadcn Checkbox wired directly to react-hook-form via `control` and `name`.
 */
export function FormCheckbox({
  control,
  name,
  rules,
  defaultValue,
  label,
  description,
  className,
  ...checkboxProps
}) {
  const checkboxId = React.useId()
  const {
    field: { value, onChange, onBlur, ref },
    fieldState: { error },
  } = useController({
    name,
    control,
    rules,
    defaultValue,
  })

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-start gap-2.5">
        <Checkbox
          id={checkboxId}
          ref={ref}
          checked={Boolean(value)}
          onCheckedChange={(checked) => onChange(checked === true)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          className="mt-0.5"
          {...checkboxProps}
        />
        <div className="space-y-0.5 leading-snug">
          {label && (
            <label
              htmlFor={checkboxId}
              className="block cursor-pointer select-none text-[12px] font-medium text-ink"
            >
              {label}
            </label>
          )}
          {description && (
            <p className="text-[11px] leading-relaxed text-muted">{description}</p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-medium text-red-700">
          {error.message}
        </p>
      )}
    </div>
  )
}
