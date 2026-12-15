import { useController } from 'react-hook-form'
import { Select } from '@dashboard/components/ui/select'
import { FormField } from './FormField'

/**
 * Shadcn Select wired directly to react-hook-form via `control` and `name`.
 */
export function FormSelect({
  control,
  name,
  rules,
  defaultValue,
  label,
  description,
  required = false,
  options = [],
  placeholder,
  className,
  selectClassName,
  children,
  ...selectProps
}) {
  const {
    field: { value, ...fieldProps },
    fieldState: { error },
  } = useController({
    name,
    control,
    rules,
    defaultValue,
  })

  return (
    <FormField
      label={label}
      required={required}
      description={description}
      error={error?.message}
      className={className}
    >
      {(a11yProps) => (
        <Select
          {...fieldProps}
          {...a11yProps}
          {...selectProps}
          value={value ?? ''}
          className={selectClassName}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
          {children}
        </Select>
      )}
    </FormField>
  )
}
