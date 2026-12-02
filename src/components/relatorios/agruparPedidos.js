const MILISSEGUNDOS_POR_DIA = 86_400_000;

const diaMes = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit", month: "2-digit", timeZone: "UTC",
});
const dataCompleta = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const mesAno = new Intl.DateTimeFormat("pt-BR", {
    month: "2-digit", year: "numeric", timeZone: "UTC",
});

function lerData(valor) {
    return Date.parse(`${String(valor).slice(0, 10)}T00:00:00Z`);
}

function inicioDoGrupo(data, unidade) {
    const inicio = new Date(data);
    if (unidade === "semana") inicio.setUTCDate(inicio.getUTCDate() - inicio.getUTCDay());
    if (unidade === "mês") inicio.setUTCDate(1);
    if (unidade === "ano") inicio.setUTCMonth(0, 1);
    return inicio.getTime();
}

function proximoGrupo(data, unidade) {
    const proximo = new Date(data);
    if (unidade === "ano") return proximo.setUTCFullYear(proximo.getUTCFullYear() + 1);
    if (unidade === "mês") return proximo.setUTCMonth(proximo.getUTCMonth() + 1);
    return data + (unidade === "semana" ? 7 : 1) * MILISSEGUNDOS_POR_DIA;
}

export function agruparPedidos(pedidos, dataInicio, dataFim) {
    const inicio = lerData(dataInicio);
    const fim = lerData(dataFim);
    const dias = (fim - inicio) / MILISSEGUNDOS_POR_DIA + 1;
    const unidade = dias <= 14 ? "dia" : dias <= 60 ? "semana" : dias <= 730 ? "mês" : "ano";
    const totais = new Map();

    for (const pedido of pedidos) {
        const data = lerData(pedido.dataPedido);
        if (!Number.isFinite(data) || data < inicio || data > fim) continue;

        const grupo = inicioDoGrupo(data, unidade);
        totais.set(grupo, (totais.get(grupo) || 0) + 1);
    }

    const dados = [];
    for (let grupo = inicioDoGrupo(inicio, unidade); grupo <= fim;) {
        const proximo = proximoGrupo(grupo, unidade);
        const primeiroDia = Math.max(grupo, inicio);
        const ultimoDia = Math.min(proximo - MILISSEGUNDOS_POR_DIA, fim);
        const rotulo = unidade === "ano"
            ? String(new Date(grupo).getUTCFullYear())
            : unidade === "mês" ? mesAno.format(grupo) : diaMes.format(primeiroDia);

        dados.push({
            rotulo,
            periodo: primeiroDia === ultimoDia
                ? dataCompleta.format(primeiroDia)
                : `${dataCompleta.format(primeiroDia)} a ${dataCompleta.format(ultimoDia)}`,
            quantidade: totais.get(grupo) || 0,
        });
        grupo = proximo;
    }
    return { unidade, dados };
}
