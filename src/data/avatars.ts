// Les sprites sont générés par tools/px/build.py dans public/px/avatars/<id>_face.png et <id>_body.png
export const AVATARS = [
  { id: 'renard', name: 'Renard', emoji: '🦊', color: '#e8893a' },
  { id: 'pieuvre', name: 'Pieuvre', emoji: '🐙', color: '#d65aa0' },
  { id: 'hibou', name: 'Hibou', emoji: '🦉', color: '#a8763e' },
  { id: 'grenouille', name: 'Grenouille', emoji: '🐸', color: '#4caf50' },
  { id: 'loup', name: 'Loup', emoji: '🐺', color: '#7d8a99' },
  { id: 'licorne', name: 'Licorne', emoji: '🦄', color: '#b46ad6' },
  { id: 'tigre', name: 'Tigre', emoji: '🐯', color: '#e9a23b' },
  { id: 'dauphin', name: 'Dauphin', emoji: '🐬', color: '#4aa8d8' },
  { id: 'raton', name: 'Raton', emoji: '🦝', color: '#8f8a84' },
  { id: 'dragon', name: 'Dragon', emoji: '🐲', color: '#c93b3b' },
  // 10 et plus : débloqués par un trophée (AVATAR_UNLOCK), jamais attribués au hasard (pick_avatar : 0-9)
  { id: 'chat', name: 'Chat noir', emoji: '🐈‍⬛', color: '#3b3748' },
  { id: 'lapin', name: 'Lapin chanceux', emoji: '🐰', color: '#f2eee6' },
]

// Trophée qui débloque chaque avatar ; aligné sur save_my_profile en SQL (migration 0028)
export const AVATAR_UNLOCK: Record<number, string> = { 10: 'neuf_vies', 11: 'coup_de_chance' }

export const avatarFor = (trophyId: string): number | undefined => {
  const e = Object.entries(AVATAR_UNLOCK).find(([, t]) => t === trophyId)
  return e ? Number(e[0]) : undefined
}

// Apparence personnalisée (profil) : calques générés par tools/px/build_looks.py dans public/px/looks/.
// Indices alignés sur tools/px/looks.py et clean_look() en SQL (migrations 0021 et 0027).
export type Look = { t?: number; a?: number }

export const TUNICS = [
  { name: 'Naturelle', color: null },
  { name: 'Rouge', color: '#b03a3a' },
  { name: 'Bleue', color: '#3a6fb0' },
  { name: 'Verte', color: '#3f8f4f' },
  { name: 'Violette', color: '#7a4aa8' },
  { name: 'Dorée', color: '#d9a93a' },
  { name: 'Noire', color: '#33333d' },
  { name: 'Blanche', color: '#e8e2d4' },
] as const

export const ACCESSORIES = [
  'Aucun', 'Chapeau', 'Chapeau pointu', 'Couronne', 'Bandeau', 'Lunettes', 'Fleur',
  // 7 et plus : débloqués par un trophée (ACCESSORY_UNLOCK)
  'Médaille', 'Laurier', 'Détective', 'Oreilles de loup', 'Capuche', 'Visière', 'Pansement', 'Haut-de-forme',
  'Bonnet de Noël', 'Masque', 'Turban', 'Halo', 'Cornes', 'Casque', 'Bouffon', 'Monocle', 'Plume',
] as const

// Trophée qui débloque chaque accessoire (index -> id de trophée) ; aligné sur accessory_trophy() en SQL (0027)
export const ACCESSORY_UNLOCK: Record<number, string> = {
  7: 'veteran', 8: 'pilier', 9: 'fin_limier', 10: 'loup_solitaire', 11: 'massacre', 12: 'jackpot', 13: 'ruine',
  14: 'maire_vereux', 15: 'pere_noel', 16: 'serrurier', 17: 'medium', 18: 'fantome_rancunier', 19: 'bouc_emissaire',
  20: 'increvable', 21: 'roi_des_fous', 22: 'fortune_faite', 23: 'girouette',
}

// Accessoire débloqué par un trophée (pour le récap « Nouveau cosmétique »)
export const accessoryFor = (trophyId: string): number | undefined => {
  const e = Object.entries(ACCESSORY_UNLOCK).find(([, t]) => t === trophyId)
  return e ? Number(e[0]) : undefined
}
