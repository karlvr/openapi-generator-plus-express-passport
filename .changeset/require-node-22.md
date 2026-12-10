---
"@openapi-generator-plus/typescript-express-passport-server-generator": minor
---

Require Node 22 or later, and upgrade to the latest openapi-generator-plus packages

The package now declares `"engines": { "node": ">=22" }`, as the openapi-generator-plus packages
that it uses do. Node 18 and Node 20 have reached end-of-life, and CI no longer tests them.
