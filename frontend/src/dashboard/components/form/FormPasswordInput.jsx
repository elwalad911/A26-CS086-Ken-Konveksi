import { useState } from 'react'
import { useController } from 'react-hook-form'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@dashboard/components/ui/input'
import { cn } from '@dashboard/lib/cn'
import { FormField } from './FormField'

/**
 * Password Input with visibility toggle wired to react-hook-form via `control` and `name`.
 */
export function FormPasswordInput({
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
  const [visible, setVisible] = useState(false)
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
        <div className="relative">
          <Input
            {...fieldProps}
            {...a11yProps}
            {...inputProps}
            type={visible ? 'text' : 'password'}
            value={value ?? ''}
            className={cn('pr-9', inputClassName)}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
            aria-pressed={visible}
            className={cn(
              'absolute top-1/2 -translate-y-1/2 cursor-pointer p-1 text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink',
              inputProps.variant === 'boxed' ? 'right-3' : 'right-0',
            )}
          >
            {visible ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      )}
    </FormField>
  )
}
