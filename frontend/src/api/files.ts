import axios from 'axios';

/**
 * Handles file operations such as uploading and fetching files
 */

/**
 * Fetches the directories for a given path
 * @param path The path to fetch directories for
 * @returns An array of directory names
 */
const getDirectory = async (path?: string) => {
	try {
		const response = await axios.get('/api/directory', {
			params: { path }
		});
		return response.data.directories;
	} catch (error) {
		console.error(`Error fetching directory for path ${path}:`, error);
		throw error;
	}
};

export { getDirectory };
