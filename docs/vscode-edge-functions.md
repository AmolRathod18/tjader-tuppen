# VS Code setup for Supabase Edge Functions

The React app uses Vite. Supabase Edge Functions run on Deno and use imports such as `npm:@supabase/supabase-js`. Configure Deno only for the functions directory so VS Code still uses its normal JavaScript and TypeScript support for the React app.

1. [Install Deno](https://docs.deno.com/runtime/getting_started/installation/) and confirm that `deno --version` works in a new terminal.
2. In VS Code, install the recommended **Deno** extension (`denoland.vscode-deno`).
3. Run **Preferences: Open Workspace Settings (JSON)** from the Command Palette. Merge these settings into the existing object:

   ```json
   {
     "deno.enable": true,
     "deno.enablePaths": ["./supabase/functions"]
   }
   ```

4. Run **Developer: Reload Window** and reopen `supabase/functions/employee-invite/index.ts`.

To type-check the function without deploying it, run from the repository root:

```sh
deno check --no-lock --node-modules-dir=none supabase/functions/employee-invite/index.ts
```

If VS Code cannot locate Deno, set `deno.path` to your local executable in workspace settings. Keep that machine-specific path out of Git.
