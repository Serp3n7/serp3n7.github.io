import js from '@eslint/js'
import globals from 'globals'
import { defineConfig, globalIgnores } from 'eslint/config'

// Lints the site's own scripts. The design kit copied into public/assets keeps its upstream style
// and is not linted here.
export default defineConfig([
  globalIgnores(['dist', 'public/assets/**', '!public/assets/glass', '!public/assets/glass/**', '!public/assets/theme', '!public/assets/theme/**']),
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.browser },
  },
])
