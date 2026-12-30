import { getDirectory } from '../api/files';
import { useState, useEffect } from 'react';

const LIBRARY_BASE_PATH = '/library';

function FileBrowser() {
	const [loading, setLoading] = useState(true);
	const [directories, setDirectories] = useState<string[]>([]);
	const [currentPath] = useState(LIBRARY_BASE_PATH);

	const fetchDirectory = (path?: string) => {
		getDirectory(path)
			.catch((error) => {
				console.error('Failed to fetch directory:', error);
			})
			.then((dirs) => {
				setDirectories(dirs || []);
			})
			.finally(() => {
				setLoading(false);
			});
	};

	useEffect(() => {
		fetchDirectory(LIBRARY_BASE_PATH);
	}, []);

	if (loading) {
		return <div>Loading...</div>;
	}

	return (
		<div>
			<div className="border px-1 my-3">{currentPath}</div>
			<ul>
				{directories.map((dir) => (
					<li key={dir}>{dir}</li>
				))}
			</ul>
		</div>
	);
}

export default FileBrowser;
