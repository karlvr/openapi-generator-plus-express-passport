import { CodegenGeneratorContext, CodegenOperation, CodegenSecurityScheme } from '@openapi-generator-plus/types'
import { ts, each, stringLiteral, Skip, SKIP } from '@openapi-generator-plus/template-utils'

const X_SESSION = 'x-session'

/**
 * Render the middleware that authenticates a request with the security requirements of
 * `operation`: one item for each requirement, with the schemes that must all authenticate it.
 */
export function apiSecurityRequirements(generatorContext: CodegenGeneratorContext, operation: CodegenOperation): string | Skip {
	const securityRequirements = operation.securityRequirements
	if (!securityRequirements) {
		return SKIP
	}
	return ts`
s.authenticate(
	[
		${each(securityRequirements.requirements, requirement => `[${requirement.schemes.map(({ scheme }) => renderScheme(generatorContext, scheme)).join(', ')}]`, ',\n')}
	],
	${String(securityRequirements.optional)},
),`
}

function renderScheme(generatorContext: CodegenGeneratorContext, scheme: CodegenSecurityScheme): string {
	const session = sessionOption(scheme)
	return `{ name: ${stringLiteral(generatorContext, scheme.name)}, options: {${session !== undefined ? ` session: ${session} ` : ''}} }`
}

/**
 * The `session` option of `passport.authenticate` for `scheme`, or `undefined` to use the default of
 * Passport. The `x-session` extension of the scheme sets it. Bearer and API key schemes do not use
 * a session by default.
 */
function sessionOption(scheme: CodegenSecurityScheme): boolean | undefined {
	const xSession = scheme.vendorExtensions?.[X_SESSION]
	if (xSession !== undefined) {
		return Boolean(xSession)
	} else if (scheme.scheme === 'bearer' || scheme.type === 'apiKey') {
		return false
	} else {
		return undefined
	}
}
