/** The message both search pickers show when a run request fails. */
export function runError(status: number): string {
  switch (status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return 'A busca não foi aceita para essas opções.';
    case 409:
      return 'Já existe uma busca em andamento. Espere ela terminar.';
    default:
      return 'A busca falhou. Tente de novo.';
  }
}
