import { useEffect, useId, useMemo } from 'react';
import { create } from 'zustand';
import { ToastState } from './Toast.props';
import { ToastOptions, ToastPosition, ToastVariant } from './Toast.type';
// Generates a unique identifier for each toast notification.
const generateId = () => Math.random().toString(36).substring(2, 9);
// Stores a map of toast IDs to their corresponding timeout IDs, used for clearing timers if a toast is dismissed manually.
let timeouts = new Map<string, NodeJS.Timeout>();
// A rendered toast owns its exit until Presence finishes. Unrendered
// notifications (including those outside the stack limit) need no delay.
const mounted = new Map<string, number>();
export function registerToast(id: string) {
  mounted.set(id, (mounted.get(id) ?? 0) + 1);
  return () => {
    const count = (mounted.get(id) ?? 1) - 1;
    if (count) mounted.set(id, count);
    else mounted.delete(id);
    queueMicrotask(() => {
      const state = useToastStore.getState();
      if (
        !mounted.has(id) &&
        state.toasts.some((t) => t.id === id && !t.isVisible)
      ) {
        state.finalizeRemove(id);
      }
    });
  };
}
// Initializes the Zustand store for managing toast notifications, providing state and actions to interact with the toasts.
export const useToastStore = create<ToastState>((set) => ({
  // Represents the array of active toast notifications currently in the store's state.
  toasts: [],
  // Action function to add a new toast notification to the state.
  add: (variant, title, description, options = {}) => {
    // Assigns a unique ID to the toast; uses a provided ID from options or generates a new one.
    const id = options.id || generateId();
    // Constructs the toast object with its properties, including ID, variant, title, description, creation timestamp, visibility, and any additional options.
    const toast = {
      id,
      variant,
      title,
      description,
      createdAt: Date.now(),
      isVisible: true,
      ...options,
    };
    // Updates the store's state by appending the newly created toast to the existing array of toasts.
    set((state: any) => ({
      toasts: [...state.toasts, toast],
    }));
    // Conditionally sets a timeout to automatically remove the toast after a specified duration, unless `duration` is explicitly set to 0.
    if (options.duration !== 0) {
      // Determines the toast's display duration, defaulting to 5000ms if not explicitly provided in options.
      const duration = options.duration || 5000;
      // Creates a timer that, upon completion, triggers the removal of the toast from the state.
      const timerId = setTimeout(() => {
        useToastStore.getState().remove(id);
      }, duration);
      // Stores the `timerId` associated with the toast's unique ID, allowing for manual clearing of the timeout.
      timeouts.set(id, timerId);
    }
    // Returns the unique identifier of the newly added toast.
    return id;
  },
  finalizeRemove: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }));
  },
  // Action function to initiate the removal process for a specific toast by its ID.
  remove: (id) => {
    // Updates the toast's `isVisible` property to `false`, allowing for exit animations before permanent removal.
    set((state) => ({
      toasts: state.toasts.map((toast: any) =>
        toast.id === id ? { ...toast, isVisible: false } : toast
      ),
    }));
    // Checks if an active timeout exists for the specified toast ID.
    if (timeouts.has(id)) {
      // Clears any active timeout associated with the toast, preventing it from being removed prematurely or twice.
      clearTimeout(timeouts.get(id)!);
      // Removes the toast's timeout ID from the `timeouts` map.
      timeouts.delete(id);
    }
    if (!mounted.has(id)) useToastStore.getState().finalizeRemove(id);
  },
  removeAll: () => {
    const { toasts, remove } = useToastStore.getState();
    toasts.forEach(({ id }) => remove(id));
  },
}));
// The containers on screen, the latest last.
const useToastContainers = create<{
  containers: { id: string; position: ToastPosition }[];
}>(() => ({ containers: [] }));
/**
 * The toasts a container shows, one stack per position. Each toast is shown
 * once: by the latest container at its position, or by the latest one of all
 * when it has no position or when nobody is there.
 */
export function useToastStacks(position: ToastPosition, limit: number) {
  const id = useId();
  const toasts = useToastStore((state) => state.toasts);
  const containers = useToastContainers((state) => state.containers);
  useEffect(() => {
    useToastContainers.setState((state) => ({
      containers: [...state.containers, { id, position }],
    }));
    return () =>
      useToastContainers.setState((state) => ({
        containers: state.containers.filter((item) => item.id !== id),
      }));
  }, [id, position]);
  return useMemo(() => {
    const latest = containers[containers.length - 1];
    const stacks = new Map<ToastPosition, typeof toasts>([[position, []]]);
    toasts.forEach((toast) => {
      const place = toast.position ?? latest?.position;
      const owner =
        containers.filter((item) => item.position === place).pop() ?? latest;
      if (!place || owner?.id !== id) return;
      stacks.set(place, [...(stacks.get(place) ?? []), toast]);
    });
    return [...stacks].map(([place, items]) => ({
      place,
      toasts: items.slice(-limit),
    }));
  }, [toasts, containers, id, position, limit]);
}
// Public function to display a toast notification with a specified variant, title, description, and optional settings.
export const showToast = (
  variant: ToastVariant,
  title: string,
  description?: string,
  options?: ToastOptions
) => {
  // Delegates the actual toast creation and display logic to the `add` action of the Zustand store.
  return useToastStore.getState().add(variant, title, description, options);
};
// Convenience function to display a toast notification with the 'info' variant pre-set.
export const showInfoToast = (
  title: string,
  description?: string,
  options?: ToastOptions
) => {
  // Calls the generic `showToast` function with the 'info' variant to display the toast.
  return showToast('info', title, description, options);
};
// Convenience function to display a toast notification with the 'success' variant pre-set.
export const showSuccessToast = (
  title: string,
  description?: string,
  options?: ToastOptions
) => {
  // Calls the generic `showToast` function with the 'success' variant to display the toast.
  return showToast('success', title, description, options);
};
// Convenience function to display a toast notification with the 'warning' variant pre-set.
export const showWarningToast = (
  title: string,
  description?: string,
  options?: ToastOptions
) => {
  // Calls the generic `showToast` function with the 'warning' variant to display the toast.
  return showToast('warning', title, description, options);
};
// Convenience function to display a toast notification with the 'error' variant pre-set.
export const showErrorToast = (
  title: string,
  description?: string,
  options?: ToastOptions
) => {
  // Calls the generic `showToast` function with the 'error' variant to display the toast.
  return showToast('error', title, description, options);
};
// Public function to remove a specific toast by its unique ID.
export const removeToast = (id: string) => {
  // Delegates the actual toast removal logic to the `remove` action of the Zustand store.
  useToastStore.getState().remove(id);
};
// Public function to remove all active toast notifications.
export const removeAllToasts = () => {
  // Delegates the actual removal of all toasts to the `removeAll` action of the Zustand store.
  useToastStore.getState().removeAll();
};
