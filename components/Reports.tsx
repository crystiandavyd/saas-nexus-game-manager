import React from 'react';
import { FileDown, FileSpreadsheet, Clock, CheckCircle, AlertCircle, RefreshCw, Trash2 } from 'lucide-react';
import { ReportRequest, ReportType } from '../types';

interface ReportsProps {
  reports: ReportRequest[];
  onRequestReport: (type: ReportType) => void;
  onDeleteReport: (id: string) => void;
}

export const Reports: React.FC<ReportsProps> = ({ reports, onRequestReport, onDeleteReport }) => {
  
  const getStatusBadge = (status: string) => {
      switch(status) {
          case 'PENDING': return <span className="flex items-center gap-1 text-slate-400 text-xs bg-slate-800 px-2 py-1 rounded border border-slate-700"><Clock size={12}/> Aguardando</span>;
          case 'PROCESSING': return <span className="flex items-center gap-1 text-blue-400 text-xs bg-blue-900/30 px-2 py-1 rounded border border-blue-500/30"><RefreshCw size={12} className="animate-spin"/> Processando</span>;
          case 'READY': return <span className="flex items-center gap-1 text-emerald-400 text-xs bg-emerald-900/30 px-2 py-1 rounded border border-emerald-500/30"><CheckCircle size={12}/> Pronto</span>;
          case 'FAILED': return <span className="flex items-center gap-1 text-red-400 text-xs bg-red-900/30 px-2 py-1 rounded border border-red-500/30"><AlertCircle size={12}/> Falha</span>;
          default: return null;
      }
  };

  const getReportName = (type: ReportType) => {
      const map: Record<ReportType, string> = {
          'INVENTORY': 'Estoque Completo',
          'FINANCIAL': 'Financeiro',
          'CUSTOMERS': 'Base de Clientes',
          'BOOKINGS': 'Reservas',
          'LOYALTY': 'Recompensas',
          'SUPPLIERS': 'Fornecedores',
          'PURCHASES': 'Entradas de Notas',
          'TEAM': 'Equipe',
          'ROLES': 'Perfis de Acesso',
          'DEVICES': 'Dispositivos'
      };
      return map[type] || type;
  }

  return (
    <div className="p-6 space-y-6 h-full flex flex-col">
       <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <RefreshCw className="text-nexus-accent" /> Fila de Processamento
        </h2>
      </div>

      <div className="flex-1 bg-nexus-800 rounded-xl border border-nexus-700 overflow-hidden flex flex-col">
          <div className="p-4 bg-nexus-900/50 border-b border-nexus-700">
              <p className="text-sm text-slate-400">Aqui você pode acompanhar o status e baixar os relatórios solicitados nas diversas áreas do sistema.</p>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {reports.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
                      <FileSpreadsheet size={48} className="mb-2" />
                      <p>Nenhum relatório na fila.</p>
                      <p className="text-xs mt-2">Vá até as seções do sistema e clique em "Exportar".</p>
                  </div>
              ) : (
                  reports.sort((a,b) => b.requestDate - a.requestDate).map(report => (
                      <div key={report.id} className="bg-nexus-900 border border-nexus-700 p-4 rounded-lg flex justify-between items-center animate-in slide-in-from-right-2">
                          <div>
                              <div className="text-white font-bold text-sm flex items-center gap-2">
                                  <FileSpreadsheet size={16} className="text-nexus-accent"/>
                                  {getReportName(report.type)}
                              </div>
                              <div className="text-xs text-slate-500 mt-1">
                                  Solicitado em: {new Date(report.requestDate).toLocaleString()}
                              </div>
                          </div>
                          <div className="flex items-center gap-3">
                              {getStatusBadge(report.status)}
                              
                              {report.status === 'READY' && report.downloadUrl && (
                                  <a 
                                    href={report.downloadUrl} 
                                    download={report.fileName || 'relatorio.csv'}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded flex items-center gap-1 transition-colors"
                                  >
                                      <FileDown size={14} /> Baixar
                                  </a>
                              )}
                              
                              <button 
                                onClick={() => onDeleteReport(report.id)}
                                className="text-slate-600 hover:text-red-500 transition-colors p-1"
                                title="Remover da lista"
                              >
                                  <Trash2 size={16} />
                              </button>
                          </div>
                      </div>
                  ))
              )}
          </div>
      </div>
    </div>
  );
};