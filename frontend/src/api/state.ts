import axios from 'axios';
type StateResponse = {
	directories: string[];
};
/**
 *
 * Called when app first launches, to get the list of directories that have been uploaded to the server but not processed. Usually for times when user reloads the page with staged uploads
 */
const getStagedUploads = async () => {
	try {
		const { data } = await axios.get<StateResponse>('/api/state');

		return data.directories;
	} catch (error) {
		console.error('Unable to load current directories:', error);
	}
};

export { getStagedUploads };
