import { getDirectory } from '../api/files';
import type { DirectoryEntry } from '@/types/Files';
import { useState, useEffect } from 'react';
import { useAppState } from '@/context/AppStateContext';
import MainPanel from '@/components/FileBrowser/MainPanel';
import { Button } from '@/components/Button';

function FileBrowser() {
	const [loading, setLoading] = useState(true);
	const [entries, setEntries] = useState<DirectoryEntry[]>([]);
	const { state, dispatch } = useAppState();
	const fetchDirectory = (path?: string) => {
		getDirectory(path)
			.catch((error) => {
				console.error('Failed to fetch directory:', error);
			})
			.then((dirs) => {
				if (!dirs) {
					setEntries([]);
					return;
				} else {
					const sorted = dirs.sort((a, b) => {
						if (a.isDirectory && !b.isDirectory) return -1;
						if (!a.isDirectory && b.isDirectory) return 1;
						return 0;
					});
					dirs = sorted;
				}
				setEntries(dirs);
			})
			.finally(() => {
				setLoading(false);
			});
	};

	useEffect(() => {
		fetchDirectory(state.currentPath);
	}, [state.currentPath]);

	const goBack = () => {
		dispatch({
			type: 'setCurrentPath',
			path: state.currentPath.split('/').slice(0, -1).join('/')
		});
	};

	const goToFolder = (folder: string) => {
		dispatch({
			type: 'setCurrentPath',
			path: `${state.currentPath}/${folder}`
		});
	};

	return (
		<div>
			<div className="flex items-center space-x-2">
				<Button
					size="small"
					onClick={goBack}
					disabled={state.currentPath === '/library'}
				>
					Back
				</Button>
				<div className="border px-1 my-3 ">{state.currentPath}</div>
			</div>
			{loading ? (
				<div>Loading...</div>
			) : (
				<MainPanel entries={entries} goToFolder={goToFolder} />
			)}
		</div>
	);
}

export default FileBrowser;
