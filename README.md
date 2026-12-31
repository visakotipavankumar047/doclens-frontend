# DocLens frontend

This React workspace loads its page data from the DocLens API by default. Start the backend from `backend/`, then run `npm run dev` here. The default API URL is `http://localhost:8000`; set `VITE_API_BASE_URL` on preview and production builds. If the API requires a workspace key, enter it in the browser access dialog.

To run the standalone visual demo, set `VITE_MOCK_MODE=true`. A live API failure is reported as an error in the workspace. Preview files, benchmark results, and manual corrections are persisted by the backend in live mode.

```bash
npm run lint
npm run build
node --test src/tests/core.test.ts
```

Page API clients live in `src/services/`. The API endpoint map and setup are in the [backend README](../backend/README.md).
