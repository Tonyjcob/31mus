import { describe, expect, it } from 'vitest';

import {
  DEFAULT_API_PORT,
  DEFAULT_GAME_PORT,
  DEFAULT_HOST,
  DEFAULT_WEB_PORT,
} from './constants.js';
import { apiEnvSchema, gameEnvSchema, parseEnv, webClientEnvSchema, webEnvSchema } from './env.js';

describe('parseEnv', () => {
  it('aplica la interfaz y los puertos por defecto si no hay variables', () => {
    expect(parseEnv(apiEnvSchema, {})).toEqual({ HOST: DEFAULT_HOST, API_PORT: DEFAULT_API_PORT });
    expect(parseEnv(gameEnvSchema, {})).toEqual({
      HOST: DEFAULT_HOST,
      GAME_PORT: DEFAULT_GAME_PORT,
      NODE_ENV: 'development',
      LOG_LEVEL: 'info',
    });
    expect(parseEnv(webEnvSchema, {})).toEqual({ HOST: DEFAULT_HOST, WEB_PORT: DEFAULT_WEB_PORT });
  });

  it('convierte el puerto de texto a número y respeta HOST', () => {
    expect(parseEnv(apiEnvSchema, { HOST: '0.0.0.0', API_PORT: '4000' })).toEqual({
      HOST: '0.0.0.0',
      API_PORT: 4000,
    });
  });

  it('trata las variables vacías como no definidas', () => {
    expect(parseEnv(webEnvSchema, { HOST: '', WEB_PORT: '' })).toEqual({
      HOST: DEFAULT_HOST,
      WEB_PORT: DEFAULT_WEB_PORT,
    });
  });

  it('rechaza un puerto fuera de rango sin revelar el valor', () => {
    const secretLooking = '99999';
    expect(() => parseEnv(apiEnvSchema, { API_PORT: secretLooking })).toThrow(/API_PORT/);
    expect(() => parseEnv(apiEnvSchema, { API_PORT: secretLooking })).not.toThrow(
      new RegExp(secretLooking),
    );
  });

  it('rechaza un puerto que no es un número', () => {
    expect(() => parseEnv(gameEnvSchema, { GAME_PORT: 'abc' })).toThrow(/GAME_PORT/);
    expect(() => parseEnv(webEnvSchema, { WEB_PORT: 'abc' })).toThrow(/WEB_PORT/);
  });

  it('rechaza un puerto decimal', () => {
    expect(() => parseEnv(apiEnvSchema, { API_PORT: '30.5' })).toThrow(/API_PORT/);
  });
});

describe('gameEnvSchema', () => {
  it('admite NODE_ENV y LOG_LEVEL conocidos y rechaza el resto', () => {
    expect(parseEnv(gameEnvSchema, { NODE_ENV: 'production', LOG_LEVEL: 'warn' })).toMatchObject({
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
    });
    expect(() => parseEnv(gameEnvSchema, { NODE_ENV: 'prod' })).toThrow(/NODE_ENV/);
    expect(() => parseEnv(gameEnvSchema, { LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
  });
});

describe('webClientEnvSchema', () => {
  it('apunta al servidor de juego local por defecto y acepta otra URL http(s)', () => {
    expect(parseEnv(webClientEnvSchema, {})).toEqual({
      VITE_GAME_URL: `http://${DEFAULT_HOST}:${String(DEFAULT_GAME_PORT)}`,
    });
    expect(parseEnv(webClientEnvSchema, { VITE_GAME_URL: '' }).VITE_GAME_URL).toContain('2567');
    expect(
      parseEnv(webClientEnvSchema, { VITE_GAME_URL: 'https://juego.31mus.test' }).VITE_GAME_URL,
    ).toBe('https://juego.31mus.test');
  });

  it('rechaza lo que no es una URL http(s)', () => {
    for (const VITE_GAME_URL of ['juego', 'ftp://x.test', 'javascript:alert(1)']) {
      expect(() => parseEnv(webClientEnvSchema, { VITE_GAME_URL })).toThrow('VITE_GAME_URL');
    }
  });
});
