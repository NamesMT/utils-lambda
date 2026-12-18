import type { InvokeCommandOutput } from '@aws-sdk/client-lambda'
import type { APIGatewayProxyEvent, APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda'
import type { InputType } from 'node:zlib'
import type { PartialDeep, PickDeep } from 'type-fest'
import type { LambdaRequestEvent } from './types'
import { Buffer, isUtf8 } from 'node:buffer'
import { promisify } from 'node:util'
import { brotliCompress, brotliCompressSync, brotliDecompress, brotliDecompressSync, gunzip, gunzipSync, gzip, gzipSync, constants as zlibConstants } from 'node:zlib'
import { DetailedError, objectPick } from '@namesmt/utils'
import { destr } from 'destr'

/**
 * Creates a sample event that are compatible with most router engine for testing purposes.
 */
export function fakeEvent(method: string, path: string, spread?: Record<string, any>): ReturnType<typeof fakeEventV2> & ReturnType<typeof fakeEventV1> {
  // @ts-expect-error requestContext is incompatible, just ignore it
  return {
    ...fakeEventV2(method, path),
    ...fakeEventV1(method, path),
    ...spread,
  }
}

/**
 * Creates a sample event that are compatible with most router engine for testing purposes.
 * 
 * Specifically v2 request payload
 */
export function fakeEventV2(method: string, path: string, spread?: Record<string, any>): PickDeep<APIGatewayProxyEventV2, 'rawPath' | 'requestContext.http.method'> & PartialDeep<APIGatewayProxyEventV2> {
  return {
    rawPath: path,
    requestContext: {
      http: {
        method,
      },
    },
    ...spread,
  }
}

/**
 * Creates a sample event that are compatible with most router engine for testing purposes.
 * 
 * Specifically v1 request payload
 */
export function fakeEventV1(method: string, path: string, spread?: Record<string, any>): Pick<APIGatewayProxyEvent, 'path' | 'httpMethod'> & PartialDeep<APIGatewayProxyEvent> {
  return {
    path,
    httpMethod: method,
    ...spread,
  }
}

/**
 * Get the method and url from a request-based event
 */
export function eventMethodUrl(event: LambdaRequestEvent): [string, string] {
  if ('rawPath' in event) {
    return [event.requestContext.http.method, event.rawPath]
  }
  else if ('httpMethod' in event) {
    return [event.httpMethod, event.path]
  }
  else if ('method' in event) {
    return [event.method, event.path]
  }
  else {
    throw new Error('Invalid event')
  }
}

/**
 * This utility picks the following keys from the event: routeKey, rawPath, rawQueryString, headers, requestContext, isBase64Encoded
 *
 * @param event - the API Gateway v2 event to pick context from
 * @param options - control which fields are picked
 * @param options.minimal - pick only: routeKey, rawPath, headers, requestContext.http.method
 */
export function pickEventContextV2<M extends boolean = false>(event: APIGatewayProxyEventV2, options?: { minimal?: M }): PickDeep<
  APIGatewayProxyEventV2,
  M extends false
    ? ('routeKey' | 'rawPath' | 'rawQueryString' | 'headers' | 'requestContext' | 'isBase64Encoded')
    : ('routeKey' | 'rawPath' | 'headers' | 'requestContext.http.method')
>
export function pickEventContextV2(event: APIGatewayProxyEventV2, options: { minimal?: boolean } = {}): PickDeep<APIGatewayProxyEventV2, 'routeKey' | 'rawPath' | 'rawQueryString' | 'headers' | 'requestContext' | 'isBase64Encoded'> {
  return options.minimal
    // @ts-expect-error Some weird PickDeep bug
    ? { ...objectPick(event, ['routeKey', 'rawPath', 'rawQueryString', 'headers']), requestContext: { http: { method: event.requestContext?.http?.method } } }
    : objectPick(event, ['routeKey', 'rawPath', 'rawQueryString', 'headers', 'requestContext', 'isBase64Encoded'])
}

interface CompressOptions {
  response?: APIGatewayProxyStructuredResultV2
  acceptEncoding?: string
  level?: number
}

function selectEncoding(header: string): 'br' | 'gzip' {
  const weights = new Map<string, number>()
  for (const item of header.toLowerCase().split(',')) {
    const [name, ...params] = item.split(';').map(part => part.trim())
    if (name !== 'br' && name !== 'gzip' && name !== '*')
      continue
    const match = /^q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(params.join(';'))
    weights.set(name, params.length ? Number(match?.[1] ?? 0) : 1)
  }
  const wildcard = weights.get('*') ?? 0
  const br = weights.get('br') ?? wildcard
  const gz = weights.get('gzip') ?? wildcard
  if (!br && !gz)
    throw new Error(`Unknown 'accept-encoding': '${header}'`)

  // Preserve gzip on explicit ties and Brotli for a wildcard alone.
  return gz > br || (gz === br && weights.has('gzip')) ? 'gzip' : 'br'
}

function encodingKey(response: APIGatewayProxyStructuredResultV2) {
  return Object.keys(response.headers ?? {}).find(key => key.toLowerCase() === 'content-encoding') ?? 'Content-Encoding'
}

function compressedResult(encoding: string, data: Buffer, response?: APIGatewayProxyStructuredResultV2) {
  if (response) {
    response.headers ??= {}
    const headers = response.headers
    const keys = Object.keys(headers)
    const lengthKey = keys.find(key => key.toLowerCase() === 'content-length')
    // API Gateway decodes the base64 envelope before sending the HTTP body.
    if (lengthKey)
      headers[lengthKey] = String(data.byteLength)

    const varyKey = keys.find(key => key.toLowerCase() === 'vary') ?? 'Vary'
    const vary = String(headers[varyKey] ?? '').trim()
    if (!vary.split(',').some(field => ['*', 'accept-encoding'].includes(field.trim().toLowerCase())))
      headers[varyKey] = vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding'

    headers[encodingKey(response)] = encoding
    response.body = data.toString('base64')
    response.isBase64Encoded = true
  }
  return { encoding, data }
}

/** Compress once using the highest-weight supported encoding, optionally updating the response. */
export async function compressV2(data: InputType, { response, acceptEncoding = '*', level = 1 }: CompressOptions): Promise<{ encoding: string, data: Buffer }> {
  const encoding = selectEncoding(acceptEncoding)
  const compressed = encoding === 'br'
    ? await promisify(brotliCompress)(data, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: level } })
    : await promisify(gzip)(data, { level })
  return compressedResult(encoding, compressed, response)
}

