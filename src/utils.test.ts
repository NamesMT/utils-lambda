import type { APIGatewayProxyEvent, APIGatewayProxyEventV2 } from 'aws-lambda'
import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import {
  compressV2,
  compressV2Sync,
  decodePayload,
  decodeResponseV2,
  decodeResponseV2Sync,
  decompress,
  decompressSync,
  eventMethodUrl,
  fakeEvent,
  fakeEventV1,
  fakeEventV2,
  pickEventContextV2,
} from './index'

describe('fakeEvent', () => {
  it('fakeEventV2 builds a v2 request event', () => {
    const event = fakeEventV2('GET', '/hello')
    expect(event.rawPath).toBe('/hello')
    expect(event.requestContext.http.method).toBe('GET')
  })

  it('fakeEventV2 merges custom spread', () => {
    const event = fakeEventV2('POST', '/submit', { body: 'payload' })
    expect(event.rawPath).toBe('/submit')
    expect(event.body).toBe('payload')
  })

  it('fakeEventV1 builds a v1 request event', () => {
    const event = fakeEventV1('GET', '/hello')
    expect(event.path).toBe('/hello')
    expect(event.httpMethod).toBe('GET')
  })

  it('fakeEvent merges v1 and v2 shapes', () => {
    const event = fakeEvent('PUT', '/item/1')
    expect(event.rawPath).toBe('/item/1')
    expect(event.path).toBe('/item/1')
    expect(event.httpMethod).toBe('PUT')
    expect(event.requestContext.http.method).toBe('PUT')
  })
})

describe('eventMethodUrl', () => {
  it('reads method and url from a v2 event', () => {
    const event = { rawPath: '/v2', requestContext: { http: { method: 'GET' } } } as unknown as APIGatewayProxyEventV2
    expect(eventMethodUrl(event)).toEqual(['GET', '/v2'])
  })

  it('reads method and url from a v1 event', () => {
    const event = { path: '/v1', httpMethod: 'DELETE' } as unknown as APIGatewayProxyEvent
    expect(eventMethodUrl(event)).toEqual(['DELETE', '/v1'])
  })

  it('reads a v1 event that also carries rawPath', () => {
    const event = { rawPath: '/stage/v1', path: '/v1', httpMethod: 'GET', requestContext: { stage: 'prod' } } as unknown as APIGatewayProxyEvent
    expect(eventMethodUrl(event)).toEqual(['GET', '/v1'])
  })

  it('throws on an invalid event', () => {
    expect(() => eventMethodUrl({ rawPath: '/x' } as any)).toThrow('Invalid event')
    expect(() => eventMethodUrl({} as any)).toThrow('Invalid event')
  })
})

describe('pickEventContextV2', () => {
  const event = {
    ...fakeEventV2('GET', '/full'),
    rawQueryString: 'a=1',
    routeKey: 'GET /full',
    headers: { 'x-test': 'yes' },
    isBase64Encoded: false,
  } as APIGatewayProxyEventV2

  it('picks the full context by default', () => {
    const picked = pickEventContextV2(event)
    expect(picked).toHaveProperty('routeKey')
    expect(picked).toHaveProperty('rawPath')
    expect(picked).toHaveProperty('rawQueryString')
    expect(picked).toHaveProperty('headers')
    expect(picked).toHaveProperty('requestContext')
    expect(picked).toHaveProperty('isBase64Encoded')
  })

  it('picks the minimal context when requested', () => {
    const picked = pickEventContextV2(event, { minimal: true })
    expect(picked.rawQueryString).toBe('a=1')
    expect(picked.requestContext.http.method).toBe('GET')
  })
})

