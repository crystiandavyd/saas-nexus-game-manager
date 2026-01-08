import React, { useState } from 'react';
import { Calendar as CalendarIcon, Clock, Plus, Monitor, CheckCircle, XCircle, FileDown } from 'lucide-react';
import { Booking, Station, Customer, ReportType } from '../types';

interface BookingsProps {
  bookings: Booking[];
  stations: Station[];
  customers: Customer[];
  onAddBooking: (b: any) => void;
  onCancelBooking: (id: string) => void;
  onRequestReport: (type: ReportType) => void;
}

export const Bookings: React.FC<BookingsProps> = ({ bookings, stations, customers, onAddBooking, onCancelBooking, onRequestReport }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBooking, setNewBooking] = useState({ 
    stationId: stations[0]?.id || '', 
    customerName: '', 
    date: new Date().toISOString().split('T')[0], 
    time: '14:00',
    duration: 60
  });

  const sortedBookings = [...bookings].sort((a, b) => a.startTime - b.startTime);
  const upcomingBookings = sortedBookings.filter(b => b.startTime > Date.now() - 3600000 && b.status !== 'CANCELLED');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBooking.stationId && newBooking.customerName) {
      const startTime = new Date(`${newBooking.date}T${newBooking.time}`).getTime();
      onAddBooking({
        stationId: newBooking.stationId,
        customerName: newBooking.customerName,
        startTime,
        durationMinutes: Number(newBooking.duration)
      });
      setIsModalOpen(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <CalendarIcon className="text-nexus-accent" /> Gestão de Reservas
        </h2>
        <div className="flex gap-2">
            <button
                onClick={() => onRequestReport('BOOKINGS')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={() => setIsModalOpen(true)}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <Plus size={20} /> Nova Reserva
            </button>
        </div>
      </div>

      <div className="bg-nexus-800 rounded-xl overflow-hidden border border-nexus-700">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead className="bg-nexus-900 text-slate-400 text-xs uppercase font-semibold">
                <tr>
                <th className="p-4">Data/Hora</th>
                <th className="p-4">Estação</th>
                <th className="p-4">Cliente</th>
                <th className="p-4">Duração</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-center">Ações</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-nexus-700 text-slate-300">
                {upcomingBookings.length === 0 ? (
                     <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500 italic">Nenhuma reserva futura encontrada.</td>
                    </tr>
                ) : (
                    upcomingBookings.map(b => {
                        const station = stations.find(s => s.id === b.stationId);
                        return (
                            <tr key={b.id} className="hover:bg-nexus-700/30">
                                <td className="p-4 flex items-center gap-2">
                                    <Clock size={16} className="text-nexus-accent" />
                                    {new Date(b.startTime).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                                </td>
                                <td className="p-4">
                                    <span className="flex items-center gap-2 text-white">
                                        <Monitor size={16} /> {station?.name || 'Unknown'}
                                    </span>
                                </td>
                                <td className="p-4 font-medium">{b.customerName}</td>
                                <td className="p-4">{b.durationMinutes} min</td>
                                <td className="p-4 text-center">
                                    <span className={`px-2 py-1 rounded text-xs border 
                                        ${b.status === 'CONFIRMED' ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 
                                          b.status === 'COMPLETED' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 
                                          'bg-red-500/20 border-red-500/30 text-red-400'}`}>
                                        {b.status}
                                    </span>
                                </td>
                                <td className="p-4 text-center">
                                    {b.status === 'CONFIRMED' && (
                                        <button 
                                            onClick={() => onCancelBooking(b.id)}
                                            className="text-red-400 hover:text-red-300 text-sm flex items-center justify-center gap-1 mx-auto"
                                        >
                                            <XCircle size={14} /> Cancelar
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    })
                )}
            </tbody>
            </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">Nova Reserva</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Estação</label>
                <select 
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                    value={newBooking.stationId}
                    onChange={e => setNewBooking({...newBooking, stationId: e.target.value})}
                >
                    {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.type})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome do Cliente</label>
                <input
                  type="text"
                  required
                  list="customers-list"
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={newBooking.customerName}
                  onChange={e => setNewBooking({...newBooking, customerName: e.target.value})}
                />
                <datalist id="customers-list">
                    {customers.map(c => <option key={c.id} value={c.name} />)}
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Data</label>
                    <input
                        type="date"
                        required
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={newBooking.date}
                        onChange={e => setNewBooking({...newBooking, date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Horário</label>
                    <input
                        type="time"
                        required
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={newBooking.time}
                        onChange={e => setNewBooking({...newBooking, time: e.target.value})}
                    />
                  </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Duração (Minutos)</label>
                <input
                  type="number"
                  required
                  step="30"
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={newBooking.duration}
                  onChange={e => setNewBooking({...newBooking, duration: parseInt(e.target.value)})}
                />
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 rounded bg-nexus-700 text-slate-300 hover:bg-nexus-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded bg-nexus-accent text-nexus-900 font-bold hover:bg-cyan-600"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};