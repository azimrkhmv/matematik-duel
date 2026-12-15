import type { ComponentType } from 'react';
import type { Game } from '../engine';
import { RocketWorld } from './rocket';
import { VolcanoWorld } from './volcano';
import { RopeWorld } from './rope';
import type { WorldProps } from './types';

export const WORLDS: Record<Game, ComponentType<WorldProps>> = { rocket: RocketWorld, volcano: VolcanoWorld, rope: RopeWorld };
export type { WorldProps };