describe('compressV2 / compressV2Sync', () => {
  it('compresses with gzip and mutates the response', async () => {
    const response: any = {}
    const { encoding, data } = await compressV2('hello world', { response, acceptEncoding: 'gzip' })
    expect(encoding).toBe('gzip')
    expect(Buffer.isBuffer(data)).toBe(true)
    expect(response.body).toBe(data.toString('base64'))
    expect(response.isBase64Encoded).toBe(true)
    expect(response.headers['Content-Encoding']).toBe('gzip')
  })

  it('compresses with brotli when preferred', async () => {
    const { encoding } = await compressV2('hello world', { acceptEncoding: 'br' })
    expect(encoding).toBe('br')
  })

  it('throws on unknown accept-encoding', async () => {
    await expect(compressV2('data', { acceptEncoding: 'identity' })).rejects.toThrow('accept-encoding')
  })

  it('sync variant round-trips with decompressSync', () => {
    const { data } = compressV2Sync('roundtrip', { acceptEncoding: 'gzip' })
    expect(decompressSync(data, { contentEncoding: 'gzip' })).toBe('roundtrip')
  })

  it('async variant round-trips with decompress', async () => {
    const { data } = await compressV2('roundtrip', { acceptEncoding: 'gzip' })
    expect(await decompress(data, { contentEncoding: 'gzip' })).toBe('roundtrip')
  })
})

describe('decodePayload', () => {
  it('parses JSON payload by default', () => {
    const payload = Buffer.from('{"a":1}')
    expect(decodePayload(payload)).toEqual({ a: 1 })
  })

  it('returns the raw string when parse is disabled', () => {
    const payload = Buffer.from('{"a":1}')
    expect(decodePayload(payload, { parse: false })).toBe('{"a":1}')
  })

  it('accepts plain bytes without AWS SDK types', () => {
    expect(decodePayload(new TextEncoder().encode('{"a":1}'))).toEqual({ a: 1 })
  })

  it('throws on empty payload', () => {
    expect(() => decodePayload(undefined)).toThrow()
  })
})

describe('decodeResponseV2 / decodeResponseV2Sync', () => {
  it('leaves an uncompressed body untouched', () => {
    const response = { statusCode: 200, body: '{"ok":true}' } as any
    const decoded = decodeResponseV2Sync(response)
    expect(decoded.body).toEqual({ ok: true })
  })

  it('sync variant decompresses an encoded body', () => {
    const { data } = compressV2Sync('{"ok":true}', { acceptEncoding: 'gzip' })
    const response = {
      statusCode: 200,
      body: data.toString('base64'),
      headers: { 'Content-Encoding': 'gzip' },
      isBase64Encoded: true,
    } as any
    const decoded = decodeResponseV2Sync(response)
    expect(decoded.body).toEqual({ ok: true })
  })

  it('async variant decompresses an encoded body', async () => {
    const { data } = await compressV2('{"ok":true}', { acceptEncoding: 'gzip' })
    const response = {
      statusCode: 200,
      body: data.toString('base64'),
      headers: { 'Content-Encoding': 'gzip' },
      isBase64Encoded: true,
    } as any
    const decoded = await decodeResponseV2(response)
    expect(decoded.body).toEqual({ ok: true })
  })
})

describe('compression negotiation', () => {
  it('accepts a Brotli-only level when the client negotiates gzip', async () => {
    const options = { acceptEncoding: 'gzip', level: 11 }
    for (const { data } of [compressV2Sync('test', options), await compressV2('test', options)])
      expect(decompressSync(data, { contentEncoding: 'gzip' })).toBe('test')
  })

  it.each([
    ['gzip, br;q=0', 'gzip'],
    ['br, gzip;q=0.2', 'br'],
    ['gzip;q=0, *;q=1', 'br'],
    ['BR;q=0.1, GZip; Q=0.8', 'gzip'],
    ['br, gzip', 'gzip'],
    ['*', 'br'],
  ])('selects a supported encoding for %s', async (acceptEncoding, expected) => {
    const sync = compressV2Sync('test', { acceptEncoding })
    const asyncResult = await compressV2('test', { acceptEncoding })
    for (const result of [sync, asyncResult]) {
      expect(result.encoding).toBe(expected)
      expect(decompressSync(result.data, { contentEncoding: expected })).toBe('test')
    }
  })

  it.each(['gzip;q=0, br;q=0', 'bravo', 'gzip;q=2', 'gzip;q=0, br;q=0, *'])('refuses %s', async (acceptEncoding) => {
    expect(() => compressV2Sync('test', { acceptEncoding })).toThrow('accept-encoding')
    await expect(compressV2('test', { acceptEncoding })).rejects.toThrow('accept-encoding')
  })
})

