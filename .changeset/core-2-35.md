---
"@openapi-generator-plus/typescript-express-passport-server-generator": major
---

Support core 2.35, and handle each content of a request body

**Changes**

- The generator now needs `@openapi-generator-plus/core` 2.35.0 or later.
- When a request body has more than one content, the request body argument of the API implementation function is now the union of the types of its contents. Before, its type was only the type of the first content, although the request handler passed the value of the content that matched the request.
- When a multipart content is not the first content of a request body, the API now receives its files. Before, the API received files only when the first content was multipart.
- The minimum number of files of a multipart field applies only to a multipart request.
- A title, summary or description that contains `*/` no longer ends a generated documentation comment early. The comment writes it as `*&#47;`, which JSDoc renders as `*/`.
- The generator no longer depends on `@openapi-generator-plus/testing` at run time.

**What you must do**

- Upgrade `@openapi-generator-plus/core` to 2.35.0 or later.
- If an operation has a request body with more than one content, change its implementation to accept each content type.
