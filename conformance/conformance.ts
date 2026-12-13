/* eslint-disable */
import { Express, Request } from 'express'
import passport from 'passport'
import registerApi from '../index'
import { Api } from '../models'
import * as t from '../types'
import { ResponseErrorResponse } from '../api/response/types'
import { currentCase, file, record, serve } from './harness'

/**
 * The implementation of the `conformance` suite for a generated Express and Passport
 * server.
 *
 * Each operation records what it received, in the form that the suite's cases
 * expect, and returns the response that the current case needs.
 */

/** The date-time of the response models. Keep it the same as `WHEN` in the suite. */
const WHEN = new Date('2020-01-02T03:04:05.678Z')

/** The date of the response models. Keep it the same as `DAY` in the suite. */
const DAY = '2020-01-02'

/** The credentials that the security schemes accept. Keep them the same as `CREDENTIALS` in the suite. */
const CREDENTIALS = {
	apiKeyHeader: 'header-key',
	apiKeyQuery: 'query-key',
	bearerToken: 'bearer-token',
	basicUsername: 'basic-user',
	basicPassword: 'basic-secret',
}

function responseObject(): Api.ResponseObject {
	return { name: 'n', count: 2, when: WHEN, day: DAY }
}

function otherResponseObject(): Api.ResponseObject {
	return { name: 'm', count: 3, when: WHEN, day: DAY }
}

/**
 * A Passport strategy that authenticates a request when `check` returns true for it.
 */
function credentialStrategy(name: string, check: (req: Request) => boolean): passport.Strategy {
	return {
		name,
		authenticate(this: any, req: Request) {
			if (check(req)) {
				this.success({ scheme: name })
			} else {
				this.fail(401)
			}
		},
	}
}

/** The `Basic` credential that the basic scheme accepts. */
const BASIC = `Basic ${Buffer.from(`${CREDENTIALS.basicUsername}:${CREDENTIALS.basicPassword}`).toString('base64')}`

passport.use('apiKeyHeader', credentialStrategy('apiKeyHeader', req => req.get('X-Api-Key') === CREDENTIALS.apiKeyHeader))
passport.use('apiKeyQuery', credentialStrategy('apiKeyQuery', req => req.query.api_key === CREDENTIALS.apiKeyQuery))
passport.use('bearerAuth', credentialStrategy('bearerAuth', req => req.get('Authorization') === `Bearer ${CREDENTIALS.bearerToken}`))
passport.use('basicAuth', credentialStrategy('basicAuth', req => req.get('Authorization') === BASIC))

