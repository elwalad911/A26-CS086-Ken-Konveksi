import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@dashboard/lib/cn'

const inputVariants = cva(
  'flex w-full rounded-none text-[13px] text-ink transition placeholder:text-subtle focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        underline:
          'border-0 border-b border-ink bg-transparent px-0 py-2 focus-visible:border-ink aria-[invalid=true]:border-red-700',
        boxed:
          'border border-ink bg-surface px-3 py-2.5 focus-visible:ring-1 focus-visible:ring-ink aria-[invalid=true]:border-red-700 aria-[invalid=true]:focus-visible:ring-red-700',
      },
    },
    defaultVariants: {
      variant: 'underline',
    },
  },
)

const Input = React.forwardRef(function Input(
  { className, type = 'text', variant, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(inputVariants({ variant, className }))}
      {...props}
    />
  )
})

export { Input, inputVariants }
