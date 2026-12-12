import { CodegenGeneratorContext } from '@openapi-generator-plus/types'
import { DateApproach } from '@openapi-generator-plus/typescript-generator-common'
import { ts } from '@openapi-generator-plus/template-utils'
import { header } from './header'
import { nestedValidation } from './nestedValidation'
import { DocumentContext } from './types'

export function validation(generatorContext: CodegenGeneratorContext, ctx: DocumentContext): string {
	const native = ctx.dateApproach === DateApproach.Native
	const dateTimeType = native ? 'Date' : 'string'

	return ts`
${header(ctx)}

import { Express, Request, Response, NextFunction } from 'express'
import { Api } from './models'
import { ApiOptions } from './types'

type ToFromRequestFunction<T> = (name: string, value: any) => T
type MapOf<T> = { [name: string]: T }

let __options: ApiOptions | undefined

export function setValidationOptions(options: ApiOptions | undefined) {
	__options = options
}

/**
 * A conditional type to convert an interface model to the equivalent serialized model.
 * We may represent dates as Date objects in our object model, but we must translate
 * them to strings for the serialized model.
 */
type ToResponse<T> =
	T extends Date ? string
	: T extends object ? {
		[P in keyof T]: ToResponse<T[P]>
	}
	: T extends (infer R)[] ? ToResponse<R>[]
	: T

export function arrayFromRequest<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<T[]> {
	return function(name: string, value: any) {
		if (typeof value !== 'object' || typeof value.length !== 'number') {
			throw \`Invalid type for \${name}: expected array got \${typeof value}\`
		}

		const result: T[] = []
		for (const el of value) {
			result.push(next(name, el))
		}
		return result
	}
}

/**
 * Returns a function that splits the text of a parameter with all its items in one value at \`delimiter\`,
 * and then reads the items with \`next\`. An empty value has no items. A value that is already an array,
 * such as a query parameter that the request repeats, does not change.
 */
export function delimitedArrayFromRequest<T>(delimiter: string | RegExp, next: ToFromRequestFunction<T[]>): ToFromRequestFunction<T[]> {
	return function(name: string, value: any) {
		if (typeof value === 'string') {
			return next(name, value === '' ? [] : value.split(delimiter))
		}
		return next(name, value)
	}
}

/**
 * The error for a request body with a content type that the operation does not accept.
 */
export class UnsupportedMediaTypeError extends Error {
}

export function arrayFromRequestWithNullable<T>(next: ToFromRequestFunction<T | null>): ToFromRequestFunction<(T | null)[]> {
	return function(name: string, value: any) {
		if (typeof value !== 'object' || typeof value.length !== 'number') {
			throw \`Invalid type for \${name}: expected array got \${typeof value}\`
		}

		const result: (T | null)[] = []
		for (const el of value) {
			if (value === null) {
				result.push(null)
			} else {
				result.push(next(name, el))
			}
		}
		return result
	}
}

export function arrayToResponse<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<T[]> {
	return arrayFromRequest(next)
}

export function arrayToResponseWithNullable<T>(next: ToFromRequestFunction<T | null>): ToFromRequestFunction<(T | null)[]> {
	return arrayFromRequestWithNullable(next)
}

export function mapFromRequest<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<MapOf<T>> {
	return function(name: string, value: any) {
		if (typeof value !== 'object') {
			throw \`Invalid type for \${name}: expected object got \${typeof value}\`
		}

		const result: MapOf<T> = {}
		for (const key in value) {
			if (value.hasOwnProperty(key)) {
				result[key] = next(name, value[key])
			}
		}
		return result
	}
}

export function mapToResponse<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<MapOf<T>> {
	return mapFromRequest(next)
}

export function allowNull<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<T | null> {
	return function(name: string, value: any) {
		if (value === null) {
			return null
		}
		return next(name, value)
	}
}

export function allowUndefined<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<T | undefined> {
	return function(name: string, value: any) {
		if (value === undefined) {
			return undefined
		}
		return next(name, value)
	}
}

export function allowNullOrUndefined<T>(next: ToFromRequestFunction<T>): ToFromRequestFunction<T | null | undefined> {
	return function(name: string, value: any) {
		if (value === null) {
			return null
		}
		if (value === undefined) {
			return undefined
		}
		return next(name, value)
	}
}

/**
 * Check that a value is one of the allowed values, such as the values of a discriminator that name a schema.
 */
export function oneOfValues<T>(name: string, value: any, values: readonly T[]): T {
	if (values.indexOf(value) === -1) {
		throw \`Invalid value for \${name}: expected one of \${values.join(', ')} got \${value}\`
	}
	return value
}

export function unsupportedFromRequest(name: string, value: any): unknown {
	if (value === undefined) {
		throw \`Invalid type for \${name}: expected unknown got undefined\`
	}
	return value
}

export function unsupportedToResponse(name: string, value: unknown): any {
	return unsupportedFromRequest(name, value)
}

export function parseUnsupported(name: string, value: any): unknown {
	if (value === undefined) {
		throw \`Invalid value for \${name}: expected unknown got undefined\`
	}
	return value
}

export function nullFromRequest(name: string, value: any): null {
	if (value !== null) {
		throw \`Invalid type for \${name}: expected null got \${typeof value}\`
	}
	return null
}

export function nullToResponse(name: string, value: null): null {
	return nullFromRequest(name, value)
}

export function booleanFromRequest(name: string, value: any): boolean {
	if (typeof value !== 'boolean') {
		throw \`Invalid type for \${name}: expected boolean got \${typeof value}\`
	}
	return value
}

export function booleanToResponse(name: string, value: boolean): any {
	return booleanFromRequest(name, value)
}

export function parseBoolean(name: string, value: any): boolean {
	if (value === 'true') {
		return true
	} else if (value === 'false') {
		return false
	} else {
		throw \`Invalid value for \${name}: expected boolean got "\${value}"\`
	}
}

export function stringFromRequest(name: string, value: any): string {
	if (typeof value !== 'string') {
		throw \`Invalid type for \${name}: expected string got \${typeof value}\`
	}
	return value
}

export function stringToResponse(name: string, value: string): any {
	return stringFromRequest(name, value)
}

export function binaryFromRequest(name: string, value: any): Buffer {
	if (typeof value !== 'string') {
		throw \`Invalid type for \${name}: expected string got \${typeof value}\`
	}
	return Buffer.from(value, 'base64')
}

export function binaryToResponse(name: string, value: string | Buffer): string {
	if (typeof value === 'string') {
		return value
	} else {
		return value.toString('base64')
	}
}

export function parseString(name: string, value: any): string {
	if (value === undefined) {
		throw \`Invalid value for \${name}: expected string got undefined\`
	}
	if (typeof value === 'string') {
		return value
	}
	if (typeof value === 'object' && typeof value.length === 'number') {
		if (value.length > 0) {
			return value[0]
		}
	}

	throw \`Invalid value for \${name}: expected string got \${typeof value}\`
}

export function integerFromRequest(name: string, value: any): number {
	if (typeof value !== 'number') {
		throw \`Invalid type for \${name}: expected number got \${typeof value}\`
	}
	if (isNaN(value)) {
		throw \`Invalid NaN for \${name}\`
	}
	if (Math.floor(value) !== value) {
		throw \`Invalid value for \${name}: expected integer got "\${value}"\`
	}
	return value
}

export function integerToResponse(name: string, value: number): any {
	return integerFromRequest(name, value)
}

export function parseInteger(name: string, value: any): number {
	if (typeof value === 'object' && typeof value.length === 'number' && value.length > 0) {
		value = value[0]
	}
	if (typeof value === 'string') {
		if (value.indexOf('.') !== -1) {
			throw \`Invalid value for \${name}: expected integer got "\${value}"\`
		}

		const result = parseInt(value, 10)
		if (isNaN(result)) {
			throw \`Invalid value for \${name}: expected integer got "\${value}"\`
		}
		return result
	}
	throw \`Invalid value for \${name}: expected integer got \${typeof value}\`
}

export function numberFromRequest(name: string, value: any): number {
	if (typeof value !== 'number') {
		throw \`Invalid type for \${name}: expected number got \${typeof value}\`
	}
	if (isNaN(value)) {
		throw \`Invalid NaN for \${name}\`
	}
	return value
}

export function numberToResponse(name: string, value: number): any {
	return numberFromRequest(name, value)
}

export function parseNumber(name: string, value: any): number {
	if (typeof value === 'object' && typeof value.length === 'number' && value.length > 0) {
		value = value[0]
	}
	if (typeof value === 'string') {
		const result = parseFloat(value)
		if (isNaN(result)) {
			throw \`Invalid value for \${name}: expected float got "\${value}"\`
		}
		return result
	}
	throw \`Invalid value for \${name}: expected number got \${typeof value}\`
}

export function dateFromRequest(name: string, value: any): string {
	if (typeof value !== 'string') {
		throw \`Invalid type for \${name}: expected string got \${typeof value}\`
	}
	if (!value.match(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)) {
		throw \`Invalid value for \${name}: expected valid date string got "\${value}"\`
	}
	return value
}

export function parseDate(name: string, value: any): string {
	return dateFromRequest(name, value)
}

export function dateToResponse(name: string, value: string): string {
	return dateFromRequest(name, value)
}

export function dateTimeFromRequest(name: string, value: any): ${dateTimeType} {
	if (typeof value !== 'string') {
		throw \`Invalid type for \${name}: expected string got \${typeof value}\`
	}
	if (!value.match(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2}(\\.[0-9]+)?)?(Z|(\\+|-)[0-9]{2}(:?[0-9]{2})?)$/)) {
		throw \`Invalid value for \${name}: expected valid datetime string got "\${value}"\`
	}
	${native ? 'return new Date(value)' : 'return value'}
}

export function parseDateTime(name: string, value: any): ${dateTimeType} {
	return dateTimeFromRequest(name, value)
}

export function dateTimeToResponse(name: string, value: ${dateTimeType}): string {
	${native ? ts`
if (typeof value !== 'object' || typeof value.toISOString !== 'function') {
	throw \`Invalid type for \${name}: expected Date got \${typeof value}\`
}
return value.toISOString()` : 'return dateTimeFromRequest(name, value)'}
}

