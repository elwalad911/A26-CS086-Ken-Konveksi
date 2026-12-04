const { jsonSchema } = require('ai');

function joiToAiSchema(joiSchema) {
  return jsonSchema(() => joiSchema['~standard'].jsonSchema.input(), {
    validate: (value) => {
      const { error, value: validatedValue } = joiSchema.validate(value);
      if (error) {
        return { success: false, error };
      }
      return { success: true, value: validatedValue };
    }
  });
}

module.exports = { joiToAiSchema };
