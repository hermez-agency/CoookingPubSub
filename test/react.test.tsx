// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPubSub } from '../src/index'
import { usePubSub } from '../src/react'

afterEach(cleanup)

describe('usePubSub', () => {
  it('reçoit les messages publiés', () => {
    const bus = createPubSub<string>()
    const handler = vi.fn()
    renderHook(() => usePubSub(bus, handler))
    act(() => bus.publish('a'))
    expect(handler).toHaveBeenCalledWith('a')
  })

  it('se désabonne au démontage', () => {
    const bus = createPubSub<string>()
    const handler = vi.fn()
    const { unmount } = renderHook(() => usePubSub(bus, handler))
    unmount()
    bus.publish('a')
    expect(handler).not.toHaveBeenCalled()
  })

  it('ne se réabonne pas quand le handler change et appelle le dernier', () => {
    const bus = createPubSub<string>()
    const subscribe = vi.spyOn(bus, 'subscribe')
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = renderHook(({ h }) => usePubSub(bus, h), { initialProps: { h: first } })
    rerender({ h: second })
    expect(subscribe).toHaveBeenCalledTimes(1)
    bus.publish('b')
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith('b')
  })

  it('se réabonne quand le pubsub change', () => {
    const a = createPubSub<string>()
    const b = createPubSub<string>()
    const handler = vi.fn()
    const { rerender } = renderHook(({ p }) => usePubSub(p, handler), { initialProps: { p: a } })
    rerender({ p: b })
    a.publish('x')
    expect(handler).not.toHaveBeenCalled()
    b.publish('y')
    expect(handler).toHaveBeenCalledWith('y')
  })
})
