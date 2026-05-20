'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { GameState, Direction } from '@/types/game'

interface UseGameChannelOptions {
  roomId: string
  userId: string
  username: string
  slot: number
  isHost: boolean
  onGameState?: (state: GameState) => void
  onPlayerInput?: (userId: string, direction: Direction) => void
  onGameStart?: () => void
  onGameEnd?: (data: { winner: string; scores: Record<string, number> }) => void
  onChatMessage?: (msg: { userId: string; username: string; text: string; timestamp: number }) => void
  onPresenceSync?: (players: Record<string, { userId: string; username: string; isReady: boolean; slot: number }[]>) => void
}

export function useGameChannel({
  roomId,
  userId,
  username,
  slot,
  isHost,
  onGameState,
  onPlayerInput,
  onGameStart,
  onGameEnd,
  onChatMessage,
  onPresenceSync,
}: UseGameChannelOptions) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const channel = supabase.channel(`game:${roomId}`, {
      config: { broadcast: { self: true } },
    })

    // Game state updates (non-host listens)
    if (!isHost) {
      channel.on('broadcast', { event: 'game:state' }, ({ payload }) => {
        onGameState?.(payload as GameState)
      })
    }

    // Player input (host listens)
    if (isHost) {
      channel.on('broadcast', { event: 'game:input' }, ({ payload }) => {
        const { userId: playerId, direction } = payload as { userId: string; direction: Direction }
        if (playerId !== userId) {
          onPlayerInput?.(playerId, direction)
        }
      })
    }

    // Game start
    channel.on('broadcast', { event: 'game:start' }, () => {
      onGameStart?.()
    })

    // Game end
    channel.on('broadcast', { event: 'game:end' }, ({ payload }) => {
      onGameEnd?.(payload as { winner: string; scores: Record<string, number> })
    })

    // Chat
    channel.on('broadcast', { event: 'chat:message' }, ({ payload }) => {
      onChatMessage?.(payload as { userId: string; username: string; text: string; timestamp: number })
    })

    // Presence
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState()
      onPresenceSync?.(state as unknown as Record<string, { userId: string; username: string; isReady: boolean; slot: number }[]>)
    })

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true)
        await channel.track({
          userId,
          username,
          isReady: false,
          slot,
        })
      }
    })

    channelRef.current = channel

    return () => {
      channel.unsubscribe()
      channelRef.current = null
      setIsConnected(false)
    }
  }, [roomId, userId, username, slot, isHost])

  const broadcastState = useCallback((state: GameState) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'game:state',
      payload: state,
    })
  }, [])

  const broadcastInput = useCallback((direction: Direction) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'game:input',
      payload: { userId, direction },
    })
  }, [userId])

  const broadcastGameStart = useCallback(async () => {
    return channelRef.current?.send({
      type: 'broadcast',
      event: 'game:start',
      payload: {},
    })
  }, [])

  const broadcastGameEnd = useCallback((data: { winner: string; scores: Record<string, number> }) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'game:end',
      payload: data,
    })
  }, [])

  const sendChatMessage = useCallback((text: string) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'chat:message',
      payload: { userId, username, text, timestamp: Date.now() },
    })
  }, [userId, username])

  const updatePresence = useCallback(async (data: Partial<{ isReady: boolean }>) => {
    await channelRef.current?.track({
      userId,
      username,
      slot,
      ...data,
    })
  }, [userId, username, slot])

  return {
    isConnected,
    broadcastState,
    broadcastInput,
    broadcastGameStart,
    broadcastGameEnd,
    sendChatMessage,
    updatePresence,
    channel: channelRef,
  }
}
