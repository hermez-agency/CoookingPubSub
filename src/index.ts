function createUniqId(): string {
  const randomArray = new Uint32Array(1)
  crypto.getRandomValues(randomArray)
  return randomArray[0].toString(36)
}

type EventHandler<T = any> = (data: T) => void

interface EventHandlerReturn {
  id: string
  unsubscribe: () => void
}

export interface Index<T = any> {
  id: string
  subscribe: (handler: EventHandler<T>) => EventHandlerReturn
  unsubscribe: (subscriptionId: string) => void
  publish: (data: T) => void
}

export function createPubSub<T = any>(): Index<T> {
  const handlers: Record<string, EventHandler<T>> = {}
  const instanceId = createUniqId()

  const self: Index<T> = {
    id: instanceId,
    subscribe(handler) {
      // Chaque subscription a son propre ID, pas l’ID de l’instance
      const subscriptionId = createUniqId()
      handlers[subscriptionId] = handler
      return {
        id: subscriptionId,
        unsubscribe: () => self.unsubscribe(subscriptionId),
      }
    },

    unsubscribe(subscriptionId) {
      if (!handlers[subscriptionId])
        return
      delete handlers[subscriptionId]
    },

    publish(data) {
      Object.values(handlers).forEach(handler => handler(data))
    },
  }

  return self
}

declare const channelMapBrand: unique symbol

/**
 * Déclare une map { canal: TypeDuPayload } pour createChannelPubSub.
 * Sans ce marqueur, le paramètre générique reste le type du payload commun à tous les canaux.
 */
export type ChannelMap<M extends Record<string, any>> = M & {
  readonly [channelMapBrand]: true
}

type IsAny<T> = 0 extends 1 & T ? true : false

type IsChannelMap<T> = IsAny<T> extends true
  ? false
  : T extends { readonly [channelMapBrand]: true } ? true : false

/** Noms de canaux acceptés : les clés de la map, ou n'importe quelle chaîne en mode historique. */
export type ChannelName<T> = IsChannelMap<T> extends true
  ? Exclude<keyof T, typeof channelMapBrand> & string
  : string

/** Type du payload d'un canal donné. */
export type ChannelPayload<T, C extends string> = IsChannelMap<T> extends true
  ? C extends keyof T ? T[C] : never
  : T

/** Union des payloads de tous les canaux (reçue par l'abonnement 'all'). */
export type AllChannelsPayload<T> = IsChannelMap<T> extends true
  ? { [K in ChannelName<T>]: ChannelPayload<T, K> }[ChannelName<T>]
  : T

interface ChannelEventHandlerReturn<C extends string = string> {
  unsubscribe: () => void
  channel: C
  id: string
}

export interface ChannelPubSubInterface<T = any> {
  subscribe: <C extends ChannelName<T> | 'all'>(
    channel: C,
    handler: EventHandler<C extends 'all' ? AllChannelsPayload<T> : ChannelPayload<T, C>>
  ) => ChannelEventHandlerReturn<C>
  unsubscribe: (channel: ChannelName<T> | 'all', subscriptionId: string) => void
  publish: <C extends ChannelName<T>>(
    channel: C,
    data: ChannelPayload<T, C>
  ) => void
}

export function createChannelPubSub<T = any>(): ChannelPubSubInterface<T> {
  const channels: Record<string, Index<any>> = {}

  const getOrCreateChannel = (channel: string): Index<any> => {
    if (!channels[channel]) {
      channels[channel] = createPubSub<any>()
    }
    return channels[channel]
  }

  return {
    subscribe(channel, handler) {
      const bus = getOrCreateChannel(channel)
      const { id, unsubscribe } = bus.subscribe(handler)
      // Retourne bien l’objet attendu (pas une fonction)
      return {
        id,
        channel,
        unsubscribe,
      }
    },

    unsubscribe(channel, subscriptionId) {
      const bus = channels[channel]
      if (!bus)
        return
      bus.unsubscribe(subscriptionId)
    },

    publish(channel, data) {
      if (channels.all)
        channels.all.publish(data)
      const bus = channels[channel]
      if (bus)
        bus.publish(data)
    },
  }
}
