// What this project ships in the place for a church's own tools: nothing.
// A church that builds its own copy puts its tools in `church-tools/`, which
// git ignores here, and the build takes those instead (tsconfig.json,
// "@church-tools"; docs/CHURCH-TOOLS.md).

import type { ChurchTool } from './contract';

const tools: ChurchTool[] = [];
export default tools;
