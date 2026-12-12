import { CodegenEncodingStyle, CodegenGeneratorContext, CodegenParameter, CodegenParameterEncoding, CodegenSchemaUsage } from '@openapi-generator-plus/types'
import {
	className,
	isArray,
	isBoolean,
	isDate,
	isDateTime,
	isEnum,
	isInteger,
	isNumber,
	isObject,
	isString,
	isTime,
} from '@openapi-generator-plus/template-utils'
import { fromRequest } from './fromRequest'

/**
 * A reference to the function that parses the raw input for a parameter, wrapped
 * in `allowUndefined` when the parameter isn't required.
 */
export function parseType(generatorContext: CodegenGeneratorContext, param: CodegenParameter, prefix: string): string {
	const parse = isArray(param) ? arrayParseFunction(generatorContext, param, prefix) : parseFunction(generatorContext, param, prefix)
	return param.required ? parse : `${prefix}allowUndefined(${parse})`
}

/**
 * A reference to the function that parses an array parameter. A parameter with all its items in
 * one value has the items split at the delimiter of its style first. Each item is text, so a
 * primitive item is parsed from its text.
 */
function arrayParseFunction(generatorContext: CodegenGeneratorContext, param: CodegenParameter, prefix: string): string {
	const component = param.schema.component!
	const item = isPrimitive(component) ? parseFunction(generatorContext, component, prefix) : fromRequest(generatorContext, component.schema, prefix)
	const parse = `${prefix}arrayFromRequest${component.nullable ? 'WithNullable' : ''}(${item})`
	const delimiter = arrayDelimiter(param.encoding)
	return delimiter ? `${prefix}delimitedArrayFromRequest(${delimiter}, ${parse})` : parse
}

/**
 * The JavaScript literal of the delimiter between the items of an array parameter with `encoding`,
 * or `undefined` when the parameter has one value for each item. The simple style allows space
 * around each comma, as a header can have.
 */
function arrayDelimiter(encoding: CodegenParameterEncoding): string | undefined {
	if (encoding.explode) {
		return undefined
	}
	switch (encoding.style) {
		case CodegenEncodingStyle.FORM:
			return '\',\''
		case CodegenEncodingStyle.SIMPLE:
			return '/\\s*,\\s*/'
		case CodegenEncodingStyle.PIPE_DELIMITED:
			return '\'|\''
		case CodegenEncodingStyle.SPACE_DELIMITED:
			return '\' \''
		default:
			return undefined
	}
}

/** Returns true when a value with the schema of `usage` is parsed from text by one of the parse functions. */
function isPrimitive(usage: CodegenSchemaUsage): boolean {
	return isBoolean(usage) || isInteger(usage) || isNumber(usage) || isString(usage) || isDate(usage) || isTime(usage) || isDateTime(usage)
}

function parseFunction(generatorContext: CodegenGeneratorContext, param: CodegenSchemaUsage, prefix: string): string {
	const generator = generatorContext.generator()
	if (isBoolean(param)) {
		return `${prefix}parseBoolean`
	} else if (isInteger(param)) {
		return `${prefix}parseInteger`
	} else if (isNumber(param)) {
		return `${prefix}parseNumber`
	} else if (isString(param)) {
		return `${prefix}parseString`
	} else if (isDate(param)) {
		return `${prefix}parseDate`
	} else if (isTime(param)) {
		return `${prefix}parseTime`
	} else if (isDateTime(param)) {
		return `${prefix}parseDateTime`
	} else if (isObject(param)) {
		return `${prefix}model${className(generator, param.nativeType)}FromRequest`
	} else if (isEnum(param)) {
		return `${prefix}enum${className(generator, param.nativeType)}FromRequest`
	} else {
		return `${prefix}parseUnsupported`
	}
}
