const AI_SCHEMA_SYMBOL = Symbol.for('vercel.ai.schema');

function joiToAiSchema(joiSchema) {
  let cachedJsonSchema;

  return {
    [AI_SCHEMA_SYMBOL]: true,
    _type: undefined,
    get jsonSchema() {
      if (cachedJsonSchema === undefined) {
        cachedJsonSchema = joiSchema['~standard'].jsonSchema.input();
      }
      return cachedJsonSchema;
    },
    validate: (value) => {
      const { error, value: validatedValue } = joiSchema.validate(value);
      if (error) {
        return { success: false, error };
      }
      return { success: true, value: validatedValue };
    }
  };
}

module.exports = { joiToAiSchema };
