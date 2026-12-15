import { useController } from 'react-hook-form'
import { Input } from '@dashboard/components/ui/input'
import { FormField } from './FormField'

/**
 * Shadcn Input wired directly to react-hook-form via `control` and `name`.
 */
export function FormInput({
  control,
  name,
  rules,
  defaultValue,
  label,
  description,
  required = false,
  className,
  inputClassName,
  ...inputProps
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
        <Input
          {...fieldProps}
          {...a11yProps}
          {...inputProps}
          value={value ?? ''}
          className={inputClassName}
        />
      )}
    </FormField>
  )
}
