---
"@openapi-generator-plus/typescript-express-passport-server-generator": minor
---

Accept any of the alternative security requirements of an operation, and support optional security

The `security` of an operation is a list of alternatives, and a request must satisfy one of them. The generated route added a `passport.authenticate` middleware for every scheme of every alternative, one after the other, so it required all of them. For example, an operation with `security: [{ no_user: [] }, { zoomy_auth: [] }]` rejected a request that only `zoomy_auth` authenticated.

The generated server has a new `security.ts` module. Each secured route now uses its `authenticate` middleware, which tries each alternative in order. A request satisfies an alternative when every scheme in it authenticates the request. The middleware logs in the user of the first alternative that the request satisfies, with the session option of that scheme. When the request satisfies none, the middleware responds with a 401 and the `WWW-Authenticate` challenges of the schemes.

An operation with an empty alternative, such as `security: [{}, { bearerAuth: [] }]`, now accepts a request without a credential. The implementation then receives an undefined user.
