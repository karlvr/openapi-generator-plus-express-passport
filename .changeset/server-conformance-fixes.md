---
"@openapi-generator-plus/typescript-express-passport-server-generator": patch
---

Split delimited array parameters, read a JSON part that has a file name, and respond with a 415 to an unsupported content type

- An array parameter with all its items in one value is now split at the delimiter of its style: a comma for `form` and `simple`, `|` for `pipeDelimited` and a space for `spaceDelimited`. A header array allows space around each comma. Each primitive item is now parsed from its text, so an array header of integers gives numbers.
- A client can send a multipart part with a file name, as a browser and the generated TypeScript clients do for a Blob. The server rejected such a part when its schema was not a file. It now reads the content of the part as the text of the part, so a JSON part becomes the type of its schema.
- A request body with a content type that the operation does not accept now gives a 415, not a 400. The response for a validation error now has the message of the error.
