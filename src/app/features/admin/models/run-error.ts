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

/** The same failures, worded for the automations page. */
export function automationError(status: number): string {
  switch (status) {
    case 400:
      return 'Essa automação não vale para esta categoria.';
    case 409:
      return 'Essa automação já está rodando. Espere ela terminar.';
    case 0:
      return runError(status);
    default:
      return 'Não deu certo. Tente de novo.';
  }
}

/** Why a photo choice, discard or "search others" failed. */
export function photoError(status: number): string {
  switch (status) {
    case 404:
      return 'Nenhuma foto nova encontrada para este circuito.';
    case 409:
      return 'Esta proposta mudou ou já foi decidida. Atualize a página.';
    case 0:
      return runError(status);
    default:
      return 'Não deu certo. Tente de novo.';
  }
}

/** Why saving or deleting a transmission rule failed. */
export function ruleError(status: number): string {
  switch (status) {
    case 400:
      return 'Confira a categoria, o ano e de 1 a 20 canais.';
    case 404:
      return 'A regra, a categoria ou um canal não existe mais. Atualize a página.';
    case 409:
      return 'Já existe uma regra para essa categoria, ano e tipo de sessão. Edite a que existe.';
    case 0:
      return runError(status);
    default:
      return 'Não deu certo. Tente de novo.';
  }
}

/** Why approving or rejecting a transmission proposal failed. */
export function transmissionProposalError(status: number): string {
  switch (status) {
    case 404:
    case 409:
      return 'Esta proposta já foi decidida ou a sessão foi apagada. A lista foi atualizada.';
    case 0:
      return runError(status);
    default:
      return 'Não deu certo. Tente de novo.';
  }
}
