import { mountPets } from './client/companion'

// Paseo calls this once at enable time and invokes the returned cleanup on disable.
export default function contribute() {
  if (typeof document === 'undefined' || !document.body || !document.defaultView) return () => {}
  return mountPets(document)
}