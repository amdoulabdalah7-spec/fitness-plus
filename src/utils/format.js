/** Fonctions d'affichage partagées (dates, heures, prix, noms). */

const dateLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const dateCourt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const prix = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

/** MySQL renvoie les DATE en ISO (« 2026-11-20T23:00:00.000Z ») : on lit la date en heure locale. */
export function toDate(value) {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDateLong(value) {
  const d = toDate(value)
  return d ? dateLong.format(d) : '—'
}

export function formatDate(value) {
  const d = toDate(value)
  return d ? dateCourt.format(d) : '—'
}

export function dayNumber(value) {
  const d = toDate(value)
  return d ? String(d.getDate()).padStart(2, '0') : '--'
}

export function monthShort(value) {
  const d = toDate(value)
  return d ? d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '') : ''
}

/** « 18:30:00 » -> « 18h30 » */
export function formatHeure(value) {
  if (!value) return '—'
  const [h, m] = String(value).split(':')
  return `${h}h${m ?? '00'}`
}

export function formatPrix(value) {
  const n = Number(value)
  return Number.isFinite(n) ? prix.format(n) : '—'
}

/** Date au format <input type="date"> (YYYY-MM-DD) en heure locale. */
export function toInputDate(value) {
  const d = toDate(value)
  if (!d) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Date + heure de début réelle d'une séance. */
export function seanceDebut(seance) {
  const d = toDate(seance?.date_seance)
  if (!d) return null
  const [h = 0, m = 0, s = 0] = String(seance.heure_debut || '0:0:0').split(':').map(Number)
  const res = new Date(d)
  res.setHours(h, m, s, 0)
  return res
}

export function isUpcoming(seance) {
  const d = seanceDebut(seance)
  return !!d && d > new Date()
}

export function sortByDate(seances) {
  return [...seances].sort((a, b) => (seanceDebut(a)?.getTime() ?? 0) - (seanceDebut(b)?.getTime() ?? 0))
}

export function fullName(p) {
  if (!p) return ''
  return [p.prenom, p.nom].filter(Boolean).join(' ')
}

export function initials(p) {
  if (!p) return '?'
  return `${p.prenom?.[0] ?? ''}${p.nom?.[0] ?? ''}`.toUpperCase() || '?'
}

export const SEXES = [
  { value: 1, label: 'Homme' },
  { value: 2, label: 'Femme' },
]

export function sexeLabel(value) {
  return SEXES.find((s) => s.value === Number(value))?.label ?? '—'
}

export const ROLE_LABELS = { adherent: 'Adhérent', coach: 'Coach', admin: 'Administrateur' }

export function roleLabel(role) {
  return ROLE_LABELS[role] ?? 'Sans rôle'
}
