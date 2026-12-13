# @openapi-generator-plus/typescript-express-passport-server-generator

## 4.1.0

### Minor Changes

- 3748e06: Accept any of the alternative security requirements of an operation, and support optional security
  
  The `security` of an operation is a list of alternatives, and a request must satisfy one of them. The generated route added a `passport.authenticate` middleware for every scheme of every alternative, one after the other, so it required all of them. For example, an operation with `security: [{ no_user: [] }, { zoomy_auth: [] }]` rejected a request that only `zoomy_auth` authenticated.
  
  The generated server has a new `security.ts` module. Each secured route now uses its `authenticate` middleware, which tries each alternative in order. A request satisfies an alternative when every scheme in it authenticates the request. The middleware logs in the user of the first alternative that the request satisfies, with the session option of that scheme. When the request satisfies none, the middleware responds with a 401 and the `WWW-Authenticate` challenges of the schemes.
  
  An operation with an empty alternative, such as `security: [{}, { bearerAuth: [] }]`, now accepts a request without a credential. The implementation then receives an undefined user.

## 4.0.0

### Major Changes

- 2fce0e6: Support core 2.35, and handle each content of a request body
  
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
- b80c976: Generate a server for Express 5, and correct the generated package.json
  
  **Changes**
  
  - The generated project now depends on Express 5, Passport 0.7, TypeScript 5.9 and `@types/node` 22.
  - The generated paths now use the path syntax of Express 5. A literal character that Express reserves, such as `(` or `:`, is escaped. A path parameter whose name is not an identifier, such as `{item-id}`, is quoted. Before, Express 4 read `/items/:item-id` as a parameter `item` followed by the text `-id`.
  - The generated package.json now describes an API server, and names this generator as its author. Before, it described an API client and named the fetch client generator.
  - The generated project no longer depends on `whatwg-fetch`, which a server does not use.
  
  **What you must do**
  
  - Upgrade the Express app that you give to the generated API to Express 5. See the [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5.html).
  - Express 5 parses a query string with the simple parser by default. If your clients send nested query parameters such as `filter[name]=x`, set the query parser of your app to `extended`.

### Minor Changes

- a5cf7b9: Parse every multipart request body, and convert its text parts to the types of their schemas.
  
  - **Multipart bodies without files:** The generated server now runs Multer for every operation with a multipart content. Before, it ran Multer only for an operation with a file part, so the server could not read a multipart body without files.
  - **Text parts:** A number, integer or boolean part becomes a number or a boolean. An object part, or a part with a JSON encoding, is parsed as JSON. An array has one part for each item, and a single part becomes an array with one item. Before, every text part stayed a string, so the validation rejected a part that was not a string.
  - **Multer 2:** The generated project now depends on Multer 2, because npm marks Multer 1 as deprecated with known vulnerabilities. The Multer API that the generated code uses does not change.

### Patch Changes

- 3513545: Leave development files out of the npm package
  
  The package no longer includes the GitHub workflows or `eslint.config.mjs`. It includes only `dist`, `README.md` and `package.json`.
- 699a962: Split delimited array parameters, read a JSON part that has a file name, and respond with a 415 to an unsupported content type
  
  - An array parameter with all its items in one value is now split at the delimiter of its style: a comma for `form` and `simple`, `|` for `pipeDelimited` and a space for `spaceDelimited`. A header array allows space around each comma. Each primitive item is now parsed from its text, so an array header of integers gives numbers.
  - A client can send a multipart part with a file name, as a browser and the generated TypeScript clients do for a Blob. The server rejected such a part when its schema was not a file. It now reads the content of the part as the text of the part, so a JSON part becomes the type of its schema.
  - A request body with a content type that the operation does not accept now gives a 415, not a 400. The response for a validation error now has the message of the error.

## 3.1.0

### Minor Changes

- d785d7e: Keep a discriminator property in the model of the schema that declares it
  
  Core 2.32 keeps a discriminator property in the schema that declares it. The model now declares
  that property. A member of a discriminator narrows it to its own value, and declares it once. A
  member that takes the property from a parent extends `Omit<Parent, 'prop'>`, so that it can
  narrow it.
  
  When a schema is a member of two discriminators that disagree on its value, the property admits
  each value. Validation accepts any of those values, and rejects other values.
- d785d7e: Require Node 22 or later, and upgrade to the latest openapi-generator-plus packages
  
  The package now declares `"engines": { "node": ">=22" }`, as the openapi-generator-plus packages
  that it uses do. Node 18 and Node 20 have reached end-of-life, and CI no longer tests them.

## 3.0.0

### Major Changes

