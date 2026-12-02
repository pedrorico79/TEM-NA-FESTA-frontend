import { useEffect, useState } from "react";

import { api } from "../../services/api";

import Kpi from "../shared/kpi/Kpi";
import Menu from "../shared/menu/Menu";
import FiltrosRelatorio from "../relatorios/FiltrosRelatorio";
import GraficosRelatorio from "../relatorios/GraficosRelatorio";
import { agruparPedidos } from "../relatorios/agruparPedidos";
import LoadingState from "../shared/LoadingState";
import { formatarMoeda, formatarPercentual } from "../relatorios/formatarPercentual";

import "../css/Relatorios.css";

async function carregarSeriePedidos({ de, ate, eventoId }) {
    const { data } = await api.get("/relatorios/busca-dinamica", {
        params: { dataInicio: de, dataFim: ate, eventoId },
    });
    return agruparPedidos(data || [], de, ate);
}

function Relatorios() {
    const hoje = new Date();

    const trintaDiasAtras = new Date();
    trintaDiasAtras.setDate(
        trintaDiasAtras.getDate() - 30
    );

    const formatarData = (data) => {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, "0");
        const dia = String(data.getDate()).padStart(2, "0");
        return `${ano}-${mes}-${dia}`;
    };

    const [dataInicial, setDataInicial] = useState(
        formatarData(trintaDiasAtras)
    );

    const [dataFinal, setDataFinal] = useState(
        formatarData(hoje)
    );

    const [periodo, setPeriodo] = useState("mes");
    const [tipoFiltro, setTipoFiltro] = useState("periodo");
    const [eventos, setEventos] = useState([]);
    const [eventoSelecionado, setEventoSelecionado] = useState("");
    const [eventosComDados, setEventosComDados] = useState(null);
    const [verificandoEventos, setVerificandoEventos] = useState(false);
    const [kpis, setKpis] = useState(null);
    const [seriePedidos, setSeriePedidos] = useState(null);
    const [produtosMaisVendidos, setProdutosMaisVendidos] = useState([]);
    const [comparativoEventos, setComparativoEventos] = useState([]);
    const [agrupamentoEvento, setAgrupamentoEvento] = useState("NENHUM");
    const [exibirEvolucaoEvento, setExibirEvolucaoEvento] = useState(false);
    const [erroRelatorio, setErroRelatorio] = useState("");
    const [carregandoRelatorio, setCarregandoRelatorio] = useState(false);
    const [chaveRelatorioCarregado, setChaveRelatorioCarregado] = useState("");

    const intervaloInvalido = Boolean(
        dataInicial && dataFinal && dataInicial > dataFinal
    );
    const chaveRelatorioAtual = `${tipoFiltro}|${dataInicial}|${dataFinal}|${eventoSelecionado}`;
    const relatorioPendente = carregandoRelatorio
        || (tipoFiltro === "periodo" && !intervaloInvalido && chaveRelatorioCarregado !== chaveRelatorioAtual)
        || (tipoFiltro === "evento" && Boolean(eventoSelecionado) && chaveRelatorioCarregado !== chaveRelatorioAtual);
    const nenhumEventoTemDados = tipoFiltro === "evento"
        && Array.isArray(eventosComDados)
        && eventosComDados.length === 0;
    const eventoSelecionadoSemDados = tipoFiltro === "evento"
        && Boolean(eventoSelecionado)
        && Array.isArray(eventosComDados)
        && !eventosComDados.includes(eventoSelecionado);
    const possuiFaturamentoOuProdutos = Number(kpis?.faturamentoTotal || 0) > 0
        || produtosMaisVendidos.length > 0;
    const relatorioSemPedidos = kpis !== null
        && !carregandoRelatorio
        && !erroRelatorio
        && (tipoFiltro === "evento"
            ? Boolean(eventoSelecionado)
                && Number(kpis?.totalPedidos || 0) === 0
                && !possuiFaturamentoOuProdutos
            : Number(kpis?.totalPedidos || 0) === 0
                && !possuiFaturamentoOuProdutos);

    function obterEventoMaisRecente(listaEventos) {
        const comDataFim = listaEventos.filter((evento) => evento.dataFim);
        const candidatos = comDataFim.length
            ? comDataFim
            : listaEventos.filter((evento) => evento.dataInicio);
        if (!candidatos.length) return listaEventos[listaEventos.length - 1];

        return candidatos.reduce((maisRecente, evento) => {
            const dataAtual = evento.dataFim || evento.dataInicio;
            const dataMaisRecente = maisRecente.dataFim || maisRecente.dataInicio;
            return dataAtual > dataMaisRecente ? evento : maisRecente;
        });
    }

    function alterarTipoFiltro(tipo) {
        setTipoFiltro(tipo);
        if (tipo === "evento") setEventoSelecionado("");
    }

    function alterarPeriodo(novoPeriodo) {
        setPeriodo(novoPeriodo);
        if (novoPeriodo === "personalizado") return;

        const fim = new Date();
        const inicio = new Date(fim);
        if (novoPeriodo === "mes") inicio.setDate(inicio.getDate() - 30);
        if (novoPeriodo === "6meses") inicio.setMonth(inicio.getMonth() - 6);
        if (novoPeriodo === "ano") {
            inicio.setMonth(0, 1);
        }

        setDataInicial(formatarData(inicio));
        setDataFinal(formatarData(fim));
    }

    useEffect(() => {
        let ativo = true;
        api.get("/eventos")
            .then((response) => {
                if (ativo) setEventos(response.data || []);
            })
            .catch((error) => {
                console.error("Erro ao carregar eventos para o relatório:", error.response?.data || error);
                if (ativo) setErroRelatorio("Não foi possível carregar a lista de eventos.");
            });
        return () => { ativo = false; };
    }, []);

    useEffect(() => {
        if (tipoFiltro !== "evento" || !eventos.length || eventoSelecionado) return;
        if (eventosComDados === null) return;

        const eventosOrdenados = [...eventos].sort((a, b) => {
            const dataA = a.dataFim || a.dataInicio || "";
            const dataB = b.dataFim || b.dataInicio || "";
            return dataB.localeCompare(dataA);
        });
        const eventoMaisRecenteComDados = eventosOrdenados.find((evento) =>
            Array.isArray(eventosComDados) && eventosComDados.includes(String(evento.id))
        );
        const eventoPadrao = eventoMaisRecenteComDados || obterEventoMaisRecente(eventos);
        if (eventoPadrao) setEventoSelecionado(String(eventoPadrao.id));
    }, [tipoFiltro, eventos, eventoSelecionado, eventosComDados]);

    useEffect(() => {
        if (tipoFiltro !== "evento" || !eventos.length || eventosComDados !== null) return undefined;

        let ativo = true;
        setVerificandoEventos(true);
        const eventosComPeriodo = eventos.filter((evento) => evento.dataInicio && evento.dataFim);
        Promise.allSettled(eventosComPeriodo.map((evento) =>
            api.get("/relatorios/kpis", {
                params: {
                    de: evento.dataInicio,
                    ate: evento.dataFim,
                    eventoId: evento.id,
                },
            })
        ))
            .then((respostas) => {
                if (!ativo) return;
                const eventosQueTemDados = respostas.flatMap((resposta, index) => {
                    if (resposta.status !== "fulfilled") return [];
                    const dados = resposta.value.data;
                    return Number(dados?.totalPedidos || 0) > 0
                        || Number(dados?.faturamentoTotal || 0) > 0
                        ? [String(eventosComPeriodo[index].id)]
                        : [];
                });
                setEventosComDados(eventosQueTemDados);
            })
            .catch((error) => {
                console.error("Erro ao verificar eventos com dados:", error.response?.data || error);
                if (ativo) {
                    setEventosComDados(false);
                    setErroRelatorio("Não foi possível verificar quais eventos têm dados.");
                }
            })
            .finally(() => {
                if (ativo) setVerificandoEventos(false);
            });

        return () => { ativo = false; };
    }, [tipoFiltro, eventos, eventosComDados]);

    useEffect(() => {
        if (tipoFiltro === "periodo" && (!dataInicial || !dataFinal || intervaloInvalido)) {
            setCarregandoRelatorio(false);
            return undefined;
        }

        let ativo = true;
        setErroRelatorio("");
        setCarregandoRelatorio(true);

        async function carregarPorEvento() {
            if (!eventoSelecionado) {
                setKpis(null);
                setSeriePedidos(null);
                setProdutosMaisVendidos([]);
                setComparativoEventos([]);
                setAgrupamentoEvento("NENHUM");
                setExibirEvolucaoEvento(false);
                setCarregandoRelatorio(false);
                return;
            }

            const evento = eventos.find((item) => String(item.id) === eventoSelecionado);
            if (!evento?.dataInicio || !evento?.dataFim) {
                setKpis(null);
                setSeriePedidos(null);
                setProdutosMaisVendidos([]);
                setComparativoEventos([]);
                setAgrupamentoEvento("NENHUM");
                setExibirEvolucaoEvento(false);
                setErroRelatorio("Este evento não tem um período completo para gerar o relatório.");
                setChaveRelatorioCarregado(chaveRelatorioAtual);
                setCarregandoRelatorio(false);
                return;
            }

            const params = {
                de: evento.dataInicio,
                ate: evento.dataFim,
                eventoId: Number(eventoSelecionado),
            };
            const respostas = await Promise.allSettled([
                api.get("/relatorios/kpis", { params }),
                carregarSeriePedidos(params),
                api.get("/relatorios/produtos-mais-vendidos", {
                    params: { ...params, page: 0, size: 10 },
                }),
                api.get(`/relatorios/eventos/${eventoSelecionado}/evolucao`),
            ]);

            if (!ativo) return;

            const [kpi, serie, produtos, evolucao] = respostas;
            setKpis(kpi.status === "fulfilled" ? kpi.value.data : null);
            setSeriePedidos(serie.status === "fulfilled" ? serie.value : null);
            setProdutosMaisVendidos(produtos.status === "fulfilled"
                ? produtos.value.data?.content || []
                : []);

            const dadosEvolucao = evolucao.status === "fulfilled"
                ? evolucao.value.data
                : null;
            const agrupamento = dadosEvolucao?.agrupamento || "NENHUM";
            const serieEvolucao = dadosEvolucao?.dados || [];
            setAgrupamentoEvento(agrupamento);
            setComparativoEventos(serieEvolucao);
            setExibirEvolucaoEvento(agrupamento !== "NENHUM" && serieEvolucao.length > 0);

            const falhas = respostas.filter((resposta) => resposta.status === "rejected");
            if (falhas.length) {
                falhas.forEach((falha) => console.error("Erro ao carregar dados do evento:", falha.reason?.response?.data || falha.reason));
                setErroRelatorio("Alguns dados do evento não puderam ser carregados.");
            }
            setChaveRelatorioCarregado(chaveRelatorioAtual);
            setCarregandoRelatorio(false);
        }

        async function carregarPorPeriodo() {
            const params = { de: dataInicial, ate: dataFinal };
            const respostas = await Promise.allSettled([
                api.get("/relatorios/kpis", { params }),
                carregarSeriePedidos(params),
                api.get("/relatorios/produtos-mais-vendidos", {
                    params: { ...params, page: 0, size: 10 },
                }),
                api.get("/relatorios/comparativo-eventos", { params }),
            ]);

            if (!ativo) return;
            const [kpi, serie, produtos, eventosResponse] = respostas;
            setAgrupamentoEvento("NENHUM");
            setKpis(kpi.status === "fulfilled" ? kpi.value.data : null);
            setSeriePedidos(serie.status === "fulfilled" ? serie.value : null);
            setProdutosMaisVendidos(produtos.status === "fulfilled" ? produtos.value.data?.content || [] : []);
            const dadosComparativo = eventosResponse.status === "fulfilled" ? eventosResponse.value.data || [] : [];
            setComparativoEventos(dadosComparativo);
            setExibirEvolucaoEvento(dadosComparativo.length > 0);

            const falhas = respostas.filter((resposta) => resposta.status === "rejected");
            if (falhas.length) {
                falhas.forEach((falha) => console.error("Erro ao carregar dados do relatório:", falha.reason?.response?.data || falha.reason));
                setErroRelatorio("Não foi possível carregar os relatórios.");
            }
            setChaveRelatorioCarregado(chaveRelatorioAtual);
            setCarregandoRelatorio(false);
        }

        if (tipoFiltro === "evento") carregarPorEvento();
        else carregarPorPeriodo();

        return () => { ativo = false; };
        }, [dataInicial, dataFinal, intervaloInvalido, tipoFiltro, eventoSelecionado, eventos, chaveRelatorioAtual]);

    return (
        <div className="relatorios-layout">

            <Menu active="relatorios" />

            <main className="relatorios">

                <h1>Relatórios</h1>

                <FiltrosRelatorio
                    dataInicial={dataInicial}
                    dataFinal={dataFinal}
                    periodo={periodo}
                    setTipoFiltro={alterarTipoFiltro}
                    tipoFiltro={tipoFiltro}
                    eventos={eventos}
                    eventoSelecionado={eventoSelecionado}
                    setEventoSelecionado={setEventoSelecionado}
                    onPeriodoChange={alterarPeriodo}
                    setDataInicial={setDataInicial}
                    setDataFinal={setDataFinal}
                    intervaloInvalido={intervaloInvalido}
                />

                {tipoFiltro === "periodo" && intervaloInvalido && (
                    <p className="relatorio-erro-filtro" role="alert">
                        A data inicial precisa ser anterior ou igual à data final.
                    </p>
                )}

                {!relatorioPendente && !verificandoEventos && erroRelatorio && (
                    <p className="relatorio-erro-card" role="alert">{erroRelatorio}</p>
                )}

                {relatorioPendente && (
                    <LoadingState className="relatorio-carregando" label="Carregando relatório…" />
                )}

                {tipoFiltro === "evento" && verificandoEventos && (
                    <LoadingState className="relatorio-carregando" label="Verificando eventos…" />
                )}

                {tipoFiltro === "evento" && !verificandoEventos && eventos.length === 0 && (
                    <p className="relatorio-estado-vazio" role="status">Nenhum evento cadastrado para analisar.</p>
                )}

                {nenhumEventoTemDados && (
                    <p className="relatorio-estado-vazio" role="status">Ainda não há pedidos registrados para nenhum evento.</p>
                )}

                {eventoSelecionadoSemDados && !nenhumEventoTemDados && (
                    <p className="relatorio-estado-vazio" role="status">Este evento ainda não possui pedidos dentro do período dele.</p>
                )}

                {!relatorioPendente && relatorioSemPedidos && (tipoFiltro === "periodo" || (!eventoSelecionadoSemDados && !nenhumEventoTemDados)) && (
                    <section className="relatorio-vazio-card" role="status">
                        <span className="relatorio-vazio-icone" aria-hidden="true">
                            <ion-icon name="bar-chart-outline"></ion-icon>
                        </span>
                        <div>
                            <h2>{tipoFiltro === "evento" ? "Ainda sem pedidos neste evento" : "Nenhum pedido neste período"}</h2>
                            <p>
                                {tipoFiltro === "evento"
                                    ? "Quando houver pedidos associados a este evento, os indicadores e gráficos aparecerão aqui."
                                    : "Escolha outro período para visualizar os indicadores e gráficos dos pedidos."}
                            </p>
                        </div>
                    </section>
                )}

                {!relatorioPendente && kpis !== null && !erroRelatorio && !relatorioSemPedidos && (tipoFiltro === "periodo" || (tipoFiltro === "evento" && eventoSelecionado && !eventoSelecionadoSemDados && !nenhumEventoTemDados)) && <>
                <section className="kpis">

                    <Kpi
                        icon="cube-outline"
                        title="TOTAL DE PEDIDOS"
                        value={kpis?.totalPedidos ?? 0}
                        description={`${kpis?.totalEntregues ?? 0} entregue(s)`}
                        iconColor="#3b82f6"
                        iconBackground="#dbeafe"
                    />

                    <Kpi
                        icon="time-outline"
                        title="TAXA DE CONCLUSÃO"
                        value={`${formatarPercentual(kpis?.taxaConclusaoPorcentagem)}%`}
                        description={`${kpis?.totalEntregues ?? 0} de ${kpis?.totalPedidos ?? 0} pedidos entregues`}
                        iconColor="#f59e0b"
                        iconBackground="#fef3c7"
                    />

                    <Kpi
                        icon="checkmark-circle"
                        title="FATURAMENTO"
                        value={formatarMoeda(kpis?.faturamentoTotal)}
                        description={tipoFiltro === "evento"
                            ? "Vendas pelo valor dos pedidos deste evento"
                            : "Vendas pelo valor dos pedidos no período"}
                        iconColor="#22c55e"
                        iconBackground="#dcfce7"
                    />

                    <Kpi
                        icon="calendar-outline"
                        title="PERÍODO"
                        value={`${kpis?.periodoDias ?? 0} dias`}
                        description={`${kpis?.totalEntregues ?? 0} entrega(s)`}
                        iconColor="#8b5cf6"
                        iconBackground="#ede9fe"
                    />

                </section>

                <GraficosRelatorio
                    seriePedidos={seriePedidos}
                    comparativoEventos={comparativoEventos}
                    produtosMaisVendidos={produtosMaisVendidos}
                    modoEvento={tipoFiltro === "evento"}
                    agrupamentoEvento={agrupamentoEvento}
                    exibirEvolucaoEvento={exibirEvolucaoEvento}
                />
                </>}

                {tipoFiltro === "evento" && !eventoSelecionado && eventos.length > 0 && !verificandoEventos && !nenhumEventoTemDados && (
                    <p className="relatorio-estado-vazio">Selecione um evento para ver a análise.</p>
                )}

            </main>

        </div>
    );
}

export default Relatorios;
