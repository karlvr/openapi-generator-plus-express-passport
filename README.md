# TypeScript Express Passport Server API generator for OpenAPI Generator Plus

An [OpenAPI Generator Plus](https://github.com/karlvr/openapi-generator-plus) template for a TypeScript API server using [Express](http://expressjs.com) and [Passport](https://www.passportjs.org).

## Using

See the [OpenAPI Generator Plus](https://github.com/karlvr/openapi-generator-plus) documentation for how to use
generator templates.

Once the generator has been run, the generated package can be run using:

```shell
npm install
npm start
```

It will start an API server running on port 3000.

You may also specify a different port:

```shell
npm start -- -p 9000
```

## Config file

The available config file properties are:

### Project layout

|Property|Type|Description|Default|
|--------|----|-----------|-------|
|`relativeSourceOutputPath`|`string`|The path to output generated source code, relative to the output path.|`./` or `./src` if `npm` is specified.|

### TypeScript

A `tsconfig.json` file will be output if you specify any of the TypeScript config options.

|Property|Type|Description|Default|
|--------|----|-----------|-------|
|`typescript`|`TypeScriptConfig`|Configuration for the `tsconfig.json` file.|`undefined`|

#### `TypeScriptConfig`

|Property|Type|Description|Default|
|--------|----|-----------|-------|
|`target`|`string`|The ECMAScript target version.|`ES5`|

### Packaging

|Property|Type|Description|Default|
|--------|----|-----------|-------|
|`npm`|`NpmConfig`|Configuration for generating an npm `package.json`|`undefined`|

#### `NpmConfig`

|Property|Type|Description|Default|
|--------|----|-----------|-------|
|`name`|`string`|The package name|`typescript-fetch-api`|
|`version`|`string`|The package version|`0.0.1`|
|`repository`|`string`|The URL to the package repository|`undefined`|

## Customising

The templates are TypeScript, in `src/templates`. They are composed from the `ts` tagged template
literal in [`@openapi-generator-plus/template-utils`](https://github.com/karlvr/openapi-generator-plus-generators/tree/master/packages/template-utils),
so customising the output means changing those templates.

The `customTemplates` config file property, which used to point at a directory of Handlebars
overrides, is no longer supported and logs a warning if it is set.

## Testing

`pnpm test` generates servers from the shared specs and compiles them. It also runs two kinds of runtime tests against running servers:

- The runtime tests in `src/__tests__/*-runtime.spec.ts` check details of this generator, such as multipart bodies and Express 5 paths.
- `src/__tests__/server-conformance.spec.ts` runs the shared server conformance suite from [`@openapi-generator-plus/server-conformance`](https://github.com/karlvr/openapi-generator-plus-generators/tree/main/packages/server-conformance). The suite sends HTTP requests to the generated server, and checks what the implementation receives and what the server responds.

The conformance driver is in `src/__tests__/conformance/driver.ts`. It copies the TypeScript sources in `conformance/` into the generated project, so the project’s own compiler checks the implementation against the generated types. `conformance/harness.ts` serves the generated API in an Express app with the usual body parsers, the extended query parser, a cookie parser, and Passport with login sessions. `conformance/conformance.ts` implements the operations of the suite.

The cases that fail because of a known defect of this generator are listed in `server-conformance.spec.ts`, each with the reason. The suite expects each of them to fail, so it reports when a fix lands. Remove the entry with the fix. To see why a known defect fails, run the suite with `SERVER_CONFORMANCE_IGNORE_DEFECTS=1`.
