import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";

function GraficoPedidos({ dados }) {
    const maiorQuantidade = dados.reduce((maior, item) => Math.max(maior, item.quantidade), 0);

    return (
        <div className="grafico-relatorio-wrapper">
            <ResponsiveContainer width="100%" height={260}>
                <BarChart data={dados} margin={{ top: 8, right: 12, bottom: 4, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                        dataKey="rotulo"
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                        tickMargin={7}
                        height={58}
                        tick={{ fontSize: dados.length > 18 ? 9 : 11, fill: "#594133" }}
                    />
                    <YAxis
                        width={44}
                        allowDecimals={false}
                        domain={[0, Math.max(5, maiorQuantidade)]}
                        tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                        formatter={(valor) => [valor, "Pedidos"]}
                        labelFormatter={(_, itens) => itens?.[0]?.payload.periodo}
                    />
                    <Bar
                        dataKey="quantidade"
                        fill="#6F4E37"
                        maxBarSize={44}
                        radius={[4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default GraficoPedidos;
