export type Role = 'member' | 'family_admin' | 'clan_admin';

export type Actor =
  | { readonly kind: 'anonymous' }
  | {
      readonly kind: 'member';
      readonly memberId: string;
      readonly familyId: string;
      readonly role: Role;
    };

export interface Resource {
  readonly familyId?: string;
  readonly memberId?: string;
}

type Rule = (actor: Actor, resource: Resource) => boolean;

const rules = {
  'health.read': () => true,
} satisfies Record<string, Rule>;

export type Action = keyof typeof rules;

function isAction(action: string): action is Action {
  return Object.hasOwn(rules, action);
}

export function authorise(actor: Actor, action: Action, resource: Resource): boolean {
  const rule: Rule | undefined = isAction(action) ? rules[action] : undefined;
  return rule?.(actor, resource) ?? false;
}
