import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@dashboard/lib/cn'

const Select = React.forwardRef(function Select(
  { className, wrapperClassName, variant = 'underline', children, ...props },
  ref,
) {
  const isInvalid = Boolean(props['aria-invalid'])
  return (
    <div
      className={cn(
        'relative',
        variant === 'boxed' ? 'border border-ink bg-surface' : 'border-b border-ink',
        isInvalid && 'border-red-700',
        wrapperClassName,
      )}
    >
      <select
        ref={ref}
        className={cn(
          'w-full cursor-pointer appearance-none bg-transparent py-2 pr-7 text-[13px] text-ink outline-none disabled:cursor-not-allowed disabled:opacity-50',
          variant === 'boxed' && 'px-3 py-2.5 pr-8',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={13}
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink',
          variant === 'boxed' ? 'right-3' : 'right-0',
        )}
      />
    </div>
  )
})

export { Select }
