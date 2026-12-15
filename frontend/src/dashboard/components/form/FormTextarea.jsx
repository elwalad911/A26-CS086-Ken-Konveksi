import { useController } from 'react-hook-form'
import { Textarea } from '@dashboard/components/ui/textarea'
import { FormField } from './FormField'

/**
 * Shadcn Textarea wired directly to react-hook-form via `control` and `name`.
 */
export function FormTextarea({
  control,
  name,
  rules,
  defaultValue,
  label,
  description,
  required = false,
  className,
  textareaClassName,
  ...textareaProps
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
        <Textarea
          {...fieldProps}
          {...a11yProps}
          {...textareaProps}
          value={value ?? ''}
          className={textareaClassName}
        />
      )}
    </FormField>
  )
}