/** Synchronous equivalent of compressV2. */
export function compressV2Sync(data: InputType, { response, acceptEncoding = '*', level = 1 }: CompressOptions): { encoding: string, data: Buffer } {
  const encoding = selectEncoding(acceptEncoding)
  const compressed = encoding === 'br'
    ? brotliCompressSync(data, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: level } })
    : gzipSync(data, { level })
  return compressedResult(encoding, compressed, response)
}

export async function decompress(compressedData: string | Buffer, options: { contentEncoding: string }): Promise<string> {
  const {
    contentEncoding,
  } = options

  if (typeof compressedData === 'string')
    compressedData = Buffer.from(compressedData, 'base64')

  if (contentEncoding === 'br')
    return (await promisify(brotliDecompress)(compressedData)).toString()

  if (contentEncoding === 'gzip')
    return (await promisify(gunzip)(compressedData)).toString()

  throw new Error(`Unknown contentEncoding: '${contentEncoding}'`)
}

export function decompressSync(compressedData: string | Buffer, options: { contentEncoding: string }): string {
  const {
    contentEncoding,
  } = options

  if (typeof compressedData === 'string')
    compressedData = Buffer.from(compressedData, 'base64')

  if (contentEncoding === 'br')
    return brotliDecompressSync(compressedData).toString()

  if (contentEncoding === 'gzip')
    return gunzipSync(compressedData).toString()

  throw new Error(`Unknown contentEncoding: '${contentEncoding}'`)
}

function responseCoding(response: APIGatewayProxyStructuredResultV2) {
  const coding = response.headers?.[encodingKey(response)]?.toString().trim().toLowerCase()
  return coding === 'identity' ? undefined : coding
}

function parseUncompressed<R extends APIGatewayProxyStructuredResultV2>(response: R): R {
  let body = response.body
  if (!body)
    return { ...response }

  if (response.isBase64Encoded) {
    const type = Object.entries(response.headers ?? {}).find(([name]) => name.toLowerCase() === 'content-type')?.[1]
    const mime = String(type ?? '').split(';', 1)[0].trim().toLowerCase()
    // A base64 string can itself be valid JSON. Preserve opaque payloads verbatim.
    if (!mime.startsWith('text/') && !/[/+](?:json|xml)$/.test(mime))
      return { ...response }
    const bytes = Buffer.from(body, 'base64')
    if (!isUtf8(bytes))
      return { ...response }
    body = bytes.toString()
  }
  return { ...response, body: destr(body) }
}

/** Decode a Lambda text response, retaining the original transport metadata. */
export function decodeResponseV2Sync<R extends APIGatewayProxyStructuredResultV2>(response: R): R {
  const contentEncoding = responseCoding(response)
  if (!contentEncoding || !response.body)
    return parseUncompressed(response)

  return { ...response, body: destr(decompressSync(response.body, { contentEncoding })) }
}

/** Async equivalent of {@link decodeResponseV2Sync}. */
export async function decodeResponseV2<R extends APIGatewayProxyStructuredResultV2>(response: R): Promise<R> {
  const contentEncoding = responseCoding(response)
  if (!contentEncoding || !response.body)
    return parseUncompressed(response)

  return { ...response, body: destr(await decompress(response.body, { contentEncoding })) }
}

/**
 * Decodes a lambda {@link InvokeCommandOutput} payload
 */
export function decodePayload(payload: InvokeCommandOutput['Payload'], options: { parse?: boolean } = {}) {
  const {
    parse = true,
  } = options

  if (!payload)
    throw new DetailedError('Empty payload', { log: payload })

  const stringPayload = Buffer.from(payload).toString()

  return parse ? JSON.parse(stringPayload) : stringPayload
}
