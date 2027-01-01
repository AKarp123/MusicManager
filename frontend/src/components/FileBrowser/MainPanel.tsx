import type { DirectoryEntry } from '@/types/Files';
import { File, Folder } from 'lucide-react';

type MainPanelProps = {
	entries: DirectoryEntry[];
	goToFolder: (folder: string) => void;
};
const MainPanel = ({ entries, goToFolder }: MainPanelProps) => {
	return (
		<ul>
			{entries.map((entry) =>
				entry.isDirectory ? (
					<div className="flex items-center space-x-2" key={entry.name}>
						<Folder />
						<li onClick={() => goToFolder(entry.name)}>{entry.name}/</li>
					</div>
				) : (
					<div className="flex items-center space-x-2" key={entry.name}>
						<File />
						<li>{entry.name}</li>
					</div>
				)
			)}
		</ul>
	);
};
export default MainPanel;
