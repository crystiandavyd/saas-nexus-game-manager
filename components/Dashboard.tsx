import React, { useState, useEffect, useRef } from 'react';
import { Clock, Monitor, Gamepad2, Play, Square, ShoppingCart, User, Star, Calendar, Wallet, Minus, Plus, Hourglass, AlertTriangle, Volume2, VolumeX, Wrench } from 'lucide-react';
import { Station, Session, Product, SessionType, Customer, Booking, PermissionLevel } from '../types';
import { CURRENCY_FORMATTER, REDEMPTION_RATE } from '../constants';

interface DashboardProps {
  stations: Station[];
  sessions: Record<string, Session>;
  currentTime: number;
  products: Product[];
  customers: Customer[];
  bookings: Booking[];
  onStartSession: (stationId: string, name: string, type: SessionType, prepaid?: number, customerId?: string, bookingId?: string) => void;
  onStopSession: (stationId: string, method: 'CASH' | 'CARD' | 'PIX' | 'ACCOUNT') => void;
  onAddProduct: (sessionId: string, productId: string) => void;
  onRemoveProduct: (sessionId: string, productId: string) => void;
  onAddTime: (sessionId: string, minutes: number) => void;
  onApplyDiscount: (sessionId: string, points: number) => void;
  permissionLevel: PermissionLevel;
}

