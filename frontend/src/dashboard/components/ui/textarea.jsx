import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@dashboard/lib/cn'

const textareaVariants = cva(
  'flex min-h-[88px] w-full rounded-none text-[13px] text-ink transition placeholder:text-subtle focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        underline:
          'border-0 border-b border-ink bg-transparent px-0 py-2 aria-[invalid=true]:border-red-700',
        boxed:
          'border border-ink bg-surface px-3 py-2.5 focus-visible:ring-1 focus-visible:ring-ink aria-[invalid=true]:border-red-700 aria-[invalid=true]:focus-visible:ring-red-700',
      },
    },
    defaultVariants: {
      variant: 'underline',
    },
  },
)

const Textarea = React.forwardRef(function Textarea(
  { className, variant, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn(textareaVariants({ variant, className }))}
      {...props}
    />
  )
})

export { Textarea, textareaVariants }
