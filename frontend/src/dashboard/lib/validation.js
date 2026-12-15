import Joi from 'joi'
import { joiResolver } from '@hookform/resolvers/joi'

const DEFAULT_JOI_OPTIONS = {
  abortEarly: false,
  stripUnknown: true,
  errors: {
    wrap: {
      label: false,
    },
  },
}

/**
 * Create a react-hook-form resolver backed by Joi with dashboard defaults.
 */
export function createJoiResolver(schema, schemaOptions = {}, resolverOptions = {}) {
  return joiResolver(
    schema,
    {
      ...DEFAULT_JOI_OPTIONS,
      ...schemaOptions,
      errors: {
        ...DEFAULT_JOI_OPTIONS.errors,
        ...schemaOptions.errors,
        wrap: {
          ...DEFAULT_JOI_OPTIONS.errors.wrap,
          ...schemaOptions.errors?.wrap,
        },
      },
    },
    resolverOptions,
  )
}

export { Joi }
