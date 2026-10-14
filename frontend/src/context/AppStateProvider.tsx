import { type ReactNode, useEffect, useMemo, useReducer } from 'react'
import axios from 'axios'
import {
	appStateReducer,
	AppStateContext,
	initialAppState
} from './AppStateContext'

type StateResponse = {
	directories: string[]
}

export function AppStateProvider({ children }: { children: ReactNode }) {
	const [state, dispatch] = useReducer(appStateReducer, initialAppState)

	useEffect(() => {
		let isActive = true

		const loadCurrentDirectories = async () => {
			try {
				const { data } = await axios.get<StateResponse>('/api/state')

				if (isActive) {
					dispatch({
						type: 'setCurrentDirectories',
						directories: data.directories
					})
				}
			} catch (error) {
				console.error('Unable to load current directories:', error)
			}
		}

		void loadCurrentDirectories()

		return () => {
			isActive = false
		}
	}, [])

	const contextValue = useMemo(() => ({ state, dispatch }), [state])

	return (
		<AppStateContext.Provider value={contextValue}>
			{children}
		</AppStateContext.Provider>
	)
}
