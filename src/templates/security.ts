import { ts } from '@openapi-generator-plus/template-utils'

/**
 * The generated module that authenticates a request with the security requirements of an operation.
 */
export function security(): string {
	return ts`
import { NextFunction, Request, RequestHandler, Response } from 'express'
import passport from 'passport'

/**
 * A security scheme of an operation: the Passport strategy that the application registers under
 * the name of the scheme, and the options to authenticate with it.
 */
export interface SecurityScheme {
	/** The name of the scheme, which is the name of its strategy in \`passport.use\`. */
	name: string
	/** The options of \`passport.authenticate\` for the scheme. */
	options: passport.AuthenticateOptions
}

/**
 * The result of authenticating a request with one security requirement.
 */
type RequirementResult =
	| { satisfied: true; user: Express.User | undefined; scheme: SecurityScheme }
	| { satisfied: false }

/**
 * Returns middleware that authenticates a request with the security of an operation.
 *
 * Each item of \`requirements\` is one way to satisfy the security. A request satisfies a requirement
 * when every scheme in it authenticates the request. The middleware tries the requirements in
 * order, and logs in the user of the first requirement that the request satisfies, with the
 * options of the scheme that gives the user.
 *
 * When the request satisfies no requirement, the middleware responds with a 401 and the challenges
 * of the schemes, as Passport does. When \`optional\` is true, the request continues without a user.
 */
export function authenticate(requirements: SecurityScheme[][], optional: boolean): RequestHandler {
	return function(req: Request, res: Response, next: NextFunction) {
		const challenges: string[] = []

		function attempt(index: number): void {
			if (index >= requirements.length) {
				unauthenticated()
				return
			}
			authenticateRequirement(req, res, requirements[index], challenges, function(error, result) {
				if (error) {
					next(error)
				} else if (!result || !result.satisfied) {
					attempt(index + 1)
				} else if (result.user === undefined) {
					next()
				} else {
					req.logIn(result.user, { session: result.scheme.options.session !== false, keepSessionInfo: result.scheme.options.keepSessionInfo }, function(loginError) {
						next(loginError)
					})
				}
			})
		}

		function unauthenticated(): void {
			if (optional) {
				next()
				return
			}
			if (challenges.length > 0) {
				res.setHeader('WWW-Authenticate', challenges)
			}
			res.status(401)
			res.send()
		}

		attempt(0)
	}
}

/**
 * Authenticates \`req\` with every scheme of \`requirement\`, in order, and stops at the first scheme
 * that fails. The user of the requirement is the user of its first scheme that gives one. A string
 * challenge of a scheme that fails goes into \`challenges\`.
 */
function authenticateRequirement(req: Request, res: Response, requirement: SecurityScheme[], challenges: string[], done: (error: unknown, result?: RequirementResult) => void): void {
	let found: { user: Express.User; scheme: SecurityScheme } | undefined

	function step(index: number): void {
		if (index >= requirement.length) {
			done(null, { satisfied: true, user: found?.user, scheme: found?.scheme ?? requirement[0] })
			return
		}
		const scheme = requirement[index]
		/* A strategy that passes, such as an anonymous strategy, satisfies its scheme without a user */
		const passed = function(error?: unknown) {
			if (error) {
				done(error)
			} else {
				step(index + 1)
			}
		}
		passport.authenticate(scheme.name, { ...scheme.options, session: false }, function(error: unknown, user: Express.User | false | undefined, info: unknown) {
			if (error) {
				done(error)
			} else if (!user) {
				if (typeof info === 'string') {
					challenges.push(info)
				}
				done(null, { satisfied: false })
			} else {
				if (!found) {
					found = { user, scheme }
				}
				step(index + 1)
			}
		})(req, res, passed)
	}

	step(0)
}
`
}
