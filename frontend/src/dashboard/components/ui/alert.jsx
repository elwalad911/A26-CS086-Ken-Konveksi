import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@dashboard/lib/cn'

const alertVariants = cva(
  'relative w-full rounded-none border px-4 py-3 text-[12px] leading-relaxed [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-3.5 [&>svg~*]:pl-6',
  {
    variants: {
      variant: {
        default: 'border-ink bg-paper text-ink',
        destructive: 'border-red-800 bg-red-50/80 text-red-900',
        success: 'border-ink bg-surface text-ink',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

const Alert = React.forwardRef(function Alert(
  { className, variant, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
})

const AlertTitle = React.forwardRef(function AlertTitle(
  { className, ...props },
  ref,
) {
  return (
    <h5
      ref={ref}
      className={cn(
        'font-mono text-[10px] font-medium uppercase tracking-[0.12em]',
        className,
      )}
      {...props}
    />
  )
})

const AlertDescription = React.forwardRef(function AlertDescription(
  { className, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cn('mt-1 text-[12px]', className)} {...props} />
  )
})

export { Alert, AlertTitle, AlertDescription }
