import * as z from 'zod/mini';

export const GAME_IDS = ['scratch', 'wheel', 'gems', 'slots', 'plinko', 'bingo', 'pinata', 'whack'] as const;
export type GameId = (typeof GAME_IDS)[number];

const hex = z.string().check(z.regex(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Expected a hex colour'));
const copy = (max: number) => z.string().check(z.minLength(1), z.maxLength(max));

/** What an operator can set for each competition. */
export const gameConfigSchema = z.object({
  game: z.enum(GAME_IDS),
  /** A skin id of the chosen game; unknown ids fall back to the game's first skin. */
  skin: z.optional(z.string()),
  brandColor: z._default(hex, '#6d28d9'),
  colorMode: z._default(z.enum(['light', 'dark']), 'dark'),
  titleScreen: z._default(z.boolean(), true),
  title: z.optional(copy(40)),
  winHeading: z._default(copy(40), 'You won!'),
  loseHeading: z._default(copy(40), 'No win this time'),
  loseBody: z._default(copy(120), 'Better luck on your next ticket.'),
  sound: z._default(z.boolean(), true),
  music: z._default(z.boolean(), false),
  revealAll: z._default(z.boolean(), true),
  /** Per prize tier: a built-in symbol id and/or an operator image to use as the game symbol. */
  tierSymbols: z._default(
    z.record(z.string(), z.object({ symbol: z.optional(z.string()), imageUrl: z.optional(z.string()) })),
    {},
  ),
  /** Slots only: 3 or 5 reels. */
  reels: z._default(z.union([z.literal(3), z.literal(5)]), 3),
});

export type GameConfig = z.infer<typeof gameConfigSchema>;
export type GameConfigInput = z.input<typeof gameConfigSchema>;

export function parseConfig(input: GameConfigInput): GameConfig {
  return gameConfigSchema.parse(input);
}
