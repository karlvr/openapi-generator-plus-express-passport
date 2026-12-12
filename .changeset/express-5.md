---
"@openapi-generator-plus/typescript-express-passport-server-generator": major
---

Generate a server for Express 5, and correct the generated package.json

**Changes**

- The generated project now depends on Express 5, Passport 0.7, TypeScript 5.9 and `@types/node` 22.
- The generated paths now use the path syntax of Express 5. A literal character that Express reserves, such as `(` or `:`, is escaped. A path parameter whose name is not an identifier, such as `{item-id}`, is quoted. Before, Express 4 read `/items/:item-id` as a parameter `item` followed by the text `-id`.
- The generated package.json now describes an API server, and names this generator as its author. Before, it described an API client and named the fetch client generator.
- The generated project no longer depends on `whatwg-fetch`, which a server does not use.

**What you must do**

- Upgrade the Express app that you give to the generated API to Express 5. See the [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5.html).
- Express 5 parses a query string with the simple parser by default. If your clients send nested query parameters such as `filter[name]=x`, set the query parser of your app to `extended`.
