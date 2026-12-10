---
"@openapi-generator-plus/typescript-express-passport-server-generator": minor
---

Keep a discriminator property in the model of the schema that declares it

Core 2.32 keeps a discriminator property in the schema that declares it. The model now declares
that property. A member of a discriminator narrows it to its own value, and declares it once. A
member that takes the property from a parent extends `Omit<Parent, 'prop'>`, so that it can
narrow it.

When a schema is a member of two discriminators that disagree on its value, the property admits
each value. Validation accepts any of those values, and rejects other values.
