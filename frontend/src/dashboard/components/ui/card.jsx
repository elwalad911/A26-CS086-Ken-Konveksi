import * as React from 'react'
import { cn } from '@dashboard/lib/cn'

const Card = React.forwardRef(function Card({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn('rounded-none border border-ink bg-surface text-ink', className)}
      {...props}
    />
  )
})

const CardHeader = React.forwardRef(function CardHeader(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn('flex flex-col gap-2 p-8 pb-0', className)}
      {...props}
    />
  )
})

const CardTitle = React.forwardRef(function CardTitle(
  { className, ...props },
  ref,
) {
  return (
    <h2
      ref={ref}
      className={cn(
        'font-serif text-3xl leading-[1.05] tracking-tight sm:text-4xl',
        className,
      )}
      {...props}
    />
  )
})

const CardDescription = React.forwardRef(function CardDescription(
  { className, ...props },
  ref,
) {
  return (
    <p
      ref={ref}
      className={cn('text-[12px] leading-relaxed text-muted', className)}
      {...props}
    />
  )
})

const CardContent = React.forwardRef(function CardContent(
  { className, ...props },
  ref,
) {
  return <div ref={ref} className={cn('p-8', className)} {...props} />
})

const CardFooter = React.forwardRef(function CardFooter(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex items-center border-t border-rule px-8 py-5',
        className,
      )}
      {...props}
    />
  )
})

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
}
