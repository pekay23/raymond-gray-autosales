# Development Guide for Raymond Gray Auto Sales

## Package Manager

**This project uses `bun` as its package manager.** Do not use `npm` or `yarn`.

### Commands

| Task | Command |
|------|---------|
| Install dependencies | `bun install` |
| Add a dependency | `bun add <package>` |
| Add a dev dependency | `bun add -D <package>` |
| Remove a dependency | `bun remove <package>` |
| Run dev server | `bun run dev` |
| Build for production | `bun run build` |
| Start production server | `bun run start` |
| Run linting | `bun run lint` |
| Run tests | `bun run test` |
| Full verification | `bun run verify:deployment` |

### Lock File

- **`bun.lock`** is the authoritative lock file
- Do not commit `package-lock.json` or `yarn.lock`
- If `node_modules` exists from a previous npm install, delete it and run `bun install`

### Why bun?

- Faster installs and cold starts
- Native TypeScript execution
- Built-in test runner and bundler
- Compatible with npm registry

### For CI/CD

Ensure the CI environment has bun installed:

```yaml
# Example: GitHub Actions
- uses: oven-sh/setup-bun@v1
  with:
    bun-version: latest
- run: bun install --frozen-lockfile
- run: bun run verify:deployment
```

### Node.js Compatibility

This project uses Next.js which requires Node.js APIs. Bun provides full Node.js compatibility, but if you encounter issues:

```bash
# Run with Node.js explicitly if needed
bun --bun node <script>
# Or use bun's node wrapper
bunx <command>
```