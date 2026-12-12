/* eslint-disable */
import express from 'express'
import cookieParser from 'cookie-parser'
import session from 'express-session'
import passport from 'passport'

/**
 * The shared scaffold of the server conformance drivers for this generator.
 *
 * Use this to serve a generated API with an implementation that records each call.
 * The harness serves the control endpoints of the conformance suite outside the API,
 * keeps the current case, and keeps the calls of each case in order.
 */

/** A call that the server made to the implementation, as the suite reads it. */
interface ImplementationCall {
	operation: string
	received: unknown
}

/** The calls of each case, in the order that the suite announced the cases. */
const cases: { id: string; calls: ImplementationCall[] }[] = []

/** The id of the current case, or undefined before the suite announces one. */
export function currentCase(): string | undefined {
	return cases.length ? cases[cases.length - 1].id : undefined
}

/**
 * Record a call to `operation` against the current case.
 *
 * `received` holds what the implementation received, by the name that the spec
 * gives each parameter, and the request body under `body`. Leave out a value that
 * the request did not give.
 */
export function record(operation: string, received: Record<string, unknown> = {}): void {
	const current = cases[cases.length - 1]
	if (!current) {
		throw new Error(`The implementation received ${operation} before the suite announced a case`)
	}
	current.calls.push({ operation, received: toReceived(received) })
}

/** A multer file as the suite reads it: the base64 text of its content. */
export function file(value: Express.Multer.File): Record<string, unknown> {
	return { content: value.buffer.toString('base64') }
}

/**
 * `value` in the form that the suite reads: binary content becomes base64 text,
 * a date becomes ISO 8601 text, and an undefined property is left out.
 */
function toReceived(value: unknown): unknown {
	if (value === null) {
		return null
	}
	if (Buffer.isBuffer(value)) {
		return value.toString('base64')
	}
	if (value instanceof Date) {
		return value.toISOString()
	}
	if (Array.isArray(value)) {
		return value.map(toReceived)
	}
	if (typeof value === 'object') {
		const result: Record<string, unknown> = {}
		for (const name of Object.keys(value as object)) {
			const item = (value as Record<string, unknown>)[name]
			if (item !== undefined) {
				result[name] = toReceived(item)
			}
		}
		return result
	}
	return value
}

/**
 * Serve the API on `port`, with the control endpoints of the conformance suite.
 *
 * `mountApi` registers the generated API on the app that it receives. The harness
 * serves that app under `/api/v1`, with what an application gives a generated API:
 * the extended query parser for object parameters, the body parsers, a cookie
 * parser, and Passport with login sessions. The generated server asks Passport for
 * a login session for a basic scheme, unless the spec turns sessions off.
 */
export function serve(port: number, mountApi: (api: express.Express) => void): void {
	const app = express()

	app.post('/__conformance/case', express.text({ type: '*/*' }), (req, res) => {
		cases.push({ id: String(req.body), calls: [] })
		res.status(204).send()
	})
	app.get('/__conformance/results', (_req, res) => {
		res.json({ cases })
	})

	const api = express()
	api.set('query parser', 'extended')
	api.use(express.json())
	api.use(express.urlencoded({ extended: true }))
	api.use(express.text())
	api.use(express.raw({ type: 'application/octet-stream' }))
	api.use(cookieParser())
	api.use(session({ secret: 'conformance', resave: false, saveUninitialized: false }))
	api.use(passport.initialize())
	api.use(passport.session())
	passport.serializeUser((user, done) => done(null, user))
	passport.deserializeUser((user: Express.User, done) => done(null, user))
	mountApi(api)
	app.use('/api/v1', api)

	app.listen(port, '127.0.0.1')
}
