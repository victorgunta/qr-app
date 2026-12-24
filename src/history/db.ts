import { openDatabaseSync } from 'expo-sqlite';

import { createHistory } from './store';

export const history = createHistory(openDatabaseSync('history.db'));
