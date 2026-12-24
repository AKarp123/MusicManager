import { useMemo } from 'react';
import type { QueuedUpload } from '@/types/upload';
import FolderDropdown from '@/components/FolderDropdown';
import { Button } from '@/components/Button';

type QueueTabProps = {
	queuedUploads: QueuedUpload[];
	isUploading: boolean;
	uploadProgress: number | null;
	isClearingTemp: boolean;
	onUpload: () => void;
	onClearQueue: () => void;
	onClearTemp: () => void;
};

const formatBytes = (bytes: number) => {
	if (bytes === 0) {
		return '0 B';
	}

	const units = ['B', 'KB', 'MB', 'GB'];
	const unitIndex = Math.min(
		Math.floor(Math.log(bytes) / Math.log(1024)),
		units.length - 1
	);
	const value = bytes / 1024 ** unitIndex;

	return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
};

export function QueueTab({
	queuedUploads,
	isUploading,
	uploadProgress,
	isClearingTemp,
	onUpload,
	onClearQueue,
	onClearTemp
}: QueueTabProps) {
	const totalSize = useMemo(
		() => queuedUploads.reduce((total, upload) => total + upload.file.size, 0),
		[queuedUploads]
	);
	const folders = useMemo(() => {
		const grouped: Record<string, QueuedUpload[]> = {};

		for (const upload of queuedUploads) {
			if (upload.source !== 'folder') {
				continue;
			}

			const folder = upload.relativePath.split('/')[0];
			grouped[folder] ??= [];
			grouped[folder].push(upload);
		}

		return grouped;
	}, [queuedUploads]);

	return (
		<aside className="flex min-h-0 flex-col overflow-hidden border border-white/25">
			<div className="border-b border-white/20 p-4">
				<div className="flex items-center justify-between gap-3">
					<h2 className="text-lg font-semibold">Queue</h2>
					<div className="flex gap-2">
						<Button
							variant="primary"
							size="small"
							type="button"
							disabled={queuedUploads.length === 0 || isUploading}
							onClick={onUpload}
						>
							{isUploading ? 'Uploading...' : 'Upload'}
						</Button>
						<Button
							variant="secondary"
							size="small"
							type="button"
							disabled={queuedUploads.length === 0 || isUploading}
							onClick={onClearQueue}
						>
							Clear
						</Button>
						<Button
							variant="danger"
							size="small"
							type="button"
							disabled={isUploading || isClearingTemp}
							onClick={onClearTemp}
						>
							{isClearingTemp ? 'Clearing Temp...' : 'Clear Temp'}
						</Button>
					</div>
				</div>
				<p className="mt-2 text-sm text-white/60">
					{isUploading && uploadProgress !== null
						? `Uploading ${Math.round(uploadProgress * 100)}%`
						: `${queuedUploads.length} file${queuedUploads.length === 1 ? '' : 's'} / ${formatBytes(totalSize)}`}
				</p>
				{isUploading && uploadProgress !== null ? (
					<div
						className="mt-2 h-1 overflow-hidden bg-white/20"
						role="progressbar"
						aria-label="Upload progress"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(uploadProgress * 100)}
					>
						<div
							className="h-full bg-white transition-[width] duration-150"
							style={{ width: `${uploadProgress * 100}%` }}
						/>
					</div>
				) : null}
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto">
				{queuedUploads.length > 0 ? (
					<ul className="divide-y divide-white/10">
						{queuedUploads
							.filter((upload) => upload.source === 'archive')
							.map((upload) => (
								<li className="space-y-1 p-4" key={upload.id}>
									<p className="break-all text-sm text-white">
										{upload.relativePath}
									</p>
									<p className="text-xs uppercase text-white/50">
										{formatBytes(upload.file.size)}
									</p>
								</li>
							))}
						{Object.entries(folders).map(([folder, uploads]) => (
							<FolderDropdown key={folder} folder={folder} files={uploads} />
						))}
					</ul>
				) : (
					<p className="p-4 text-sm text-white/60">No files queued.</p>
				)}
			</div>
		</aside>
	);
}
