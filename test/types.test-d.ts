import type { ChannelMap } from '../src'
import { describe, expectTypeOf, it } from 'vitest'
import { createChannelPubSub } from '../src'

interface Channels {
  user: { id: number, name: string }
  count: number
}

describe('createChannelPubSub types', () => {
  const bus = createChannelPubSub<ChannelMap<Channels>>()

  it('checks the payload against the channel type', () => {
    bus.publish('user', { id: 1, name: 'a' })
    bus.publish('count', 2)
    // @ts-expect-error mauvais payload pour le canal user
    bus.publish('user', 2)
    // @ts-expect-error mauvais payload pour le canal count
    bus.publish('count', { id: 1, name: 'a' })
  })

  it('rejects unknown channel names', () => {
    // @ts-expect-error canal inconnu
    bus.publish('unknown', 1)
    // @ts-expect-error canal inconnu
    bus.subscribe('unknown', () => {})
    // @ts-expect-error canal inconnu
    bus.unsubscribe('unknown', 'id')
  })

  it('types the subscribe handler per channel', () => {
    bus.subscribe('user', (data) => {
      expectTypeOf(data).toEqualTypeOf<Channels['user']>()
    })
    bus.subscribe('all', (data) => {
      expectTypeOf(data).toEqualTypeOf<Channels['user'] | number>()
    })
    expectTypeOf(bus.subscribe('count', () => {}).channel).toEqualTypeOf<'count'>()
  })

  it('keeps the legacy createChannelPubSub<T>() form', () => {
    interface Notification { type: string, message: string }
    const legacy = createChannelPubSub<Notification>()
    legacy.publish('anything', { type: 'info', message: 'x' })
    // @ts-expect-error mauvais payload
    legacy.publish('anything', 1)
    legacy.subscribe('whatever', (data) => {
      expectTypeOf(data).toEqualTypeOf<Notification>()
    })

    const untyped = createChannelPubSub()
    untyped.publish('a', 1)
    untyped.publish('b', 'x')
    untyped.subscribe('all', (data) => {
      expectTypeOf(data).toBeAny()
    })
  })
})
