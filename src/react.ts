import type { Index } from './index'
import { useEffect, useRef } from 'react'

/**
 * S'abonne à un PubSub pendant la vie du composant.
 * Le handler est lu via une ref : changer de handler ne réabonne pas.
 */
export function usePubSub<T>(pubsub: Index<T>, handler: (data: T) => void): void {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  })

  useEffect(() => {
    const subscription = pubsub.subscribe(data => handlerRef.current(data))
    return subscription.unsubscribe
  }, [pubsub])
}
