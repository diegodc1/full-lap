import { automationError, runError } from './run-error';

describe('runError', () => {
  it('explains the connection, rejected and already running cases', () => {
    expect(runError(0)).toBe('Sem conexão com a API.');
    expect(runError(400)).toBe('A busca não foi aceita para essas opções.');
    expect(runError(409)).toBe('Já existe uma busca em andamento. Espere ela terminar.');
    expect(runError(500)).toBe('A busca falhou. Tente de novo.');
  });
});

describe('automationError', () => {
  it('words the same cases for the automations page', () => {
    expect(automationError(0)).toBe('Sem conexão com a API.');
    expect(automationError(400)).toBe('Essa automação não vale para esta categoria.');
    expect(automationError(409)).toBe('Essa automação já está rodando. Espere ela terminar.');
    expect(automationError(500)).toBe('Não deu certo. Tente de novo.');
  });
});
