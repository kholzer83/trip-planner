import { useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  addDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';

const INITIAL_TRIPS = [
  { id:"1", name:"Brno MotoGP", dates:"19.–21.06.2026", dateRange:{start:"2026-06-19",end:"2026-06-21"}, icon:"🏍️", color:"#e85d04", transport:"🚗 Auto",
    expenses:[
      {id:"eb1", label:"Unterkunft (auf Points)",           total:0, karin:0},
      {id:"eb2", label:"Renntickets (Geschenk David)",      total:0, karin:0},
      {id:"eb3", label:"Restaurant Freitagabend",           total:0, karin:0},
    ],
    items:[
      {id:"b1", text:"Unterkunft (Courtyard Marriott)", done:true},
      {id:"b2", text:"Renntickets",                     done:true},
      {id:"b3", text:"Restaurant Freitagabend (19.06.) buchen", done:false},
    ]},
  { id:"2", name:"Spielberg F1", dates:"25.–28.06.2026", dateRange:{start:"2026-06-25",end:"2026-06-28"}, icon:"🏎️", color:"#e63946", transport:"🚗 Auto",
    expenses:[
      {id:"es1", label:"Airbnb Spielberg",           total:0,   karin:400},
      {id:"es2", label:"Restaurant Perschler Do.",   total:0,   karin:0},
      {id:"es3", label:"Restaurant Perschler So.",   total:0,   karin:0},
      {id:"es4", label:"Tickets",                    total:0,   karin:700},
    ],
    items:[
      {id:"s1", text:"Airbnb Spielberg",                   done:true},
      {id:"s2", text:"Restaurant Perschler Do. (25.06.)",  done:true},
      {id:"s3", text:"Restaurant Perschler So. (28.06.)",  done:true},
      {id:"s4", text:"Tickets (vor Ort kaufen)",             done:false},
    ]},
  { id:"3", name:"Norisring DTM & Porsche", dates:"03.–06.07.2026", dateRange:{start:"2026-07-03",end:"2026-07-06"}, icon:"🏁", color:"#457b9d", transport:"🚗 Auto (gemeinsam)",
    expenses:[
      {id:"en1", label:"Hotel Sheraton Carlton",                  total:0, karin:160},
      {id:"en2", label:"Ticket Freitag",                          total:0, karin:22},
      {id:"en3", label:"Hospitality-Ticket Porsche Carrera Cup",  total:0, karin:280},
      {id:"en4", label:"Zugticket",                               total:0, karin:30},
    ],
    items:[
      {id:"n1", text:"Hotel Sheraton Carlton Nürnberg",                             done:true},
      {id:"n2", text:"Ticket Freitag (03.07.) kaufen",                              done:false},
      {id:"n3", text:"Hospitality-Ticket Porsche Carrera Cup (Sa. 04.07.) kaufen",  done:false},
      {id:"n4", text:"Plan Montag (06.07.) festlegen → Heimweg Zug MUC oder IBK?",  done:false},
    ]},
  { id:"4", name:"Budapest F1 + X-Bow", dates:"23.–28.07.2026", dateRange:{start:"2026-07-23",end:"2026-07-28"}, icon:"🏆", color:"#2d6a4f", transport:"🚗 Auto oder 🚂 Zug (offen)",
    expenses:[
      {id:"ebu1", label:"Airbnb Budapest (Casa Pinter)", total:0, karin:250},
      {id:"ebu2", label:"Schönberghof Spielberg",        total:0, karin:0},
      {id:"ebu3", label:"X-Bow Silber Training",         total:0, karin:0},
      {id:"ebu4", label:"Anreise",                       total:0, karin:0},
      {id:"ebu5", label:"Ticket F1",                     total:0, karin:700},
    ],
    items:[
      {id:"bu1", text:"Anreise klären: Auto oder Zug?",                          done:false},
      {id:"bu2", text:"Airbnb Budapest (Casa Pinter, bis 27.07.)",               done:true},
      {id:"bu3", text:"Tickets (vor Ort kaufen)",                                  done:false},
      {id:"bu4", text:"Schönberghof Spielberg (ab 27.07.)",                      done:true},
      {id:"bu5", text:"X-Bow Silber Training Red Bull Ring (Di. 28.07.)",        done:true},
    ]},
  { id:"5", name:"Zandvoort F1", dates:"20.–24.08.2026", dateRange:{start:"2026-08-20",end:"2026-08-24"}, icon:"✈️", color:"#6d28d9", transport:"✈️ OS319 VIE→AMS / OS318 AMS→VIE",
    expenses:[
      {id:"ez1", label:"Flüge OS319 & OS318", total:0, karin:200},
      {id:"ez2", label:"Unterkunft",          total:0, karin:250},
      {id:"ez3", label:"Tickets",             total:0, karin:700},
    ],
    items:[
      {id:"z1", text:"Flüge OS319 & OS318 gebucht", done:true},
      {id:"z2", text:"Unterkunft gebucht",           done:true},
      {id:"z3", text:"Tickets (vor Ort kaufen)",       done:false},
    ]},
];

let _ctr = 200;
const localId = () => `x${_ctr++}`;

export function useTrips() {
  const [trips, setTrips]     = useState([]);
  const [loading, setLoading] = useState(true);
  const seeding               = useRef(false);

  useEffect(() => {
    const col = collection(db, 'trips');

    const unsub = onSnapshot(col, async (snap) => {
      if (snap.empty && !seeding.current) {
        seeding.current = true;
        const batch = writeBatch(db);
        INITIAL_TRIPS.forEach(trip => {
          batch.set(doc(col, trip.id), trip);
        });
        await batch.commit();
        return;
      }

      const data = snap.docs
        .map(d => ({ ...d.data(), id: d.id }))
        .sort((a, b) => a.dateRange.start.localeCompare(b.dateRange.start));

      setTrips(data);
      setLoading(false);
    });

    return unsub;
  }, []);

  const tripRef = (id) => doc(db, 'trips', String(id));

  const toggleItem = (tripId, itemId) => {
    const trip = trips.find(t => t.id === String(tripId));
    if (!trip) return;
    return updateDoc(tripRef(tripId), {
      items: trip.items.map(i => i.id === itemId ? { ...i, done: !i.done } : i),
    });
  };

  const addItem = async (tripId, text) => {
    const trip = trips.find(t => t.id === String(tripId));
    if (!trip) return;
    await updateDoc(tripRef(tripId), {
      items: [...trip.items, { id: localId(), text, done: false }],
    });
  };

  const deleteItem = (tripId, itemId) => {
    const trip = trips.find(t => t.id === String(tripId));
    if (!trip) return;
    return updateDoc(tripRef(tripId), {
      items: trip.items.filter(i => i.id !== itemId),
    });
  };

  const updateExpense = (tripId, expId, field, value) => {
    const trip = trips.find(t => t.id === String(tripId));
    if (!trip) return;
    return updateDoc(tripRef(tripId), {
      expenses: trip.expenses.map(e =>
        e.id === expId ? { ...e, [field]: parseFloat(value) || 0 } : e
      ),
    });
  };

  const addExpense = async (tripId, expense) => {
    const trip = trips.find(t => t.id === String(tripId));
    if (!trip) return;
    await updateDoc(tripRef(tripId), {
      expenses: [...trip.expenses, { id: localId(), ...expense }],
    });
  };

  const deleteExpense = (tripId, expId) => {
    const trip = trips.find(t => t.id === String(tripId));
    if (!trip) return;
    return updateDoc(tripRef(tripId), {
      expenses: trip.expenses.filter(e => e.id !== expId),
    });
  };

  const addTrip = (tripData) =>
    addDoc(collection(db, 'trips'), { ...tripData, items: [], expenses: [] });

  const deleteTrip = (tripId) => deleteDoc(tripRef(tripId));

  return {
    trips,
    loading,
    toggleItem,
    addItem,
    deleteItem,
    updateExpense,
    addExpense,
    deleteExpense,
    addTrip,
    deleteTrip,
  };
}
