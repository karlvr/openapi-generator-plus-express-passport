import { CodegenContent, CodegenObjectSchema, CodegenOperation, CodegenProperties, CodegenSchemaPurpose, CodegenSchemaType, isCodegenArraySchema, isCodegenObjectLikeSchema } from '@openapi-generator-plus/types'
import { valueSchemaForMetadataSchema } from '@openapi-generator-plus/utils'

/**
 * An interface representing properties for uploading files in a multipart/form-data request.
 */
export interface FileUploadProperty {
	/** Name of the file upload property. */
	name: string
	/** Minimum number of files required if the property takes an array of files. */
	minCount: number | null
	/** Maximum number of files required if the property takes an array of files. */
	maxCount: number | null
	/** Is the file upload property an array of files? */
	isArray: boolean
}

/** The file-upload properties among `properties`, in declaration order. */
export function fileUploadProperties(properties: CodegenProperties | null): FileUploadProperty[] {
	const results: FileUploadProperty[] = []
	if (!properties) {
		return results
	}

	for (const prop in properties) {
		const property = properties[prop]

		if (property.schema.purpose !== CodegenSchemaPurpose.METADATA) {
			continue
		}

		const valueSchema = valueSchemaForMetadataSchema(property.schema)

		if (isCodegenObjectLikeSchema(property.schema) && valueSchema?.schemaType === CodegenSchemaType.FILE) {
			results.push({
				name: prop,
				minCount: null,
				maxCount: 1,
				isArray: false,
			})
		} else if (isCodegenArraySchema(property.schema) && valueSchema?.schemaType === CodegenSchemaType.FILE) {
			results.push({
				name: prop,
				minCount: property.schema.minItems,
				maxCount: property.schema.maxItems,
				isArray: true,
			})
		}
	}

	return results
}

/**
 * Returns the first multipart content of the request body of `operation`, or `null` if its request body
 * does not have a multipart content. A request body can have a multipart content that is not its
 * default content.
 */
export function multipartContent(operation: CodegenOperation): CodegenContent | null {
	return operation.requestBody?.contents.find(content => content.mediaType.mimeType.match('^multipart/.*')) ?? null
}

/** The file-upload properties of the multipart content of the request body of `operation`, in declaration order. */
export function operationFileUploadProperties(operation: CodegenOperation): FileUploadProperty[] {
	const schema = multipartContent(operation)?.schema as CodegenObjectSchema | null | undefined
	return fileUploadProperties(schema?.properties ?? null)
}

/**
 * Returns true when any of `operations` has a request body with a multipart content.
 */
export function containsMultipartOperation(operations: CodegenOperation[]): boolean {
	return operations.some(operation => multipartContent(operation) !== null)
}

/**
 * An interface representing a part of a multipart/form-data request whose schema is not a file.
 */
export interface TextPartProperty {
	/** Name of the part. */
	name: string
	/** Is the part an array, with one part for each item? */
	isArray: boolean
}

/** The parts among `properties` whose schema is not a file, in declaration order. */
export function textPartProperties(properties: CodegenProperties | null): TextPartProperty[] {
	if (!properties) {
		return []
	}
	const files = new Set(fileUploadProperties(properties).map(p => p.name))
	return Object.keys(properties).filter(name => !files.has(name)).map(name => ({
		name,
		isArray: isCodegenArraySchema(properties[name].schema),
	}))
}

/** The parts of the multipart content of the request body of `operation` whose schema is not a file, in declaration order. */
export function operationTextPartProperties(operation: CodegenOperation): TextPartProperty[] {
	const schema = multipartContent(operation)?.schema as CodegenObjectSchema | null | undefined
	return textPartProperties(schema?.properties ?? null)
}
