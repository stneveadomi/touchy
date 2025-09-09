# Touchy Plugin

A simple Obsidian plugin that automatically adds a "touched" date to the frontmatter of markdown files when they are modified.

## Features

- Automatically detects when markdown files are modified
- Adds a `touched` property with the current date (YYYY-MM-DD format) to the frontmatter
- Maintains a list of ALL dates when the file was modified
- If today's date is already in the list, it does nothing
- If the file has been modified on different days, it keeps a chronological list
- Works with existing frontmatter or creates new frontmatter if none exists

## Installation

1. Copy this plugin folder to your vault's `.obsidian/plugins/` directory
2. Install dependencies: `npm install`
3. Build the plugin: `npm run build`
4. Enable the plugin in Obsidian's Community Plugins settings

## Development

To develop this plugin:

1. Install dependencies: `npm install`
2. Start development mode: `npm run dev`
3. Make changes to `main.ts`
4. The plugin will automatically rebuild when files change

## How it works

When you modify any markdown file in your vault, the plugin will:

1. Extract any existing `touched` dates from the frontmatter
2. Check if today's date is already in the list
3. If today's date is NOT in the list, add it to maintain a chronological record
4. If today's date is already there, do nothing
5. If no frontmatter exists, create new frontmatter with today's date

## Examples

**First modification (January 15th):**
```markdown
# My Note

Some content here.
```

After first modification:
```markdown
---
touched: 2024-01-15
---

# My Note

Some content here.
```

**Second modification (January 20th):**
```markdown
---
touched: [
  "2024-01-15",
  "2024-01-20"
]
---

# My Note

Some content here.
```

**Third modification (same day - January 20th):**
No change - the plugin detects that 2024-01-20 is already in the list.

## License

MIT