export const Dashboard: React.FC<DashboardProps> = ({
  stations,
  sessions,
  currentTime,
  products,
  customers,
  bookings,
  onStartSession,
  onStopSession,
  onAddProduct,
  onRemoveProduct,
  onAddTime,
  onApplyDiscount,
  permissionLevel
}) => {
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  
  const canEdit = permissionLevel === PermissionLevel.EDIT;

  // State for ringing alarms (Session IDs)
  const [ringingIds, setRingingIds] = useState<Set<string>>(new Set());
  // Ref for silenced alarms (to prevent re-ringing immediately after silencing)
  const silencedIdsRef = useRef<Set<string>>(new Set());
  
  // Web Audio API Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);

  // Initialize Audio Context on first user interaction to bypass autoplay policy
  useEffect(() => {
    const initAudio = () => {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
    };

    const handleInteraction = () => {
        initAudio();
        // Remove listeners once initialized
        window.removeEventListener('click', handleInteraction);
        window.removeEventListener('keydown', handleInteraction);
    };

    window.addEventListener('click', handleInteraction);
    window.addEventListener('keydown', handleInteraction);

    return () => {
        window.removeEventListener('click', handleInteraction);
        window.removeEventListener('keydown', handleInteraction);
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  // Alarm Check Logic
  useEffect(() => {
    let hasChanges = false;
    const newRingingIds = new Set(ringingIds);

    Object.values(sessions).forEach((session: Session) => {
        // Only check active prepaid sessions
        if (session.isActive && session.type === SessionType.PREPAID && session.prepaidMinutes) {
            const durationMinutes = (currentTime - session.startTime) / 60000;
            const remaining = session.prepaidMinutes - durationMinutes;

            // 1. If time expired AND not silenced AND not already ringing -> Start Ringing
            if (remaining <= 0) {
                if (!silencedIdsRef.current.has(session.id) && !newRingingIds.has(session.id)) {
                    newRingingIds.add(session.id);
                    hasChanges = true;
                }
            } 
            // 2. If time was added (remaining > 0), remove from silenced and ringing
            else if (remaining > 0) {
                if (silencedIdsRef.current.has(session.id)) {
                    silencedIdsRef.current.delete(session.id);
                }
                if (newRingingIds.has(session.id)) {
                    newRingingIds.delete(session.id);
                    hasChanges = true;
                }
            }
        } else {
            // Cleanup: If session is no longer active (stopped), remove from lists
            if (silencedIdsRef.current.has(session.id)) silencedIdsRef.current.delete(session.id);
            if (newRingingIds.has(session.id)) {
                newRingingIds.delete(session.id);
                hasChanges = true;
            }
        }
    });

    if (hasChanges) {
        setRingingIds(newRingingIds);
    }
  }, [currentTime, sessions]);

  // Oscillator Beep Logic
  useEffect(() => {
      const playBeep = () => {
          if (!audioContextRef.current) return;
          
          try {
              const ctx = audioContextRef.current;
              const osc = ctx.createOscillator();
              const gainNode = ctx.createGain();

              osc.type = 'square'; // Aggressive alarm sound
              osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
              osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1); // Drop pitch for alarm effect

              gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
              gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

              osc.connect(gainNode);
              gainNode.connect(ctx.destination);

              osc.start();
              osc.stop(ctx.currentTime + 0.5);
          } catch (e) {
              console.error("Error playing beep", e);
          }
      };

      if (ringingIds.size > 0) {
          if (!intervalRef.current) {
              // Initial beep
              playBeep();
              // Loop beep
              intervalRef.current = window.setInterval(playBeep, 800); // Beep every 800ms
          }
      } else {
          if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
          }
      }
  }, [ringingIds]);

  const dismissAlarm = (sessionId: string) => {
      setRingingIds(prev => {
          const next = new Set(prev);
          next.delete(sessionId);
          return next;
      });
      silencedIdsRef.current.add(sessionId);
  };

  return (
    <div className="p-6 h-full flex flex-col">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
        <Monitor className="text-nexus-accent" /> Painel de Controle
      </h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-6">
        {stations.map(station => {
          const session = station.currentSessionId ? sessions[station.currentSessionId] : null;
          const isBusy = !!session;
          const isRinging = session ? ringingIds.has(session.id) : false;
          const isMaintenance = station.status === 'MAINTENANCE';
          
          let durationMinutes = 0;
          let remainingMinutes = 0;
          let progress = 0;
          let currentCost = 0;
          let isLowTime = false;
          let isTimeOver = false;

          // Check for upcoming bookings (within 30 mins)
          const nextBooking = !isBusy && !isMaintenance ? bookings.find(b => 
            b.stationId === station.id && 
            b.status === 'CONFIRMED' &&
            Math.abs(b.startTime - currentTime) < 30 * 60000 // 30 min window
          ) : null;

          if (isBusy && session) {
            durationMinutes = Math.floor((currentTime - session.startTime) / 60000);
            
            if (session.type === SessionType.PREPAID && session.prepaidMinutes) {
              remainingMinutes = session.prepaidMinutes - durationMinutes;
              progress = (durationMinutes / session.prepaidMinutes) * 100;
              currentCost = (session.prepaidMinutes / 60) * session.hourlyRate;
              
              isLowTime = remainingMinutes <= 5 && remainingMinutes > 0;
              isTimeOver = remainingMinutes <= 0;
            } else {
              currentCost = (durationMinutes / 60) * session.hourlyRate;
            }

            const productsCost = session.products.reduce((acc, p) => acc + (p.price * p.quantity), 0);
            currentCost += productsCost;
          }

          return (
            <div 
              key={station.id}
              onClick={() => canEdit && !isMaintenance && setSelectedStation(station)}
              className={`relative rounded-xl border-2 p-4 transition-all hover:scale-[1.02] shadow-xl group
                ${!canEdit ? 'cursor-default' : 'cursor-pointer'}
                ${isMaintenance
                    ? 'bg-nexus-900 border-slate-700 opacity-75 cursor-not-allowed'
                    : isBusy 
                        ? isRinging
                            ? 'bg-red-900 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-pulse'
                            : isTimeOver 
                                ? 'bg-red-900/30 border-red-500' 
                                : isLowTime
                                    ? 'bg-nexus-800 border-red-500 ring-1 ring-red-500' 
                                    : 'bg-nexus-800 border-red-500/50 hover:border-red-500' 
                        : nextBooking 
                            ? 'bg-nexus-800 border-blue-500 hover:border-blue-400'
                            : 'bg-nexus-800 border-nexus-700 hover:border-nexus-accent' 
                }`}
            >
              {/* REMOVED OVERFLOW-HIDDEN ABOVE to let tags pop out */}

              {/* Alert Badges */}
              {isRinging && session && canEdit && (
                   <button 
                      onClick={(e) => {
                          e.stopPropagation();
                          dismissAlarm(session.id);
                      }}
                      className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-red-900/90 backdrop-blur-sm animate-pulse hover:bg-red-900 transition-colors group-hover:scale-100 rounded-xl"
                   >
                      <Volume2 size={48} className="text-white mb-2 animate-bounce" />
                      <span className="text-xl font-bold text-white uppercase tracking-wider border-2 border-white px-4 py-2 rounded">
                          SILENCIAR ALARME
                      </span>
                   </button>
              )}

              {isLowTime && !isRinging && !isTimeOver && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-500 text-white text-[10px] font-bold px-3 py-1 rounded-full animate-bounce shadow-lg border border-red-400 z-10 flex items-center gap-1 whitespace-nowrap">
                      <AlertTriangle size={10} fill="white" /> ACABANDO!
                  </div>
              )}
              
              {isTimeOver && !isRinging && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg border border-red-400 z-10 whitespace-nowrap">
                      <VolumeX size={10} className="inline mr-1"/> SILENCIADO
                  </div>
              )}

              {isMaintenance && (
                   <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-600 text-slate-300 text-[10px] font-bold px-3 py-1 rounded-full shadow-lg border border-slate-500 z-10 whitespace-nowrap flex items-center gap-1">
                      <Wrench size={10} /> MANUTENÇÃO
                  </div>
              )}

              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-lg ${
                        isMaintenance ? 'bg-slate-700 text-slate-500' :
                        isBusy ? 'bg-red-500/20 text-red-400' : 
                        'bg-emerald-500/20 text-emerald-400'}`}>
                    {station.type === 'CONSOLE' ? <Gamepad2 size={24} /> : <Monitor size={24} />}
                  </div>
                  <div>
                    <h3 className={`font-bold ${isMaintenance ? 'text-slate-400' : 'text-white'}`}>{station.name}</h3>
                    <p className={`text-xs font-mono uppercase ${
                        isMaintenance ? 'text-slate-500' :
                        isBusy ? 'text-red-400' : 
                        'text-emerald-400'}`}>
                      {isMaintenance ? 'Indisponível' : isBusy ? 'Ocupado' : nextBooking ? 'Reservado' : 'Disponível'}
                    </p>
                  </div>
                </div>
              </div>

              {isMaintenance ? (
                  <div className="h-32 flex flex-col items-center justify-center text-slate-600 gap-2">
                      <Wrench size={48} className="opacity-20" />
                      <span className="text-sm font-bold">Em Manutenção</span>
                  </div>
              ) : isBusy && session ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-300 text-sm">
                    <User size={14} /> {session.customerName}
                  </div>
                  
                  <div className="bg-nexus-900 rounded p-3 border border-nexus-700">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-400">Tempo</span>
                      <span className="text-white font-mono">
                        {Math.floor(durationMinutes / 60)}h {durationMinutes % 60}m
                      </span>
                    </div>
                    {session.type === SessionType.PREPAID && (
                       <div className="w-full bg-nexus-700 rounded-full h-1.5 mt-2 overflow-hidden">
                         <div 
                            className={`h-1.5 rounded-full transition-all duration-1000 ${isLowTime || isTimeOver ? 'bg-red-500' : 'bg-nexus-accent'}`} 
                            style={{width: `${Math.min(progress, 100)}%`}}
                          />
                       </div>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-end">
                     <div className="text-xs text-slate-400">Total atual</div>
                     <div className="text-xl font-bold text-emerald-400 font-mono">
                        {CURRENCY_FORMATTER.format(currentCost)}
                     </div>
                  </div>
                </div>
              ) : (
                <div className="h-32 flex flex-col items-center justify-center text-slate-500 gap-2">
                    {nextBooking ? (
                        <div className="text-center text-blue-400 animate-pulse">
                            <Calendar size={32} className="mx-auto mb-1" />
                            <span className="text-xs">Reserva: {new Date(nextBooking.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            <div className="text-sm font-bold">{nextBooking.customerName}</div>
                        </div>
                    ) : (
                        <>
                            <Play size={32} className="opacity-50 group-hover:text-nexus-accent group-hover:opacity-100 transition-all"/>
                            <span className="text-sm">{canEdit ? 'Iniciar Sessão' : 'Disponível'}</span>
                        </>
                    )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedStation && canEdit && (
        <StationModal 
          station={selectedStation}
          session={selectedStation.currentSessionId ? sessions[selectedStation.currentSessionId] : undefined}
          onClose={() => setSelectedStation(null)}
          onStart={onStartSession}
          onStop={onStopSession}
          products={products}
          onAddProduct={onAddProduct}
          onRemoveProduct={onRemoveProduct}
          onAddTime={onAddTime}
          onApplyDiscount={onApplyDiscount}
          currentTime={currentTime}
          customers={customers}
          bookings={bookings}
        />
      )}
    </div>
  );
};

interface StationModalProps {
  station: Station;
  session?: Session;
  onClose: () => void;
  onStart: (id: string, name: string, type: SessionType, prepaid?: number, cid?: string, bid?: string) => void;
  onStop: (id: string, method: 'CASH' | 'CARD' | 'PIX' | 'ACCOUNT') => void;
  products: Product[];
  onAddProduct: (sid: string, pid: string) => void;
  onRemoveProduct: (sid: string, pid: string) => void;
  onAddTime: (sid: string, mins: number) => void;
  onApplyDiscount: (sid: string, pts: number) => void;
  currentTime: number;
  customers: Customer[];
  bookings: Booking[];
}

const StationModal: React.FC<StationModalProps> = ({ 
  station, session, onClose, onStart, onStop, products, onAddProduct, onRemoveProduct, onAddTime, onApplyDiscount, currentTime, customers, bookings 
}) => {
  // Start Form State
  const [customerName, setCustomerName] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [sessionType, setSessionType] = useState<SessionType>(SessionType.OPEN);
  const [prepaidTime, setPrepaidTime] = useState<number>(60);
  
  // Checkout State
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'PIX' | 'ACCOUNT'>('CASH');
  const [isCheckout, setIsCheckout] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);

  // Check for relevant booking
  const pendingBooking = bookings.find(b => 
    b.stationId === station.id && 
    b.status === 'CONFIRMED' && 
    Math.abs(b.startTime - currentTime) < 60 * 60000 // 1 hour window
  );

  const handleCustomerSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const cid = e.target.value;
      setSelectedCustomerId(cid);
      const cust = customers.find(c => c.id === cid);
      if (cust) {
          setCustomerName(cust.name);
      } else {
          setCustomerName('');
      }
  };

  const useBooking = () => {
      if (pendingBooking) {
          setCustomerName(pendingBooking.customerName);
          if (pendingBooking.customerId) setSelectedCustomerId(pendingBooking.customerId);
          setPrepaidTime(pendingBooking.durationMinutes);
          setSessionType(SessionType.PREPAID);
      }
  };

  // Derived Values
  const durationMinutes = session ? Math.floor((currentTime - session.startTime) / 60000) : 0;
  const remainingMinutes = session?.prepaidMinutes ? session.prepaidMinutes - durationMinutes : 0;
  
  const timeCost = session 
    ? (session.type === SessionType.OPEN 
        ? (durationMinutes / 60) * session.hourlyRate
        : ((session.prepaidMinutes || 0) / 60) * session.hourlyRate)
    : 0;
  
  const productCost = session?.products.reduce((acc, p) => acc + (p.price * p.quantity), 0) || 0;
  const discount = session?.discountAmount || 0;
  const subTotal = timeCost + productCost;
  const totalDue = Math.max(0, subTotal - discount);

  // Loyalty for Checkout
  const activeCustomer = session?.customerId ? customers.find(c => c.id === session.customerId) : null;
  const maxPoints = activeCustomer ? activeCustomer.points : 0;
  const discountValue = pointsToRedeem / REDEMPTION_RATE;

  if (!session) {
    // START SESSION VIEW
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-nexus-800 rounded-2xl w-full max-w-md border border-nexus-600 shadow-2xl overflow-hidden">
          <div className="p-6 bg-nexus-900 border-b border-nexus-700 flex justify-between items-center">
             <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Play size={20} className="text-nexus-accent"/> Iniciar {station.name}
             </h3>
             <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
          </div>
          
          <div className="p-6 space-y-5">
             {pendingBooking && (
                 <div className="bg-blue-500/20 border border-blue-500/50 rounded p-3 mb-2 flex justify-between items-center">
                     <div>
                         <p className="text-xs text-blue-300 font-bold uppercase">Reserva Encontrada</p>
                         <p className="text-white text-sm">{pendingBooking.customerName} - {pendingBooking.durationMinutes}m</p>
                     </div>
                     <button onClick={useBooking} className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded">
                         Usar
                     </button>
                 </div>
             )}

             <div>
                <label className="block text-slate-400 text-sm mb-1">Cliente (Opcional)</label>
                <select 
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-3 text-white focus:border-nexus-accent outline-none mb-2"
                    value={selectedCustomerId}
                    onChange={handleCustomerSelect}
                >
                    <option value="">Cliente Avulso</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} (Pts: {c.points} | {CURRENCY_FORMATTER.format(c.balance)})</option>)}
                </select>
                <input 
                  type="text" 
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-3 text-white focus:border-nexus-accent outline-none"
                  placeholder="Nome do Cliente"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  disabled={!!selectedCustomerId}
                />
             </div>
             
             <div className="grid grid-cols-2 gap-3">
               <button 
                onClick={() => setSessionType(SessionType.OPEN)}
                className={`p-3 rounded border text-center transition-all ${sessionType === SessionType.OPEN ? 'bg-nexus-accent text-nexus-900 font-bold border-nexus-accent' : 'bg-nexus-900 border-nexus-700 text-slate-400'}`}
               >
                 Tempo Livre
               </button>
               <button 
                onClick={() => setSessionType(SessionType.PREPAID)}
                className={`p-3 rounded border text-center transition-all ${sessionType === SessionType.PREPAID ? 'bg-nexus-accent text-nexus-900 font-bold border-nexus-accent' : 'bg-nexus-900 border-nexus-700 text-slate-400'}`}
               >
                 Pré-Pago
               </button>
             </div>

             {sessionType === SessionType.PREPAID && (
               <div>
                  <label className="block text-slate-400 text-sm mb-1">Tempo (Minutos)</label>
                  <div className="flex gap-2">
                    {[30, 60, 120, 180].map(m => (
                      <button 
                        key={m}
                        onClick={() => setPrepaidTime(m)}
                        className={`flex-1 py-2 rounded border text-sm ${prepaidTime === m ? 'bg-nexus-700 border-nexus-500 text-white' : 'bg-nexus-900 border-nexus-700 text-slate-500'}`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                  <input 
                    type="number"
                    className="w-full mt-2 bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-center"
                    value={prepaidTime}
                    onChange={e => setPrepaidTime(Number(e.target.value))}
                  />
               </div>
             )}

             <button 
                disabled={!customerName}
                onClick={() => {
                  onStart(station.id, customerName, sessionType, sessionType === SessionType.PREPAID ? prepaidTime : undefined, selectedCustomerId || undefined, pendingBooking?.id);
                  onClose();
                }}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-lg shadow-lg shadow-emerald-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
             >
               INICIAR SESSÃO
             </button>
          </div>
        </div>
      </div>
    );
  }

  // ACTIVE SESSION VIEW
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-nexus-800 rounded-2xl w-full max-w-4xl h-[90vh] border border-nexus-600 shadow-2xl flex flex-col md:flex-row overflow-hidden">
         
         {/* LEFT: Details & Checkout */}
         <div className="w-full md:w-1/3 bg-nexus-900 p-6 flex flex-col border-r border-nexus-700 overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-1">{station.name}</h3>
            <p className="text-nexus-accent text-sm mb-2">{session.customerName}</p>
            {activeCustomer && (
                <div className="mb-4 flex items-center gap-2 bg-nexus-800 px-3 py-1 rounded-full border border-nexus-700 w-fit">
                    <Star size={12} className="text-yellow-400" />
                    <span className="text-xs text-white">{activeCustomer.tier} • {activeCustomer.points} pts</span>
                </div>
            )}

            <div className="flex-1 space-y-4">
              <div className="bg-nexus-800 p-4 rounded border border-nexus-700 relative overflow-hidden">
                 <p className="text-slate-500 text-xs uppercase mb-1 flex items-center gap-1">
                    <Clock size={12} /> Controle de Tempo
                 </p>
                 
                 <div className="flex justify-between items-baseline mb-1">
                    <p className="text-2xl font-mono text-white">
                        {Math.floor(durationMinutes / 60)}h {durationMinutes % 60}m
                    </p>
                    <p className="text-xs text-slate-500">Decorrido</p>
                 </div>

                 {session.type === SessionType.PREPAID && (
                    <div className="mt-3 pt-3 border-t border-nexus-700">
                        <div className="flex justify-between items-center mb-1">
                            <span className={`text-sm font-bold ${remainingMinutes < 0 ? 'text-red-400' : remainingMinutes <= 5 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`}>
                                {remainingMinutes < 0 ? 'Excedido: ' : 'Restante: '}{Math.abs(remainingMinutes)}m
                            </span>
                            <span className="text-[10px] text-slate-500">Total: {session.prepaidMinutes}m</span>
                        </div>
                        <div className="w-full bg-nexus-900 rounded-full h-2 overflow-hidden">
                             <div 
                                className={`h-2 rounded-full transition-all duration-1000 ${remainingMinutes <= 5 ? 'bg-red-500' : 'bg-emerald-500'}`}
                                style={{ width: `${Math.min(Math.max((remainingMinutes / (session.prepaidMinutes || 1)) * 100, 0), 100)}%` }}
                             ></div>
                        </div>
                        
                        {/* Add Time Controls */}
                        {!isCheckout && (
                             <div className="mt-3 flex gap-2">
                                <button onClick={() => onAddTime(session.id, 15)} className="flex-1 bg-nexus-700 hover:bg-nexus-600 text-white text-xs py-1 rounded">+15m</button>
                                <button onClick={() => onAddTime(session.id, 30)} className="flex-1 bg-nexus-700 hover:bg-nexus-600 text-white text-xs py-1 rounded">+30m</button>
                                <button onClick={() => onAddTime(session.id, 60)} className="flex-1 bg-nexus-700 hover:bg-nexus-600 text-white text-xs py-1 rounded">+1h</button>
                             </div>
                        )}
                    </div>
                 )}
              </div>

              {/* Loyalty Redemption */}
              {activeCustomer && !isCheckout && (
                  <div className="bg-nexus-800 p-3 rounded border border-nexus-700">
                      <p className="text-xs text-slate-400 mb-2">Resgatar Pontos</p>
                      <div className="flex gap-2 mb-2">
                           <input 
                            type="number"
                            className="w-full bg-nexus-900 border border-nexus-700 rounded p-1 text-white text-sm"
                            placeholder="Qtd Pontos"
                            value={pointsToRedeem}
                            onChange={e => setPointsToRedeem(Math.min(Number(e.target.value), maxPoints))}
                           />
                           <button 
                             onClick={() => onApplyDiscount(session.id, pointsToRedeem)}
                             className="bg-nexus-accent text-nexus-900 px-3 rounded text-sm font-bold"
                           >
                               Aplicar
                           </button>
                      </div>
                      <p className="text-[10px] text-slate-500">10 Pts = R$ 1,00 Desconto</p>
                  </div>
              )}

              <div className="space-y-2">
                 <div className="flex justify-between text-sm text-slate-400">
                    <span>Tempo:</span>
                    <span>{CURRENCY_FORMATTER.format(timeCost)}</span>
                 </div>
                 <div className="flex justify-between text-sm text-slate-400">
                    <span>Produtos:</span>
                    <span>{CURRENCY_FORMATTER.format(productCost)}</span>
                 </div>
                 {discount > 0 && (
                    <div className="flex justify-between text-sm text-emerald-400">
                        <span>Desconto (Pts):</span>
                        <span>- {CURRENCY_FORMATTER.format(discount)}</span>
                    </div>
                 )}
                 <div className="border-t border-nexus-700 pt-2 flex justify-between text-lg font-bold text-white">
                    <span>Total:</span>
                    <span>{CURRENCY_FORMATTER.format(totalDue)}</span>
                 </div>
              </div>
            </div>

            <div className="mt-6">
               {!isCheckout ? (
                  <button 
                    onClick={() => setIsCheckout(true)}
                    className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded flex items-center justify-center gap-2"
                  >
                    <Square size={18} fill="currentColor" /> ENCERRAR SESSÃO
                  </button>
               ) : (
                  <div className="space-y-3 bg-nexus-800 p-3 rounded border border-red-900/50 animate-in fade-in slide-in-from-bottom-4">
                     <p className="text-white text-sm font-bold text-center">Confirmar Pagamento</p>
                     
                     {/* Show Balance Warning if Account selected */}
                     {paymentMethod === 'ACCOUNT' && activeCustomer && activeCustomer.balance < totalDue && (
                         <div className="text-[10px] text-red-400 text-center font-bold">
                             Saldo Insuficiente! (Atual: {CURRENCY_FORMATTER.format(activeCustomer.balance)})
                         </div>
                     )}

                     <div className="flex gap-2 flex-wrap">
                       {['CASH', 'CARD', 'PIX', 'ACCOUNT'].map(m => {
                           if (m === 'ACCOUNT' && !activeCustomer) return null;
                           return (
                             <button
                               key={m}
                               onClick={() => setPaymentMethod(m as any)}
                               className={`flex-1 text-xs py-2 px-1 rounded border min-w-[60px] flex items-center justify-center gap-1 ${paymentMethod === m ? 'bg-emerald-500 text-white border-emerald-400' : 'bg-nexus-900 text-slate-400 border-nexus-700'}`}
                             >
                               {m === 'ACCOUNT' && <Wallet size={10} />}
                               {m === 'ACCOUNT' ? 'SALDO' : m}
                             </button>
                           )
                       })}
                     </div>
                     <button 
                        disabled={paymentMethod === 'ACCOUNT' && activeCustomer ? activeCustomer.balance < totalDue : false}
                        onClick={() => {
                          onStop(station.id, paymentMethod);
                          onClose();
                        }}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                       CONFIRMAR {CURRENCY_FORMATTER.format(totalDue)}
                     </button>
                     <button 
                        onClick={() => setIsCheckout(false)}
                        className="w-full bg-nexus-700 hover:bg-nexus-600 text-slate-300 text-xs py-2 rounded"
                     >
                       Cancelar
                     </button>
                  </div>
               )}
            </div>
         </div>

         {/* RIGHT: Products Tab */}
         <div className="flex-1 flex flex-col bg-nexus-800">
            <div className="p-4 border-b border-nexus-700 flex justify-between items-center">
              <h4 className="font-bold text-white flex items-center gap-2">
                <ShoppingCart size={18} className="text-nexus-accent"/> Consumo
              </h4>
              <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
            </div>
            
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
               {session.products.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-600">
                    <ShoppingCart size={48} className="mb-2 opacity-20"/>
                    <p>Nenhum produto adicionado</p>
                 </div>
               ) : (
                 <div className="space-y-2">
                   {session.products.map((item, idx) => (
                     <div key={idx} className="flex justify-between items-center bg-nexus-700/30 p-3 rounded border border-nexus-700">
                        <div className="flex items-center gap-3">
                            <div className="bg-nexus-800 rounded flex flex-col items-center border border-nexus-600">
                                <button 
                                    onClick={() => onAddProduct(session.id, item.id)}
                                    className="w-6 h-5 hover:bg-nexus-600 text-nexus-accent flex items-center justify-center rounded-t"
                                >
                                    <Plus size={10} />
                                </button>
                                <span className="text-xs font-bold w-6 text-center bg-nexus-900">{item.quantity}</span>
                                <button 
                                    onClick={() => onRemoveProduct(session.id, item.id)}
                                    className="w-6 h-5 hover:bg-nexus-600 text-red-400 flex items-center justify-center rounded-b"
                                >
                                    <Minus size={10} />
                                </button>
                            </div>
                            <div>
                                <div className="text-white font-medium">{item.name}</div>
                                <div className="text-xs text-slate-400">{CURRENCY_FORMATTER.format(item.price)} un.</div>
                            </div>
                        </div>
                        <div className="font-mono text-emerald-400">
                          {CURRENCY_FORMATTER.format(item.price * item.quantity)}
                        </div>
                     </div>
                   ))}
                 </div>
               )}
            </div>

            {/* Add Product Area */}
            <div className="p-4 bg-nexus-900 border-t border-nexus-700 h-1/3 flex flex-col">
               <p className="text-xs text-slate-400 mb-2 uppercase font-bold">Adicionar Produto</p>
               <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 overflow-y-auto pr-1">
                  {products.map(p => (
                    <button 
                      key={p.id}
                      disabled={p.stock <= 0}
                      onClick={() => onAddProduct(session.id, p.id)}
                      className="flex flex-col items-start p-2 rounded border border-nexus-700 bg-nexus-800 hover:bg-nexus-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left"
                    >
                      <span className="text-sm text-white font-medium truncate w-full">{p.name}</span>
                      <div className="flex justify-between w-full mt-1">
                        <span className="text-xs text-nexus-accent">{CURRENCY_FORMATTER.format(p.price)}</span>
                        <span className={`text-[10px] ${p.stock < 5 ? 'text-red-400' : 'text-slate-500'}`}>Est: {p.stock}</span>
                      </div>
                    </button>
                  ))}
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};