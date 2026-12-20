# Themes plugin marketplace

This directory is the source of truth for the public [`themes-mcp-plugin`](https://github.com/mattastovall/themes-mcp-plugin) repository.

The public repository mirrors this directory into its marketplace root:

- `themes-mcp/` is the portable package and Claude plugin.
- `codex/themes-mcp/` is generated from the same source for the Codex marketplace.
- `.agents/plugins/marketplace.json` is the Codex marketplace manifest.
- `.claude-plugin/marketplace.json` is the Claude marketplace manifest.

For local development from this repository:

```sh
claude plugin marketplace add ./plugins
claude plugin install themes-mcp@themes-web

# From themes-web, build the same Codex package as the public marketplace.
marketplace=$(mktemp -d)
node scripts/package-themes-codex-marketplace.mjs "$marketplace"
codex plugin marketplace add "$marketplace"
codex plugin add themes-mcp --marketplace themes-web
```

The plugin connects to the hosted Themes MCP server at `https://mcp.themegen.ai`.