const impl: t.ApiImplementation = {
	query: {
		async queryScalars(str, num, dbl, flag, when, day) {
			record('queryScalars', { str, num, dbl, flag, when, day })
			return { status: 200 }
		},
		async queryArrays(formExplode, formNoExplode, pipe, space, dateTimes) {
			record('queryArrays', { formExplode, formNoExplode, pipe, space, dateTimes })
			return { status: 200 }
		},
		async queryObjects(explode, noExplode, deep) {
			record('queryObjects', { explode, noExplode, deep })
			return { status: 200 }
		},
		async queryHeaders(xText, xNumbers) {
			record('queryHeaders', { 'X-Text': xText, 'X-Numbers': xNumbers })
			return { status: 200 }
		},
		async queryCookies(sessionId, theme) {
			record('queryCookies', { sessionId, theme })
			return { status: 200 }
		},
		async queryRequired(needed, optional, xNeeded) {
			record('queryRequired', { needed, optional, 'X-Needed': xNeeded })
			return { status: 200 }
		},
		async queryDelimited(ids, pipeNumbers, spaceNumbers) {
			record('queryDelimited', { ids, pipeNumbers, spaceNumbers })
			return { status: 200 }
		},
		async queryPathSegment(value) {
			record('queryPathSegment', { value })
			return { status: 200 }
		},
	},
	root: {
		async root() {
			record('root')
			return { status: 204 }
		},
	},
	form: {
		async formScalars(request) {
			record('formScalars', { body: request })
			return { status: 200 }
		},
		async formArrays(request) {
			record('formArrays', { body: request })
			return { status: 200 }
		},
		async formObjects(request) {
			record('formObjects', { body: request })
			return { status: 200 }
		},
		async formDelimitedExplode(request) {
			record('formDelimitedExplode', { body: request })
			return { status: 200 }
		},
		async formOptional(request) {
			record('formOptional', { body: request })
			return { status: 200 }
		},
	},
	multipart: {
		async multipartParts(request) {
			record('multipartParts', {
				body: {
					text: request.text,
					nullableText: request.nullableText,
					json: request.json,
					nullableJson: request.nullableJson,
					file: request.file ? file(request.file.value) : undefined,
					nullableFile: request.nullableFile ? file(request.nullableFile.value) : request.nullableFile,
				},
			})
			return { status: 200 }
		},
		async multipartFiles(request) {
			record('multipartFiles', {
				body: {
					photo: request.photo ? file(request.photo.value) : undefined,
					thumbnails: request.thumbnails ? request.thumbnails.map(part => file(part.value)) : undefined,
				},
			})
			return { status: 200 }
		},
	},
	json: {
		async jsonBody(request) {
			record('jsonBody', { body: request })
			return { status: 200 }
		},
	},
	body: {
		async bodyArray(request) {
			record('bodyArray', { body: request })
			return { status: 200 }
		},
		async bodyText(request) {
			record('bodyText', { body: request })
			return { status: 200 }
		},
		async bodyBinary(request) {
			record('bodyBinary', { body: typeof request === 'string' ? Buffer.from(request) : request })
			return { status: 200 }
		},
		async bodyVariants(request) {
			if (typeof request === 'object' && request !== null && 'image' in request) {
				const upload = request as Api.VariantUpload.MultipartFormData
				record('bodyVariants', { body: { name: upload.name, image: upload.image ? file(upload.image.value) : undefined } })
			} else {
				record('bodyVariants', { body: request })
			}
			return { status: 200 }
		},
		async bodySharedJson(request) {
			record('bodySharedJson', { body: request })
			return { status: 200 }
		},
		async bodySharedForm(request) {
			record('bodySharedForm', { body: request })
			return { status: 200 }
		},
	},
	response: {
		async responseJson() {
			record('responseJson')
			return { status: 200, body: responseObject() }
		},
		async responseNone() {
			record('responseNone')
			return { status: 204 }
		},
		async responseNullable() {
			record('responseNullable')
			return { status: 200, body: { name: 'n', nullableName: null } }
		},
		async responseArray() {
			record('responseArray')
			return { status: 200, body: [responseObject(), otherResponseObject()] }
		},
		async responseHeaders() {
			record('responseHeaders')
			return { status: 200, body: responseObject(), headers: { xTotalCount: 42, xNote: 'a note' } }
		},
		async responseHeaderTypes() {
			record('responseHeaderTypes')
			return { status: 200, body: responseObject(), headers: { xIds: [1, 2], xCount: 3 } }
		},
		async responseError(): Promise<ResponseErrorResponse> {
			record('responseError')
			if (currentCase() === 'response-error-failure') {
				return { status: 400, body: { message: 'too many' }, headers: { xErrorCode: 'E_LIMIT' } }
			}
			return { status: 200, body: responseObject() }
		},
	},
	security: {
		async securityApiKeyHeader() {
			record('securityApiKeyHeader')
			return { status: 200 }
		},
		async securityApiKeyQuery() {
			record('securityApiKeyQuery')
			return { status: 200 }
		},
		async securityBearer() {
			record('securityBearer')
			return { status: 200 }
		},
		async securityBasic() {
			record('securityBasic')
			return { status: 200 }
		},
		async securityAlternatives() {
			record('securityAlternatives')
			return { status: 200 }
		},
		async securityCombined() {
			record('securityCombined')
			return { status: 200 }
		},
		async securityOptional() {
			record('securityOptional')
			return { status: 200 }
		},
	},
}

serve(Number(process.argv[2]), (api: Express) => registerApi(api, impl))