export function timeFromRequest(name: string, value: any): string {
	if (typeof value !== 'string') {
		throw \`Invalid type for \${name}: expected string got \${typeof value}\`
	}
	if (!value.match(/^[0-9]{2}:[0-9]{2}(:[0-9]{2}(\\.[0-9]+)?)?$/)) {
		throw \`Invalid value for \${name}: expected valid time string got "\${value}"\`
	}
	return value
}

export function parseTime(name: string, value: any): string {
	return timeFromRequest(name, value)
}

export function timeToResponse(name: string, value: string): string {
	return timeFromRequest(name, value)
}

export function verifyMinimumFiles(fieldName: string, minFileCount: number): (req: Request, res: Response, next: NextFunction) => void {
	return function(req: Request, res: Response, next: NextFunction) {
		/* A request body can have contents that are not multipart, and those requests do not contain files */
		if (!req.is('multipart/*')) {
			next()
		} else if (!req.files || Array.isArray(req.files) || (req.files[fieldName] && req.files[fieldName].length < minFileCount)) {
			res.status(400).send(\`The field '\${fieldName}' requires a minimum of \${minFileCount} file(s)\`)
		} else {
			next()
		}
	}
}

/**
 * Converts the part \`key\` of the multipart request body \`body\` with \`convert\`, if the request includes the part.
 */
export function convertMultipartPart(body: Record<string, any>, name: string, key: string, convert: (name: string, value: any) => any): void {
	if (body[key] !== undefined) {
		body[key] = convert(\`\${name}.\${key}\`, body[key])
	}
}

/**
 * Moves the content of the file parts named \`key\` in \`files\` to \`body\` as text. Use this for a part whose
 * schema is not a file, because a client can send any part with a file name, as a browser does for a Blob.
 * An array part keeps the text parts that come without a file name before the others.
 */
export function filePartsToText(body: Record<string, any>, files: Record<string, Express.Multer.File[]>, key: string, isArray: boolean): void {
	const parts = files[key]
	if (!parts) {
		return
	}
	const texts = parts.map(part => part.buffer.toString('utf-8'))
	if (isArray) {
		const existing = body[key] === undefined ? [] : Array.isArray(body[key]) ? body[key] : [body[key]]
		body[key] = [...existing, ...texts]
	} else {
		body[key] = texts[0]
	}
}

/**
 * Returns the text of a multipart part without a change.
 */
export function parseMultipartText(name: string, value: any): any {
	return value
}

/**
 * Returns the value of a multipart part that holds JSON.
 */
export function parseMultipartJson(name: string, value: any): any {
	if (typeof value !== 'string') {
		throw \`Invalid type for \${name}: expected JSON text got \${typeof value}\`
	}
	try {
		return JSON.parse(value)
	} catch (error) {
		throw \`Invalid JSON for \${name}\`
	}
}

/**
 * Returns a function that converts the parts of a multipart array, with one part for each item.
 * A request with a single part for the array gives a single value, so the function puts it in an array.
 */
export function parseMultipartArray(convert: (name: string, value: any) => any): (name: string, value: any) => any[] {
	return function(name: string, value: any) {
		const values = Array.isArray(value) ? value : [value]
		return values.map((item, index) => convert(\`\${name}[\${index}]\`, item))
	}
}

export function fileFromRequest(name: string, value: Express.Multer.File): any {
	if (typeof value !== 'object') {
		throw \`Invalid type for \${name}: expected object got \${typeof value}\`
	}
	if (typeof value.fieldname !== 'string') {
		throw \`Invalid type for \${name}.fieldname: expected string got \${typeof value.fieldname}\`
	}
	if (typeof value.originalname !== 'string') {
		throw \`Invalid type for \${name}.originalname: expected string got \${typeof value.originalname}\`
	}
	if (typeof value.mimetype !== 'string') {
		throw \`Invalid type for \${name}.mimetype: expected string got \${typeof value.mimetype}\`
	}
	if (typeof value.size !== 'number') {
		throw \`Invalid type for \${name}.size: expected number got \${typeof value.size}\`
	}
	return value
}

/* Model conversion functions */
${nestedValidation(generatorContext, ctx)}
`
}
