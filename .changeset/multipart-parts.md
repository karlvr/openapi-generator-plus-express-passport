---
"@openapi-generator-plus/typescript-express-passport-server-generator": minor
---

Parse every multipart request body, and convert its text parts to the types of their schemas.

- **Multipart bodies without files:** The generated server now runs Multer for every operation with a multipart content. Before, it ran Multer only for an operation with a file part, so the server could not read a multipart body without files.
- **Text parts:** A number, integer or boolean part becomes a number or a boolean. An object part, or a part with a JSON encoding, is parsed as JSON. An array has one part for each item, and a single part becomes an array with one item. Before, every text part stayed a string, so the validation rejected a part that was not a string.
- **Multer 2:** The generated project now depends on Multer 2, because npm marks Multer 1 as deprecated with known vulnerabilities. The Multer API that the generated code uses does not change.
