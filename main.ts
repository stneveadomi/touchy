import { Plugin, TFile, TAbstractFile } from 'obsidian';

export default class TouchyPlugin extends Plugin {
	private lastModifiedFile: string | null = null;
	private processingFile = false;

	async onload() {
		console.log('Loading Touchy plugin');

		// Register event listener for file modifications
		this.registerEvent(
			this.app.vault.on('modify', this.onFileModified.bind(this))
		);
	}

	async onFileModified(file: TAbstractFile) {
		// Only process markdown files
		if (!(file instanceof TFile) || file.extension !== 'md') {
			return;
		}

		// Prevent infinite loop: skip if we just modified this file
		if (this.processingFile || this.lastModifiedFile === file.path) {
			this.lastModifiedFile = null; // Reset flag
			return;
		}

		try {
			this.processingFile = true;

			// Read the file content
			const content = await this.app.vault.read(file);

			// Get current date in YYYY-MM-DD format
			const currentDate = new Date().toISOString().split('T')[0];

			// Get existing touched dates
			const existingDates = this.getTouchedDates(content);

			// Check if current date is already in the list
			if (existingDates.includes(currentDate)) {
				return; // Today's date already exists, do nothing
			}

			// Add current date to the list
			const updatedDates = [...existingDates, currentDate];

			// Update frontmatter with new touched dates
			const updatedContent = this.updateTouchedProperty(content, updatedDates);

			// Remember this file to prevent infinite loop
			this.lastModifiedFile = file.path;

			// Write the updated content back to the file
			await this.app.vault.modify(file, updatedContent);

		} catch (error) {
			console.error('Error updating file frontmatter:', error);
		} finally {
			this.processingFile = false;
		}
	}

	private getTouchedDates(content: string): string[] {
		const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---/;
		const match = content.match(frontmatterRegex);

		if (!match) {
			return []; // No frontmatter exists
		}

		const frontmatter = match[1];

		// Find the touched property and extract its value (handling multi-line arrays)
		const touchedRegex = /^touched\s*:\s*([\s\S]*?)(?=\n\w+\s*:|$)/m;
		const touchedMatch = frontmatter.match(touchedRegex);

		if (!touchedMatch) {
			return []; // No touched property exists
		}

		let touchedValue = touchedMatch[1].trim();

		// Handle different YAML formats
		if (touchedValue.startsWith('[') && touchedValue.includes(']')) {
			// Single-line or multi-line array format: ["2024-01-01", "2024-01-02"] or [ "date1", "date2" ]
			const arrayContent = touchedValue.match(/\[([\s\S]*?)\]/);
			if (arrayContent) {
				return arrayContent[1]
					.split(',')
					.map(date => date.trim().replace(/['"]/g, ''))
					.filter(date => date.length > 0 && date !== '[' && date !== ']');
			}
		} else if (touchedValue.includes('\n-') || touchedValue.startsWith('-')) {
			// YAML list format with dashes
			const lines = touchedValue.split('\n');
			const dates: string[] = [];

			for (const line of lines) {
				const dashMatch = line.match(/^\s*-\s+(.+)$/);
				if (dashMatch) {
					dates.push(dashMatch[1].trim().replace(/['"]/g, ''));
				}
			}

			return dates;
		} else {
			// Single date format
			return [touchedValue.replace(/['"]/g, '')];
		}

		return [];
	}

	private updateTouchedProperty(content: string, dates: string[]): string {
		const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---/;
		const match = content.match(frontmatterRegex);

		// Format dates as a clean single-line YAML array
		const formattedDates = dates.length === 1
			? dates[0]
			: '[' + dates.map(date => `"${date}"`).join(', ') + ']';

		if (match) {
			// Frontmatter exists, update or add touched property
			const existingFrontmatter = match[1];

			// Check if touched property already exists
			if (/^touched\s*:/m.test(existingFrontmatter)) {
				// Replace existing touched property (including multi-line arrays)
				const touchedRegex = /^touched\s*:\s*([\s\S]*?)(?=\n\w+\s*:|$)/m;
				const updatedFrontmatter = existingFrontmatter.replace(
					touchedRegex,
					`touched: ${formattedDates}`
				);
				return content.replace(frontmatterRegex, `---\n${updatedFrontmatter}\n---`);
			} else {
				// Add touched property to existing frontmatter
				const newFrontmatter = `---\n${existingFrontmatter}\ntouched: ${formattedDates}\n---`;
				return content.replace(frontmatterRegex, newFrontmatter);
			}
		} else {
			// No frontmatter exists, create new frontmatter
			const newFrontmatter = `---\ntouched: ${formattedDates}\n---\n`;
			return newFrontmatter + content;
		}
	}

	onunload() {
		console.log('Unloading Touchy plugin');
	}
}
