// Types for the client's environment variables (see client/.env.example).
// Don't add imports to this file: they break the type augmentation.

interface ImportMetaEnv {
  /** Base URL of the API server, e.g. http://localhost:3000 */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
