import { LOCATIONS } from '../data/locations'
import { DEFAULT_SETTINGS } from '../data/settings'
import { SOLO_ROLES } from '../data/roles'
import { panelClass } from './ui'

type Props = { settings: Record<string, number> }

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={`${panelClass} p-4`}>
      <h2 className="font-display text-lg font-bold text-paper">{title}</h2>
      <div className="mt-2 flex flex-col gap-2 text-sm text-mist">{children}</div>
    </section>
  )
}

const List = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-1 pl-5">
    {items.map((i) => <li key={i}>{i}</li>)}
  </ul>
)

// « Le Fou du village » → « le Fou du village » (au milieu d'une phrase)
const lowName = (r: { name: string }) => r.name.charAt(0).toLowerCase() + r.name.slice(1)

// Toutes les règles du jeu, avec les valeurs réelles des réglages du salon
export default function RulesPanel({ settings }: Props) {
  const s = (k: string) => settings[k] ?? DEFAULT_SETTINGS[k]
  // Solitaires cochés par l'hôte (réglages solo_<rôle>_on)
  const solos = SOLO_ROLES.filter((r) => s(`solo_${r.id}_on`) === 1)
  const j = (n: number) => `${n} jeton${n > 1 ? 's' : ''}`
  const costs: Record<string, string> = {
    casino: `Mise de 0 à ${s('casino_max')} jetons : ${s('casino_double_pct')} % de chance de gagner le double${s('casino_jackpot_pct') > 0 ? `, ${s('casino_jackpot_pct')} % de jackpot (×${s('casino_jackpot_mult')})` : ''}, sinon la mise est perdue.`,
    taverne: `Cadeau : ${j(s('don_cost'))}. Rumeur sur 3 joueurs : ${j(s('rumeur3_cost'))}, sur 2 joueurs : ${j(s('rumeur2_cost'))}.${s('rumeur_solo_only') === 1 ? ` Avec un seul Saboteur : exactement 3 cibles, ${j(s('rumeur_small_cost'))}.` : ''}`,
    planque: `Saboteurs : ${j(s('planque_cost'))} pour saboter un lieu en secret, la même nuit. ${s('planque_kill_first') === 1 ? 'Le meurtre est résolu avant le sabotage.' : 'Un intrus présent fait échouer le sabotage, même s’il meurt.'}${s('casino_sabotage_steal') === 1 ? ' Casino saboté : le Saboteur empoche la moitié des mises jouées.' : ''}`,
    poste_garde: `Enquête sur un joueur : ${j(s('poste_garde_cost'))} avec un seul Saboteur, ${j(s('poste_garde_cost_multi'))} avec 2 Saboteurs ou plus.`,
    mairie: `Trucage : ${j(s('mairie_cost'))} (+${s('mairie_boost')} voix contre un joueur, ou ${s('mairie_boost')} voix de moins contre soi).`,
    cimetiere: (s('cemetery_named') === 1 ? `Interroger un fantôme par son nom : ${j(s('cemetery_cost'))}. Ouvert après le premier mort.` : `Choisir une tombe : ${j(s('cemetery_cost'))} (${s('tomb_count')} tombes). Ouvert après le premier mort.`)
      + (s('resurrect_max') > 0 ? ` Ressusciter un mort : ${j(s('resurrect_cost'))} (${s('resurrect_max') === 1 ? 'une fois par partie' : `${s('resurrect_max')} fois par partie au plus`}).` : ''),
  }
  const nbSab = s('saboteurs_count')
  return (
    <div className="flex flex-col gap-3">
      <Section title="But du jeu">
        <p>
          Des Saboteurs se cachent parmi les Villageois. Les Villageois gagnent en éliminant tous les Saboteurs ;
          les Saboteurs gagnent quand ils sont aussi nombreux que les autres joueurs vivants.
        </p>
        <p>
          Nombre de Saboteurs : {nbSab === 0 ? '1 jusqu’à 5 joueurs, 2 à partir de 6.' : `${nbSab}.`}
        </p>
      </Section>

      <Section title="Déroulement d’une manche">
        <List items={[
          'Nuit : chacun choisit en secret un lieu (et son action), puis valide. Le bouton « Retour » permet de changer d’avis tant que la nuit n’est pas résolue.',
          'Aube et débat : chacun découvre ses résultats privés, puis on annonce les morts de la nuit. Les joueurs discutent à voix haute.',
          'Vote : chacun vote (ou s’abstient) puis valide. Le plus voté est éliminé et son camp est révélé.',
          s('timers_on') === 1
            ? `Minuteurs actifs : nuit ${s('night_seconds')} s, débat ${s('day_seconds')} s, vote ${s('vote_seconds')} s. Le temps écoulé fait passer à la suite.`
            : 'Pas de minuteur : l’hôte passe à la phase suivante, mais seulement quand tous les joueurs ont validé (nuit et vote).',
        ]} />
      </Section>

      <Section title="Jetons">
        <List items={[
          `Départ : ${j(s('tokens_start_villager'))} par Villageois ou Solitaire ; Saboteur seul : ${j(s('tokens_start_saboteur_solo'))} ; Saboteurs à plusieurs : ${j(s('tokens_start_saboteur'))} chacun.`,
          `Gain chaque nuit à partir de la nuit 2 : ${j(s('tokens_income_villager'))} par Villageois ou Solitaire, ${j(s('tokens_income_saboteur'))} par Saboteur.`,
        ]} />
      </Section>

      <Section title="Les lieux">
        <div className="flex flex-col gap-3">
          {LOCATIONS.map((l) => (
            <div key={l.id} className="border border-night-3 bg-night p-3">
              <p className="flex items-center gap-2 font-semibold text-paper">
                <l.icon size={18} className="text-gold" /> {l.name}
              </p>
              <p className="mt-1 text-mist-d">{l.description}</p>
              {costs[l.id] && <p className="mt-1 text-gold">{costs[l.id]}</p>}
              <List items={l.rules()} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Meurtres">
        <List items={[
          'Dans chaque lieu, si des Saboteurs s’y trouvent, un meurtre peut avoir lieu (un mort maximum par lieu et par nuit). Les Saboteurs ne paient rien.',
          `Saboteurs plus nombreux que les autres : ${s('kill_majority_pct')} % de chance. À égalité : ${s('kill_tie_pct')} %. Moins nombreux : ${s('kill_minority_pct')} %.`,
          s('death_reveals_location') === 1 ? 'L’annonce de la mort indique le lieu du meurtre.' : 'L’annonce de la mort donne seulement le nom de la victime, pas le lieu.',
          'Rester chez soi protège, mais pas deux nuits de suite.',
        ]} />
      </Section>

      <Section title="Vote et égalités">
        <List items={[
          'Les voix sont publiques après le dépouillement, les votes individuels restent secrets.',
          'Les trucages de la Mairie ne comptent qu’au premier dépouillement, pas lors des revotes.',
          ...(s('blank_vote_on') === 1 ? ['Vote blanc : s’abstenir (ou ne pas voter) compte comme un vote blanc. Si plus de la moitié des votants votent blanc, personne n’est éliminé.'] : []),
          s('vote_runoff_max') > 0
            ? `En cas d’égalité, on revote entre les ex æquo (jusqu’à ${s('vote_runoff_max')} fois), puis tirage au sort.`
            : 'En cas d’égalité, personne n’est éliminé.',
        ]} />
      </Section>

      <Section title="Fantômes et cimetière">
        <List items={[
          'Un joueur tué ou éliminé devient fantôme : il ne vote plus et ne parle plus à la table.',
          s('cemetery_named') === 1
            ? 'Chaque nuit, il observe gratuitement un joueur vivant (il saura où il est allé) et désigne un suspect (il peut mentir).'
            : 'Chaque nuit, il observe gratuitement un joueur vivant (il saura où il est allé) et désigne un suspect (il peut mentir). Il choisit aussi une tombe, une fois pour toutes.',
          s('cemetery_named') === 1 ? 'Au Cimetière, un vivant interroge un fantôme non Saboteur par son nom et reçoit son suspect.' : 'Un vivant qui choisit la même tombe au Cimetière reçoit le suspect du fantôme.',
          ...(s('resurrect_max') > 0 ? [`Résurrection : au Cimetière, un vivant peut payer ${j(s('resurrect_cost'))} pour ramener un mort (Saboteurs compris). Elle a lieu après les meurtres de la nuit ; le ressuscité revient à l’aube avec son rôle et ses jetons, annoncé à tous, sans que l’on sache qui l’a ramené.`] : []),
          ...(s('ghost_haunt_on') === 1 ? [`Fantôme Saboteur : chaque nuit il peut hanter un lieu (sauf une maison), sans voir où vont ses alliés ; si un Saboteur vivant y passe la nuit, la chance de meurtre gagne ${s('ghost_haunt_bonus_pct')} points par fantôme (ex. égalité ${s('kill_tie_pct')} % → ${Math.min(100, s('kill_tie_pct') + s('ghost_haunt_bonus_pct'))} %).`] : []),
          ...(s('saboteur_vision') === 1 ? ['Vision des Saboteurs : pendant la nuit, les Saboteurs vivants voient les lieux choisis par leurs alliés vivants. Les fantômes ne les voient pas.'] : []),
        ]} />
      </Section>

      <Section title="Victoire">
        <List items={[
          'Villageois : tous les Saboteurs sont éliminés.',
          s('sudden_death_on') === 1
            ? 'Mort subite : si Saboteurs et autres sont à égalité, la partie continue. Si aucun Saboteur n’est éliminé au vote suivant, les Saboteurs gagnent.'
            : 'À égalité de nombre, les Saboteurs gagnent immédiatement.',
          'S’il ne reste qu’un Saboteur et un seul autre joueur, le Saboteur gagne aussitôt.',
          'Saboteurs plus nombreux que les autres : victoire immédiate.',
        ]} />
      </Section>

      <Section title="Solitaires (en option)">
        {s('solitaires_on') === 1 && solos.length > 0 ? (
          <List items={[
            solos.length > 1
              ? `1 Solitaire à partir de ${s('solitaire1_min_players')} joueurs, 2 à partir de ${s('solitaire2_min_players')}, tirés parmi ${solos.map(lowName).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Ils remplacent des Villageois.`
              : `1 Solitaire à partir de ${s('solitaire1_min_players')} joueurs : ${lowName(solos[0])}. Il remplace un Villageois.`,
            'Ils jouent les lieux comme les Villageois (mêmes jetons), peuvent être tués la nuit, passent pour innocents aux rumeurs et comptent parmi les « autres » face aux Saboteurs. Leur victoire est personnelle et s’ajoute à celle du camp gagnant.',
            ...(s('solo_capitaliste_on') === 1 ? [`Capitaliste : gagne dès qu’il détient ${j(s('capitaliste_goal'))}, même s’il meurt ensuite.`] : []),
            ...(s('solo_opportuniste_on') === 1 ? [`Opportuniste : parie en secret sur un camp (premier choix gratuit, puis ${j(s('opportuniste_switch_cost'))} par changement, la nuit). Gagne s’il est en vie à la fin et que son camp l’emporte.`] : []),
            ...(s('solo_fou_on') === 1 ? ['Fou du village : gagne s’il est éliminé au vote par le village (départage et tirage au sort compris). La partie continue sans lui. Tué la nuit, il a perdu.'] : []),
          ]} />
        ) : (
          <p>Pas de Solitaire dans cette partie.</p>
        )}
      </Section>
    </div>
  )
}
