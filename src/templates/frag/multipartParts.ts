import { CodegenContent, CodegenGeneratorContext, CodegenObjectSchema, CodegenSchema, CodegenSchemaPurpose, isCodegenArraySchema } from '@openapi-generator-plus/types'
import { isBoolean, isFile, isInteger, isNumber, stringLiteral } from '@openapi-generator-plus/template-utils'
import { valueSchemaForMetadataSchema } from '@openapi-generator-plus/utils'
import * as idx from '@openapi-generator-plus/indexed-type'

/**
 * Returns the statements that convert the text parts of a multipart request body, in `body`,
 * to the values that the schema of `content` describes.
 *
 * A multipart request carries every text part as a string. Use this before the request body
 * is validated, because the validation expects a number, a boolean or an object where the
 * schema has one. A part that the request does not include stays absent. File parts do not
 * change.
 */
export function multipartPartConversions(generatorContext: CodegenGeneratorContext, content: CodegenContent, body: string): string[] {
	const properties = (content.schema as CodegenObjectSchema | null)?.properties
	if (!properties) {
		return []
	}

	const results: string[] = []
	for (const name in properties) {
		const schema = partValueSchema(properties[name].schema)
		if (!schema) {
			continue
		}

		const encoding = content.encoding ? idx.get(content.encoding.properties, name) : undefined
		const convert = encoding && isJsonMediaType(encoding.contentType) ? 'v.parseMultipartJson' : partConverter(schema)
		if (convert) {
			results.push(`v.convertMultipartPart(${body}, 'body', ${stringLiteral(generatorContext, name)}, ${convert})`)
		}
	}
	return results
}

/**
 * Returns the schema of the value of a part, or `undefined` if the part holds files.
 */
function partValueSchema(schema: CodegenSchema): CodegenSchema | undefined {
	const valueSchema = schema.purpose === CodegenSchemaPurpose.METADATA ? valueSchemaForMetadataSchema(schema) : schema
	if (!valueSchema || isFile(valueSchema)) {
		return undefined
	}
	if (isCodegenArraySchema(valueSchema) && valueSchema.component && isFile(valueSchema.component.schema)) {
		return undefined
	}
	return valueSchema
}

/**
 * Returns a reference to the function that converts the text of a part to a value of `schema`, or
 * `null` if the text is already the value. The default encodings of OpenAPI apply: a primitive is
 * plain text, an object is JSON, and an array is one part for each item.
 */
function partConverter(schema: CodegenSchema): string | null {
	if (isBoolean(schema)) {
		return 'v.parseBoolean'
	} else if (isInteger(schema)) {
		return 'v.parseInteger'
	} else if (isNumber(schema)) {
		return 'v.parseNumber'
	} else if (isCodegenArraySchema(schema)) {
		const component = schema.component ? partConverter(schema.component.schema) : null
		return `v.parseMultipartArray(${component ?? 'v.parseMultipartText'})`
	} else if (isPlainText(schema)) {
		return null
	} else {
		return 'v.parseMultipartJson'
	}
}

/**
 * Returns true when the default encoding of a part with `schema` is plain text that needs no conversion.
 */
function isPlainText(schema: CodegenSchema): boolean {
	return schema.type === 'string'
}

/**
 * Returns true when `mediaType` is JSON, or a media type with a JSON structured syntax suffix.
 */
function isJsonMediaType(mediaType: string): boolean {
	return /^application\/(.+\+)?json\s*(;.*)?$/i.test(mediaType)
}
