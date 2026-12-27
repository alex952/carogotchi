import { Button } from './button';
import { Screen } from './screen';

interface ForbiddenScreenProps {
  readonly onHome: () => void;
}

/** The server refused what a screen needs (E01-REQ-103). */
export function ForbiddenScreen({ onHome }: ForbiddenScreenProps) {
  return (
    <Screen title="Aquí no se puede pasar">
      <Button variant="primary" onClick={onHome}>
        Casa
      </Button>
    </Screen>
  );
}
