import { getDirectory } from '../api/files';
import { useState, useEffect } from 'react';

const LIBRARY_BASE_PATH = '/library';

function FileBrowser() {
	const [loading, setLoading] = useState(true);
	const [directories, setDirectories] = useState<string[]>([]);
	const fetchDirectory = async (path?: string) => {
		try {
			const dirs = await getDirectory(path);
			return dirs;
		} catch (error) {
			console.error('Failed to fetch directory:', error);
		}
	};

	useEffect(() => {
		fetchDirectory(LIBRARY_BASE_PATH)
			.then((dirs) => {
				setDirectories(dirs || []);
			})
			.finally(() => {
				setLoading(false);
			});
	}, []);

	if (loading) {
		return <div>Loading...</div>;
	}

	return (
		<div>
			<ul>
				{directories.map((dir) => (
					<li key={dir}>{dir}</li>
				))}
			</ul>
		</div>
	);
}

export default FileBrowser;
