import { Entry } from '../features/entry/entry';
import { useOnline } from './use-online';

export function App() {
  const online = useOnline();
  return (
    <>
      <div class="band-region" role="status">
        {!online && <p class="band">No hay conexión</p>}
      </div>
      <Entry />
    </>
  );
}
