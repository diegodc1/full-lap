import { runError } from './run-error';

describe('runError', () => {
  it('explains the connection, rejected and already running cases', () => {
    expect(runError(0)).toBe('Sem conexão com a API.');
    expect(runError(400)).toBe('A busca não foi aceita para essas opções.');
    expect(runError(409)).toBe('Já existe uma busca em andamento. Espere ela terminar.');
    expect(runError(500)).toBe('A busca falhou. Tente de novo.');
  });
});
