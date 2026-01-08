import React from 'react';
import { DollarSign, Calendar, TrendingUp, BarChart3, FileDown } from 'lucide-react';
import { Transaction, ReportType } from '../types';
import { CURRENCY_FORMATTER } from '../constants';

interface TransactionsProps {
  transactions: Transaction[];
  onRequestReport: (type: ReportType) => void;
}

export const Transactions: React.FC<TransactionsProps> = ({ transactions, onRequestReport }) => {
  const totalRevenue = transactions.reduce((acc, t) => acc + t.totalAmount, 0);
  const todayRevenue = transactions
    .filter(t => new Date(t.timestamp).toDateString() === new Date().toDateString())
    .reduce((acc, t) => acc + t.totalAmount, 0);

  // Generate last 7 days chart data
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const chartData = last7Days.map(date => {
    const dateStr = date.toDateString();
    const total = transactions
      .filter(t => new Date(t.timestamp).toDateString() === dateStr)
      .reduce((acc, t) => acc + t.totalAmount, 0);
    return {
      day: date.toLocaleDateString('pt-BR', { weekday: 'short' }),
      date: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      total
    };
  });

  const maxChartValue = Math.max(...chartData.map(d => d.total), 1); // Avoid div by zero

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <DollarSign className="text-nexus-accent" /> Histórico Financeiro
          </h2>
          <button
              onClick={() => onRequestReport('FINANCIAL')}
              className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
          >
              <FileDown size={18} /> Exportar
          </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-900/30 border border-emerald-500/30 p-6 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-emerald-500/20 rounded-full text-emerald-400">
            <TrendingUp size={32} />
          </div>
          <div>
            <p className="text-slate-400 text-sm">Faturamento Hoje</p>
            <p className="text-2xl font-bold text-white">{CURRENCY_FORMATTER.format(todayRevenue)}</p>
          </div>
        </div>
        <div className="bg-nexus-800 border border-nexus-700 p-6 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-blue-500/20 rounded-full text-blue-400">
            <DollarSign size={32} />
          </div>
          <div>
            <p className="text-slate-400 text-sm">Faturamento Total</p>
            <p className="text-2xl font-bold text-white">{CURRENCY_FORMATTER.format(totalRevenue)}</p>
          </div>
        </div>
      </div>

      {/* REVENUE CHART */}
      <div className="bg-nexus-800 rounded-xl border border-nexus-700 p-6">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
            <BarChart3 size={18} className="text-nexus-accent"/> Faturamento Semanal
        </h3>
        <div className="h-48 flex items-end justify-between gap-2">
            {chartData.map((item, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                     <div className="w-full relative h-32 flex items-end justify-center bg-nexus-900/50 rounded-t overflow-hidden">
                         <div 
                           className="w-full bg-nexus-accent/60 group-hover:bg-nexus-accent transition-all duration-500"
                           style={{ height: `${(item.total / maxChartValue) * 100}%` }}
                         ></div>
                         {item.total > 0 && (
                            <div className="absolute -top-8 bg-slate-800 text-white text-xs px-2 py-1 rounded border border-slate-600 opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap">
                                {CURRENCY_FORMATTER.format(item.total)}
                            </div>
                         )}
                     </div>
                     <div className="text-center">
                         <div className="text-xs text-slate-300 font-bold">{item.day}</div>
                         <div className="text-[10px] text-slate-500">{item.date}</div>
                     </div>
                </div>
            ))}
        </div>
      </div>

      <div className="bg-nexus-800 rounded-xl overflow-hidden border border-nexus-700">
        <div className="p-4 border-b border-nexus-700">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Calendar size={18} className="text-nexus-accent"/> Histórico Detalhado
            </h3>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead className="bg-nexus-900 text-slate-400 text-xs uppercase font-semibold">
                <tr>
                <th className="p-4">Data/Hora</th>
                <th className="p-4">Detalhes</th>
                <th className="p-4">Método</th>
                <th className="p-4 text-right">Valor</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-nexus-700 text-slate-300">
                {transactions.length === 0 ? (
                    <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-500 italic">Nenhuma transação registrada ainda.</td>
                    </tr>
                ) : (
                    transactions.slice().reverse().map(t => (
                    <tr key={t.id} className="hover:bg-nexus-700/30">
                        <td className="p-4 text-sm">
                        {new Date(t.timestamp).toLocaleString('pt-BR')}
                        </td>
                        <td className="p-4 font-medium text-white">{t.details}</td>
                        <td className="p-4">
                        <span className={`text-xs px-2 py-1 rounded border 
                            ${t.method === 'CASH' ? 'bg-green-500/20 text-green-400 border-green-500/30' : 
                            t.method === 'PIX' ? 'bg-purple-500/20 text-purple-400 border-purple-500/30' : 
                            'bg-blue-500/20 text-blue-400 border-blue-500/30'}`}>
                            {t.method}
                        </span>
                        </td>
                        <td className="p-4 text-right font-mono text-emerald-400 font-bold">
                        {CURRENCY_FORMATTER.format(t.totalAmount)}
                        </td>
                    </tr>
                    ))
                )}
            </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};