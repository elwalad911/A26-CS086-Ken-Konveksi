import * as React from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cn } from '@dashboard/lib/cn'

const Label = React.forwardRef(function Label({ className, ...props }, ref) {
  return (
    <LabelPrimitive.Root
      ref={ref}
      className={cn(
        'mono-label block select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
})

export { Label }
