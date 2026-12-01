import joplin from 'api';
import { SettingItemType } from 'api/types';

const registerPluginSettings = async () => {
	const sectionGeneral = "General";

	await joplin.settings.registerSection(sectionGeneral, {
		label: "Bullet List",
		description: "Settings for the Bullet List plugin.",
		iconName: "fas fa-ellipsis-v",
	});

	await joplin.settings.registerSettings({
		['padding']: {
			section: sectionGeneral,
			label: "Left Padding",
			description: "The space size, in pixels, of left padding per level",
			type: SettingItemType.Int,
			public: true,
			value: 8,
			maximum: 16,
			minimum: 4,
			step: 1,
		},
		['line']: {
			section: sectionGeneral,
			label: "Line Thickness",
			description: "The line thickness, in pixels, of the bullet list",
			type: SettingItemType.Int,
			public: true,
			value: 4,
			maximum: 10,
			minimum: 2,
			step: 1,
		},
	});
}

const panelSetup = async () => {
	const innerPanel = await joplin.views.panels.create('bullet_panel');

	await joplin.views.panels.addScript(innerPanel, "./webview.css");
	await joplin.views.panels.addScript(innerPanel, "./webview.js");

	const startHtml = `
		<div>
			<progress style="accent-color: var(--joplin-color2);"></progress>
		</div>
	`;
	
	await joplin.views.panels.setHtml(innerPanel, startHtml);

	return innerPanel;
}


joplin.plugins.register({
	onStart: async function () {
		await registerPluginSettings();
		const panel = await panelSetup();

		await joplin.views.panels.onMessage(panel, (message: any) => {
			if (message.name === "scrollToHash") {
				joplin.commands.execute("scrollToHash", message.hash)
			}
		});

		// From https://stackoverflow.com/a/6234804/561309
		function scapeHTML(unsafe: string) {
			return unsafe
				.replace(/&/g, "&amp;")
				.replace(/</g, "&lt;")
				.replace(/>/g, "&gt;")
				.replace(/"/g, "&quot;")
				.replace(/'/g, "&#039;");
		}

		async function updateBulletView() {
			const folders = await joplin.data.get(['folders']);
			const innerHtml: string[] = [];

			console.info("Bullet List: Folders selected: ", folders.items.length);

			for(const folder of folders.items) {
				const notes = await joplin.data.get(['folders', folder.id, 'notes']);
				console.info("Bullet List: Notes selected: ", notes);

				const html = `
					<span class="bullet-folder">
						<p class="bullet-folder-name">${folder.title}</p>
						<ul class="bullet-folder-list">
							${notes.items.map((n: any) => {
								return `
									<li class="bullet-note-item" data-bullet-active="false">
										${n.title}
									</li>
								`;
							})}
						</ul>
					</span>
				`;

				innerHtml.push(html);
			}

			await joplin.views.panels.setHtml(panel, `
				<div class="bullet-container">
					${innerHtml.join('\n')}
				</div>
			`);
		}

		await joplin.workspace.onNoteSelectionChange(() => {
			updateBulletView();
		});

		await joplin.workspace.onNoteChange(() => {
			updateBulletView();
		});

		updateBulletView();
	},
});
