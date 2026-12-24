import { type ReactNode, useEffect, useMemo, useReducer } from 'react';
import {
	appStateReducer,
	AppStateContext,
	initialAppState
} from './AppStateContext';
import { getStagedUploads } from '@/api/state';

export function AppStateProvider({ children }: { children: ReactNode }) {
	const [state, dispatch] = useReducer(appStateReducer, initialAppState);

	useEffect(() => {
		let isActive = true;

		async function fetchStagedUploads() {
			const directories = await getStagedUploads();
			if (isActive && directories) {
				dispatch({
					type: 'setCurrentDirectories',
					directories
				});
			}
		}

		fetchStagedUploads();

		return () => {
			isActive = false;
		};
	}, []);

	const contextValue = useMemo(() => ({ state, dispatch }), [state]);

	return (
		<AppStateContext.Provider value={contextValue}>
			{children}
		</AppStateContext.Provider>
	);
}