it('reuses a lowercase encoding header and decodes mixed-case values', async () => {
  const response = { headers: { 'content-encoding': 'identity' }, body: '' }
  compressV2Sync('hello', { response, acceptEncoding: 'gzip' })
  expect(response.headers).toEqual({ 'content-encoding': 'gzip', 'Vary': 'Accept-Encoding' })
  response.headers['content-encoding'] = 'GZip'
  expect(decodeResponseV2Sync(response).body).toBe('hello')
  expect((await decodeResponseV2(response)).body).toBe('hello')
})

it.each([compressV2, compressV2Sync])('updates representation headers after compression %#', async (compress) => {
  const headers = { 'content-LENGTH': '1024', 'vArY': 'Origin', 'Cache-Control': 'public' }
  const { data } = await compress('x'.repeat(1024), { response: { headers }, acceptEncoding: 'gzip' })
  expect(headers).toEqual({
    'content-LENGTH': String(data.byteLength),
    'vArY': 'Origin, Accept-Encoding',
    'Cache-Control': 'public',
    'Content-Encoding': 'gzip',
  })
})

it.each(['*', 'Origin, ACCEPT-ENCODING'])('preserves existing Vary coverage for %s', (vary) => {
  const headers = { Vary: vary }
  compressV2Sync('data', { response: { headers } })
  expect(headers.Vary).toBe(vary)
})

describe.each([decodeResponseV2Sync, decodeResponseV2])('lambda response edge cases %#', (decode) => {
  it.each(['application/javascript', 'application/x-www-form-urlencoded', 'application/x-ndjson'])('reads compressed %s', async (type) => {
    const response = { headers: { 'content-type': type } } as any
    const { data } = compressV2Sync('a=1&b=2', { response, acceptEncoding: 'gzip' })
    response.body = data.toString('base64')
    response.isBase64Encoded = true
    expect((await decode(response)).body).toBe('a=1&b=2')
  })

  it('skips decompression for a HEAD response with representation headers', async () => {
    const headers = { 'Content-Encoding': 'gzip' }
    for (const body of [undefined, '']) {
      const response = { headers, body }
      expect(await decode(response)).toEqual(response)
    }
  })

  it('parses a plain response with an explicit identity coding', async () => {
    const response = { headers: { 'content-encoding': ' Identity ' }, body: '{"ok":true}' }
    expect((await decode(response)).body).toEqual({ ok: true })
  })

  it('unwraps UTF-8 base64 JSON without mutating the invocation result', async () => {
    const body = Buffer.from('{"name":"Hà"}').toString('base64')
    const response = { isBase64Encoded: true, headers: { 'CONTENT-TYPE': 'Application/Problem+JSON; charset=UTF-8' }, body }
    expect((await decode(response)).body).toEqual({ name: 'Hà' })
    expect(response.body).toBe(body)
  })

  it('keeps opaque binary payloads encoded even if the base64 looks numeric', async () => {
    const response = { isBase64Encoded: true, headers: { 'content-type': 'image/png' }, body: '1234' }
    expect((await decode(response)).body).toBe('1234')
  })
})

describe.each(['br', 'gzip'])('compressed Lambda response (%s)', (acceptEncoding) => {
  it.each([
    ['image/png', Buffer.from('1234')],
    ['application/octet-stream', Buffer.from('{"ok":true}')],
    ['text/plain', Buffer.from([0xFF, 0xFE])],
  ] as const)('preserves opaque %s bytes in both decoders', async (type, bytes) => {
    const response = { headers: { 'Content-Type': type } }
    compressV2Sync(bytes, { response, acceptEncoding })
    const original = structuredClone(response)
    expect(decodeResponseV2Sync(response)).toEqual(original)
    expect(await decodeResponseV2(response)).toEqual(original)
    expect(response).toEqual(original)
  })
})
