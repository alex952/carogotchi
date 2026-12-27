import { Screen } from './screen';

export interface ForbiddenScreenProps {
  readonly onHome: () => void;
}

/** Placeholder of the contracts of story 1.2. */
export function ForbiddenScreen(_props: ForbiddenScreenProps) {
  return <Screen title="Aquí no se puede pasar">{null}</Screen>;
}
