// Event-driven communication system

type EventCallback<T = unknown> = (data: T) => void;

export class EventBus {
  private static instance: EventBus;
  private listeners: Map<string, Set<EventCallback>> = new Map();

  private constructor() {}

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  on<T = unknown>(event: string, callback: EventCallback<T>): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as EventCallback);
  }

  off<T = unknown>(event: string, callback: EventCallback<T>): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback as EventCallback);
    }
  }

  emit<T = unknown>(event: string, data?: T): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(data));
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

// Event type constants
export const GameEvents = {
  GEM_SELECTED: 'gem:selected',
  GEM_DESELECTED: 'gem:deselected',
  SWAP_REQUESTED: 'swap:requested',
  SWAP_COMPLETED: 'swap:completed',
  SWAP_INVALID: 'swap:invalid',
  MATCHES_FOUND: 'matches:found',
  GEMS_DESTROYED: 'gems:destroyed',
  GEMS_FALLEN: 'gems:fallen',
  GEMS_SPAWNED: 'gems:spawned',
  SCORE_UPDATED: 'score:updated',
  COMBO_UPDATED: 'combo:updated',
  MOVES_UPDATED: 'moves:updated',
  GAME_OVER: 'game:over',
  GAME_RESTART: 'game:restart',
  PHASE_CHANGED: 'phase:changed',
} as const;
