import * as React from 'react'
import { Label } from '@dashboard/components/ui/label'
import { cn } from '@dashboard/lib/cn'

/**
 * Shared layout & accessibility shell for react-hook-form integrated inputs.
 */
export function FormField({
  id,
  label,
  required = false,
  description,
  error,
  className,
  children,
}) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const descriptionId = description ? `${inputId}-description` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={inputId}>
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-ink">
              *
            </span>
          )}
        </Label>
      )}

      {typeof children === 'function'
        ? children({
            id: inputId,
            'aria-invalid': Boolean(error),
            'aria-describedby': describedBy,
          })
        : children}

      {description && !error && (
        <p id={descriptionId} className="text-[11px] leading-relaxed text-muted">
          {description}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[11px] font-medium leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  )
}