- b42d012: Replace the Handlebars templates with TypeScript templates

  The generator's templates now live in `src/templates` as TypeScript functions composed from the `ts`
  tagged template literal in `@openapi-generator-plus/template-utils`, replacing the `templates`
  directory of `.hbs` files. This follows `@openapi-generator-plus/typescript-generator-common` 2.0.0,
  which no longer loads Handlebars templates.

  The generated output is unchanged, other than the indentation of the closing brace of an unsupported
  request-body media type branch, which Handlebars over-indented.

  The `customTemplates` config option is no longer supported and logs a warning if it is set.

### Minor Changes

- 9be1c38: Support `null` schemas in the generated validation

  A property with a `null` type was converted with `unsupportedFromRequest`, whose `unknown` return
  type is not assignable to `null`, so the generated code did not compile. `null` schemas now use the
  new `nullFromRequest` and `nullToResponse` functions.

### Patch Changes

- 34962a5: Fix the case of the multipart helper import

  The multipart helper is written to `impl/helpers/<identifier>MultipartHelper.ts`, but the API and
  implementation files imported it by lower-casing the group name. For a group whose identifier is not
  all lower-case, such as `fileUploads`, the import did not resolve on a case-sensitive filesystem.
  Both imports now use the group identifier, matching the emitted filename.

## 2.13.2

### Patch Changes

- deb45f2: Fix generated body validation throwing "Invalid request content type" when a request has no body and `requestBody.required` is `false`.

## 2.13.1

### Patch Changes

- 185edeb: Upgrade dependencies including eslint 9 and updated linting rules

## 2.13.0

### Minor Changes

- 6adb875: Update core

## 2.12.0

### Minor Changes

- 77fcc91: Update to latest core

## 2.11.1

### Patch Changes

- e99c0d8: Check if file in req.files is undefined before indexing.

## 2.11.0

### Minor Changes

- ee61b2f: Add improved multipart support.

## 2.10.1

### Patch Changes

- 47debf7: Fix API key authentication not requiring a session

## 2.10.0

### Minor Changes

- 2a64ced: Change authentication strategies to use the name from the API spec rather than the scheme name

## 2.9.1

### Patch Changes

- a54551f: Move parentheses onto new line.

## 2.9.0

### Minor Changes

- 0bc4e2b: Set Content-Type header on 400 errors.
- 5466d05: Set Content-Type header on responses.
- 4738a59: Support responses with wildcard media subtype.

### Patch Changes

- 0cb7d51: Update core for wildcard subtypes

## 2.8.0

### Minor Changes

- b32ffcc: Default to `{ session: false }` for bearer auth scheme
- e899a8a: Add options to control whether to error on unexpected properties
- e4d2e20: Update core libraries and support catch-all responses

### Patch Changes

- cb18a89: Fix missing tsconfig template
- 1dfaef0: Upgrade parent generator to avoid overwriting package.json

## 2.7.0

### Minor Changes

- aed074b: Upgrade openapi-generator-plus core
- 669268e: Fix custom header names

## 2.6.0

### Minor Changes

- e1a8ee2: Upgrade openapi-generator-plus and other dependencies

## 2.5.0

### Minor Changes

- 488c32a: Update @openapi-generator-plus/core and other dependencies

## 2.4.0

### Minor Changes

- 6558990: Upgrade openapi-generator-plus dependencies

## 2.3.0

### Minor Changes

- ba395fd: Upgrade to latest core and pass all tests

## 2.2.3

### Patch Changes

- Fix date validation to accept ISO8601 timezones without colon separator

## 2.2.2

### Patch Changes

- 59ea543: Fix datetime and time regex to allow any number of digits for milliseconds

## 2.2.1

### Patch Changes

- e675db3: Fix missing use of serializedName in the known keys for an object
- 5d29760: Use a native return type instead of any for enum...ToJson functions
- 5efb295: Fix return type on oneOf...ToJson validation functions

## 2.2.0

### Minor Changes

- d82c4b1: Support readOnly and writeOnly

## 2.1.1

### Patch Changes

- aec96f1: Fix use of serializedName for parameters

## 2.1.0

### Minor Changes

- 982af57: Fix the handling of Dates in JSON

  @openapi-generator-plus/typescript-generator-common supports three date approaches:

  - native
  - string
  - `blind-date`

  We now support native and string approaches. The default approach is native, and that is what we
  previously expected. Note that upstream changed to use strings for dates and times even with the native approach
  as Date cannot represent a dates and times.

  We now also use regular expressions to check that dates, times and datetimes are sent and received in the correct format.

### Patch Changes

- 3913343: Fix validation of arrays
- 812216c: Fix not using serializedName for properties
- 9623f72: Fix security requirements

## 2.0.0

### Major Changes

- fad44e6: Upgrade to latest openapi-generator-plus

  This includes improved support for the `oneOf` construct, and strong type checking of the generated code.
