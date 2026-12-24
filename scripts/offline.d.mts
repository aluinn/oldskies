import type { Plugin } from 'vite';

export function workerSource(files: string[], version: string): string;
export function offline(): Plugin;
