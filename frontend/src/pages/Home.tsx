import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import axios from 'axios';
import { type QueuedUpload, type UploadMode } from '../types/upload';
import { Button } from '@/components/Button';
import { QueueTab } from '@/components/Home/QueueTab';
import { useAppState } from '@/context/AppStateContext';
import { useToast } from '@/context/ToastContext';

const archiveTypes = [
	'application/zip',
	'application/x-zip-compressed',
	'application/x-zip'
];

type SelectedFile = {
	file: File;
	relativePath?: string;
};

type DroppedFileEntry = {
	isFile: true;
	isDirectory: false;
	name: string;
	file: (
		successCallback: (file: File) => void,
		errorCallback: (error: DOMException) => void
	) => void;
};

type DroppedDirectoryEntry = {
	isFile: false;
	isDirectory: true;
	name: string;
	createReader: () => {
		readEntries: (
			successCallback: (entries: DroppedEntry[]) => void,
			errorCallback: (error: DOMException) => void
		) => void;
	};
};

type DroppedEntry = DroppedFileEntry | DroppedDirectoryEntry;

type DroppedDataTransferItem = {
	webkitGetAsEntry?: () => DroppedEntry | null;
};

const readEntries = async (
	reader: ReturnType<DroppedDirectoryEntry['createReader']>
): Promise<DroppedEntry[]> => {
	const entries: DroppedEntry[] = [];

	while (true) {
		const batch = await new Promise<DroppedEntry[]>((resolve, reject) => {
			reader.readEntries(resolve, reject);
		});

		if (batch.length === 0) {
			return entries;
		}

		entries.push(...batch);
	}
};

const getDroppedFiles = async (
	entry: DroppedEntry,
	parentPath = ''
): Promise<SelectedFile[]> => {
	const relativePath = parentPath ? `${parentPath}/${entry.name}` : entry.name;

	if (entry.isFile) {
		const file = await new Promise<File>((resolve, reject) => {
			entry.file(resolve, reject);
		});

		return parentPath ? [{ file, relativePath }] : [{ file }];
	}

	const entries = await readEntries(entry.createReader());
	const files = await Promise.all(
		entries.map((child) => getDroppedFiles(child, relativePath))
	);

	return files.flat();
};

type UploadResponse = {
	error?: string;
	folder?: string;
	folders?: string[];
};

const uploadFiles = async (
	uploads: QueuedUpload[],
	mode: UploadMode,
	onProgress: (progress: number) => void
): Promise<string[]> => {
	const formData = new FormData();
	formData.append('mode', mode);

	for (const upload of uploads) {
		formData.append('files', upload.file);

		if (mode === 'folder') {
			formData.append('relativePaths', upload.relativePath);
		}
	}

	try {
		const { data } = await axios.post<UploadResponse>('/api/upload', formData, {
			withCredentials: true,
			onUploadProgress: (event) => {
				if (event.total) {
					onProgress(Math.min(event.loaded / event.total, 1));
				}
			}
		});

		onProgress(1);
		return data.folders || [];
	} catch (error) {
		if (axios.isAxiosError<UploadResponse>(error)) {
			throw new Error(
				error.response?.data.error || 'The upload could not be completed.'
			);
		}

		throw error;
	}
};

