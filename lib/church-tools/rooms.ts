// The Office's subroom for a church's own tools, when this person has one to
// find in it. Apart from the room itself, so the Office stays light.

import tools from '@church-tools';
import type { Room } from '@/components/Rooms';
import { toolsFor } from './contract';

export const churchRooms = (role?: string): Room[] =>
  (toolsFor(role, tools).length ? [{ id: 'church-tools', label: '🧰 Our own tools' }] : []);
