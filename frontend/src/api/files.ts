import axios from 'axios';
import type { DirectoryEntry } from '@/types/Files.ts';

/**
 * Handles file operations such as uploading and fetching files
 */

/**
 * Fetches the files and folders for a given path
 * @param path The path to fetch files and folders for
 * @returns
 */
const getDirectory = async (path?: string): Promise<DirectoryEntry[]> => {
	try {
		const response = await axios.get<{ entries: DirectoryEntry[] }>(
			'/api/directory',
			{
				params: { path }
			}
		);
		return response.data.entries;
	} catch (error) {
		console.error(`Error fetching directory for path ${path}:`, error);
		throw error;
	}
};

export { getDirectory };