export function Home() {
	const archiveInputRef = useRef<HTMLInputElement | null>(null);
	const folderInputRef = useRef<HTMLInputElement | null>(null);
	const [queuedUploads, setQueuedUploads] = useState<QueuedUpload[]>([]);
	const [isUploading, setIsUploading] = useState(false);
	const [uploadProgress, setUploadProgress] = useState<number | null>(null);
	const [isClearingTemp, setIsClearingTemp] = useState(false);
	const { showToast } = useToast();
	const { dispatch } = useAppState();

	const addFiles = (files: SelectedFile[]) => {
		const nextUploads: QueuedUpload[] = [];
		for (const {
			file,
			relativePath: folderPath = file.webkitRelativePath
		} of files) {
			const source = folderPath ? 'folder' : 'archive';
			if (!folderPath && !archiveTypes.includes(file.type)) continue;
			const relativePath = folderPath || file.name;
			nextUploads.push({
				id: `${source}-${file.name}-${file.size}-${file.lastModified}-${relativePath}`,
				file,
				relativePath,
				source
			});
		}
		const skippedCount = files.length - nextUploads.length;
		if (!nextUploads.length) {
			showToast({
				title: 'No files added',
				message: 'Choose a .zip archive or a folder with files.',
				type: 'warning'
			});
			return;
		}

		setQueuedUploads((currentUploads) => {
			const uploadsById = new Map(
				currentUploads.map((upload) => [upload.id, upload])
			);

			for (const upload of nextUploads) {
				uploadsById.set(upload.id, upload);
			}

			return [...uploadsById.values()].sort((first, second) =>
				first.relativePath.localeCompare(second.relativePath)
			);
		});

		showToast({
			title: 'Files added',
			message:
				skippedCount > 0
					? `Added ${nextUploads.length} file${nextUploads.length === 1 ? '' : 's'} and skipped ${skippedCount} unsupported file${skippedCount === 1 ? '' : 's'}.`
					: `Added ${nextUploads.length} file${nextUploads.length === 1 ? '' : 's'}.`,
			type: skippedCount > 0 ? 'warning' : 'success'
		});
	};

	const handleSelection = (event: ChangeEvent<HTMLInputElement>) => {
		addFiles(Array.from(event.target.files ?? [], (file) => ({ file })));
		event.target.value = '';
	};

	const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		if (isUploading) return;
		const items = Array.from(
			event.dataTransfer.items
		) as unknown as DroppedDataTransferItem[];
		const entries = items
			.map((item) => item.webkitGetAsEntry?.())
			.filter(
				(entry): entry is DroppedEntry => entry !== null && entry !== undefined
			);

		try {
			if (entries.length > 0) {
				const files = await Promise.all(
					entries.map((entry) => getDroppedFiles(entry))
				);
				addFiles(files.flat());
				return;
			}

			addFiles(Array.from(event.dataTransfer.files).map((file) => ({ file })));
		} catch (error) {
			showToast({
				title: 'Unable to read dropped folder',
				message:
					error instanceof Error
						? error.message
						: 'The dropped folder could not be read.',
				type: 'error'
			});
		}
	};

	const clearQueue = () => {
		setQueuedUploads([]);
	};

	const clearStagedUploads = async () => {
		if (isClearingTemp || isUploading) {
			return;
		}

		setIsClearingTemp(true);

		try {
			await axios.post('/api/clear');

			showToast({
				title: 'Staged uploads cleared',
				type: 'success'
			});
			dispatch({ type: 'clearCurrentDirectories' });
		} catch (error) {
			const message = axios.isAxiosError<UploadResponse>(error)
				? error.response?.data.error
				: undefined;
			showToast({
				title: 'Unable to clear staged uploads',
				message:
					message ||
					(error instanceof Error
						? error.message
						: 'The staged uploads could not be cleared.'),
				type: 'error'
			});
		} finally {
			dispatch({ type: 'clearCurrentDirectories' });
			setIsClearingTemp(false);
		}
	};

	const submitUploads = async () => {
		if (queuedUploads.length === 0 || isUploading) {
			return;
		}

		const archiveUploads = queuedUploads.filter(
			(upload) => upload.source === 'archive'
		);
		const folderUploads = queuedUploads.filter(
			(upload) => upload.source === 'folder'
		);
		const uploadedIds = new Set<string>();
		const uploadedFolders: string[] = [];
		const totalUploadBytes = Math.max(
			queuedUploads.reduce((total, upload) => total + upload.file.size, 0),
			1
		);
		const archiveUploadBytes = archiveUploads.reduce(
			(total, upload) => total + upload.file.size,
			0
		);

		setIsUploading(true);
		setUploadProgress(0);

		try {
			if (archiveUploads.length > 0) {
				uploadedFolders.push(
					...(await uploadFiles(archiveUploads, 'archive', (progress) => {
						setUploadProgress(
							(archiveUploadBytes * progress) / totalUploadBytes
						);
					}))
				);
				archiveUploads.forEach((upload) => uploadedIds.add(upload.id));
			}

			if (folderUploads.length > 0) {
				uploadedFolders.push(
					...(await uploadFiles(folderUploads, 'folder', (progress) => {
						setUploadProgress(
							(archiveUploadBytes +
								(totalUploadBytes - archiveUploadBytes) * progress) /
								totalUploadBytes
						);
					}))
				);
				folderUploads.forEach((upload) => uploadedIds.add(upload.id));
			}

			setQueuedUploads((uploads) =>
				uploads.filter((upload) => !uploadedIds.has(upload.id))
			);
			dispatch({
				type: 'addCurrentDirectories',
				directories: uploadedFolders
			});
			showToast({
				title: 'Upload complete',
				message: `Staged ${uploadedFolders.length} folder${uploadedFolders.length === 1 ? '' : 's'} for processing.`,
				type: 'success'
			});
		} catch (error) {
			setQueuedUploads((uploads) =>
				uploads.filter((upload) => !uploadedIds.has(upload.id))
			);
			showToast({
				title: 'Upload failed',
				message:
					error instanceof Error
						? error.message
						: 'The upload could not be completed.',
				type: 'error'
			});
		} finally {
			setIsUploading(false);
			setUploadProgress(null);
		}
	};

	return (
		<>
			<div className="border-b border-white/20 pb-5">
				<p className="text-sm font-semibold uppercase text-white/60">Upload</p>
				<h1 className="mt-1 text-3xl font-semibold">Add Music</h1>
			</div>

			<div className="grid flex-1 gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
				<div
					className="flex min-h-80 flex-col items-center justify-center border border-dashed border-white/35 p-8 text-center transition hover:border-white"
					onDragOver={(event) => event.preventDefault()}
					onDrop={handleDrop}
				>
					<input
						ref={archiveInputRef}
						className="hidden"
						type="file"
						accept={archiveTypes.join(',')}
						multiple
						onChange={handleSelection}
					/>
					<input
						ref={(node) => {
							folderInputRef.current = node;

							if (node) {
								node.setAttribute('webkitdirectory', '');
								node.setAttribute('directory', '');
							}
						}}
						className="hidden"
						type="file"
						multiple
						onChange={handleSelection}
					/>

					<div className="max-w-xl space-y-5">
						<h2 className="text-2xl font-semibold">
							Drop ZIP archives and folders here
						</h2>
						<div className="flex flex-wrap justify-center gap-3">
							<Button
								variant="primary"
								disabled={isUploading}
								onClick={() => archiveInputRef.current?.click()}
							>
								Choose Archives
							</Button>
							<Button
								disabled={isUploading}
								onClick={() => folderInputRef.current?.click()}
							>
								Choose Folder
							</Button>
						</div>
					</div>
				</div>
				<QueueTab
					queuedUploads={queuedUploads}
					isUploading={isUploading}
					uploadProgress={uploadProgress}
					isClearingTemp={isClearingTemp}
					onUpload={submitUploads}
					onClearQueue={clearQueue}
					onClearTemp={clearStagedUploads}
				/>
			</div>
		</>
	);
}
