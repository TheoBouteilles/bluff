export type Phase = 'lobby' | 'night' | 'day' | 'vote' | 'result' | 'ended'

export type Room = {
  id: string
  code: string
  status: 'lobby' | 'playing' | 'ended'
  debug: boolean
  created_at: string
  mode: 'simple' | 'roles'
  round: number
  phase: Phase
  phase_ends_at: string | null
  winner: 'villageois' | 'saboteurs' | null
  vote_step: number
  vote_candidates: string[] | null
  sudden_death: boolean
  started_at?: string | null // lancement de la partie (migration 0019)
  revived_count?: number // résurrections déjà faites dans la partie (migration 0030)
}

export type Player = {
  id: string
  room_id: string
  user_id: string | null
  nickname: string
  avatar: number
  look?: { t?: number; a?: number } // apparence du profil (tenue, accessoire)
  is_host: boolean
  is_bot: boolean
  is_alive: boolean
  joined_at: string
}

export type PlayerSecret = {
  player_id: string
  role_id: string
  team: 'villageois' | 'saboteurs' | 'solitaires'
  tokens: number
  side?: 'villageois' | 'saboteurs' | null // pari de l'Opportuniste
  solo_won?: boolean // victoire personnelle d'un Solitaire (Capitaliste : acquise dès l'objectif atteint)
}